import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PaymentService } from '../payments/payments.service';
import { ActionType } from '../../shared/enums/action-type.enum';

@Injectable()
export class ApprovalService {
  private readonly logger = new Logger(ApprovalService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly paymentService: PaymentService,
  ) {}

  async getPendingForApprover(approverId: string) {
    const approvals = await this.prisma.approval.findMany({
      where: {
        approverId,
        status: 'PENDING',
      },
      include: {
        payment: {
          select: {
            id: true,
            amount: true,
            currency: true,
            recipientName: true,
            purpose: true,
            status: true,
            createdAt: true,
            user: {
              select: { id: true, name: true },
            },
          },
        },
        requester: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return { data: approvals };
  }

  async approve(approvalId: string, approverId: string, ipAddress?: string) {
    const approval = await this.prisma.approval.findUnique({
      where: { id: approvalId },
      include: { payment: true },
    });

    if (!approval) {
      throw new NotFoundException('Approval not found');
    }

    if (approval.approverId !== approverId) {
      throw new ForbiddenException('You are not the assigned approver');
    }

    if (approval.status !== 'PENDING') {
      throw new BadRequestException(
        `Approval is already ${approval.status}`,
      );
    }

    await this.prisma.approval.update({
      where: { id: approvalId },
      data: {
        status: 'APPROVED',
        respondedAt: new Date(),
      },
    });

    await this.prisma.payment.update({
      where: { id: approval.paymentId },
      data: { status: 'APPROVED' },
    });

    await this.auditService.logAction({
      action: ActionType.APPROVED,
      userId: approverId,
      paymentId: approval.paymentId,
      metadata: { approvalId, approverName: 'Approver' },
      ipAddress,
    });

    const executedPayment = await this.paymentService.executePayment(
      approval.paymentId,
      ipAddress,
    );

    return {
      id: approval.id,
      status: 'APPROVED',
      payment: {
        id: executedPayment.id,
        status: executedPayment.status,
        monnifyRef: (executedPayment as any).monnifyRef,
      },
    };
  }

  async reject(
    approvalId: string,
    approverId: string,
    reason?: string,
    ipAddress?: string,
  ) {
    const approval = await this.prisma.approval.findUnique({
      where: { id: approvalId },
      include: { payment: true },
    });

    if (!approval) {
      throw new NotFoundException('Approval not found');
    }

    if (approval.approverId !== approverId) {
      throw new ForbiddenException('You are not the assigned approver');
    }

    if (approval.status !== 'PENDING') {
      throw new BadRequestException(
        `Approval is already ${approval.status}`,
      );
    }

    await this.prisma.approval.update({
      where: { id: approvalId },
      data: {
        status: 'REJECTED',
        reason: reason || null,
        respondedAt: new Date(),
      },
    });

    await this.prisma.payment.update({
      where: { id: approval.paymentId },
      data: { status: 'REJECTED' },
    });

    await this.auditService.logAction({
      action: ActionType.REJECTED,
      userId: approverId,
      paymentId: approval.paymentId,
      metadata: { approvalId, reason },
      ipAddress,
    });

    return {
      id: approval.id,
      status: 'REJECTED',
      reason: reason || null,
      payment: {
        id: approval.paymentId,
        status: 'REJECTED',
      },
    };
  }
}
