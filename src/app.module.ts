import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import appConfig from './config/app.config';
import monnifyConfig from './config/monnify.config';
import geminiConfig from './config/gemini.config';
import { PrismaModule } from './modules/prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { AiAgentModule } from './modules/ai-agent/ai-agent.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { PolicyModule } from './modules/policy/policy.module';
import { ApprovalsModule } from './modules/approvals/approvals.module';
import { AuditModule } from './modules/audit/audit.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AppController } from './app.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, monnifyConfig, geminiConfig],
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    AiAgentModule,
    PaymentsModule,
    PolicyModule,
    ApprovalsModule,
    AuditModule,
    NotificationsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
