import { Module } from '@nestjs/common';
import { ApprovalController } from './approvals.controller';
import { ApprovalService } from './approvals.service';
import { PaymentsModule } from '../payments/payments.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [PaymentsModule, AuditModule],
  controllers: [ApprovalController],
  providers: [ApprovalService],
})
export class ApprovalsModule {}
