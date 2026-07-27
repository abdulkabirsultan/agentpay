import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiOkResponse } from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('Audit')
@Controller('audit')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('payment/:paymentId')
  @ApiOperation({ summary: 'Get audit trail for a payment' })
  @ApiOkResponse({ description: 'Chronological audit trail' })
  async getPaymentAudit(@Param('paymentId') paymentId: string) {
    const trail = await this.auditService.getTrail(paymentId);
    return { paymentId, trail };
  }
}
