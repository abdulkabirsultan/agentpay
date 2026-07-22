import { Module } from '@nestjs/common';
import { PaymentController } from './payments.controller';
import { PaymentService } from './payments.service';
import { MonnifyService } from './monnify.service';
import { AiAgentModule } from '../ai-agent/ai-agent.module';
import { PolicyModule } from '../policy/policy.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [AiAgentModule, PolicyModule, AuditModule],
  controllers: [PaymentController],
  providers: [PaymentService, MonnifyService],
  exports: [PaymentService, MonnifyService],
})
export class PaymentsModule {}
