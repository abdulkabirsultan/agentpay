import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { PaymentIntent } from '../../shared/interfaces/payment-intent.interface';
import { ActionType } from '../../shared/enums/action-type.enum';
import { generateMonnifyReference } from '../../shared/utils/generate-reference.util';
import { MonnifyService } from './monnify.service';
import { PolicyService } from '../policy/policy.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly monnifyService: MonnifyService,
    private readonly policyService: PolicyService,
    private readonly auditService: AuditService,
  ) {}

  async processIntent(userId: string, intent: PaymentIntent, ipAddress?: string) {
    const payment = await this.prisma.payment.create({
      data: {
        userId,
        amount: intent.amount,
        currency: intent.currency || 'NGN',
        recipientName: intent.recipientName || 'Unknown',
        recipientAccount: intent.recipientAccount || '',
        recipientBankCode: intent.recipientBankCode || '',
        purpose: intent.purpose || '',
        status: 'PENDING_VERIFICATION',
        metadata: { rawIntent: intent } as unknown as Prisma.InputJsonValue,
      },
    });

    await this.auditService.logAction({
      action: ActionType.INTENT_RECEIVED,
      userId,
      paymentId: payment.id,
      metadata: { rawMessage: intent, confidence: intent.confidence },
      ipAddress,
    });

    if (intent.recipientAccount && intent.recipientBankCode) {
      try {
        const verificationResult = await this.monnifyService.verifyAccount(
          intent.recipientAccount,
          intent.recipientBankCode,
        );

        await this.prisma.payment.update({
          where: { id: payment.id },
          data: {
            recipientBankName: verificationResult.bankName,
            recipientName: verificationResult.accountName,
          },
        });

        await this.auditService.logAction({
          action: ActionType.ACCOUNT_VERIFIED,
          userId,
          paymentId: payment.id,
          metadata: {
            bankName: verificationResult.bankName,
            accountName: verificationResult.accountName,
          },
          ipAddress,
        });
      } catch (error: any) {
        await this.auditService.logAction({
          action: ActionType.VERIFICATION_FAILED,
          userId,
          paymentId: payment.id,
          metadata: { error: error.message },
          ipAddress,
        });

        await this.prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'FAILED' },
        });

        throw new BadRequestException(`Account verification failed: ${error.message}`);
      }
    }

    const policyResult = this.policyService.checkPolicy(
      userId,
      intent.amount,
      intent.purpose,
    );

    await this.auditService.logAction({
      action: ActionType.POLICY_CHECKED,
      userId,
      paymentId: payment.id,
      metadata: {
        approved: policyResult.approved,
        requiresApproval: policyResult.requiresApproval,
        reason: policyResult.reason,
      } as Record<string, unknown>,
      ipAddress,
    });

    if (!policyResult.approved && policyResult.reason?.includes('blocked')) {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'REJECTED' },
      });
      throw new BadRequestException(policyResult.reason);
    }

    if (policyResult.requiresApproval) {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
        throw new NotFoundException('User not found');
      }

      const approverId = user.managerId;
      if (!approverId) {
        await this.prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'FAILED' },
        });
        throw new BadRequestException('No manager assigned for approval routing');
      }

      const approval = await this.prisma.approval.create({
        data: {
          paymentId: payment.id,
          requestedBy: userId,
          approverId,
          status: 'PENDING',
        },
      });

      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'PENDING_APPROVAL' },
      });

      await this.auditService.logAction({
        action: ActionType.APPROVAL_REQUESTED,
        userId,
        paymentId: payment.id,
        metadata: {
          approverId,
          approvalId: approval.id,
          reason: policyResult.reason,
        } as Record<string, unknown>,
        ipAddress,
      });

      return this.getPaymentById(payment.id);
    }

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'APPROVED' },
    });

    return this.executePayment(payment.id, ipAddress);
  }

  async executePayment(paymentId: string, ipAddress?: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.status !== 'APPROVED') {
      throw new BadRequestException(
        `Payment cannot be executed in status: ${payment.status}`,
      );
    }

    const monnifyRef = generateMonnifyReference(payment.id);

    try {
      const disbursementResult = await this.monnifyService.disburseSingle({
        amount: payment.amount,
        reference: monnifyRef,
        bankCode: payment.recipientBankCode,
        accountNumber: payment.recipientAccount,
        accountName: payment.recipientName,
        narration: payment.purpose,
        currency: payment.currency,
      });

      await this.prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'EXECUTED',
          monnifyRef,
          metadata: disbursementResult as Prisma.InputJsonValue,
        },
      });

      await this.auditService.logAction({
        action: ActionType.PAYMENT_EXECUTED,
        userId: payment.userId,
        paymentId: payment.id,
        metadata: { monnifyRef, disbursementResult } as Record<string, unknown>,
        ipAddress,
      });

      return this.getPaymentById(payment.id);
    } catch (error: any) {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'FAILED' },
      });

      await this.auditService.logAction({
        action: ActionType.PAYMENT_FAILED,
        userId: payment.userId,
        paymentId: payment.id,
        metadata: { error: error.message, monnifyRef } as Record<string, unknown>,
        ipAddress,
      });

      throw new BadRequestException(`Payment execution failed: ${error.message}`);
    }
  }

  async findAll(params: {
    userId: string;
    status?: string;
    limit: number;
    offset: number;
  }) {
    const where: Record<string, any> = { userId: params.userId };
    if (params.status) {
      where.status = params.status;
    }

    const [data, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: params.limit,
        skip: params.offset,
      }),
      this.prisma.payment.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        limit: params.limit,
        offset: params.offset,
      },
    };
  }

  async getPaymentById(id: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        approval: {
          include: {
            approver: { select: { id: true, name: true } },
            requester: { select: { id: true, name: true } },
          },
        },
        auditLogs: {
          include: {
            user: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return payment;
  }
}
