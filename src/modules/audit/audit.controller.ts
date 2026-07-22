import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('audit')
@UseGuards(JwtAuthGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('payment/:paymentId')
  async getPaymentAudit(@Param('paymentId') paymentId: string) {
    const trail = await this.auditService.getTrail(paymentId);
    return { paymentId, trail };
  }
}
