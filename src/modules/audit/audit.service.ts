import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ActionType } from '../../shared/enums/action-type.enum';
import { Prisma } from '@prisma/client';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async logAction(params: {
    action: ActionType;
    userId: string;
    paymentId?: string;
    metadata?: Record<string, unknown>;
    ipAddress?: string;
  }) {
    try {
      await this.prisma.auditLog.create({
        data: {
          action: params.action,
          userId: params.userId,
          paymentId: params.paymentId,
          metadata: params.metadata as Prisma.InputJsonValue,
          ipAddress: params.ipAddress,
        },
      });
    } catch (error: any) {
      this.logger.error(`Failed to log audit action: ${error.message}`);
    }
  }

  async getTrail(paymentId: string) {
    return this.prisma.auditLog.findMany({
      where: { paymentId },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }
}
