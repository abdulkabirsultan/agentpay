import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { PaymentService } from './payments.service';
import { AiAgentService } from '../ai-agent/ai-agent.service';
import { CreateIntentDto, QueryPaymentsDto } from './dto/create-intent.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('payments')
@UseGuards(JwtAuthGuard)
export class PaymentController {
  constructor(
    private readonly paymentService: PaymentService,
    private readonly aiAgentService: AiAgentService,
  ) {}

  @Post('intent')
  @HttpCode(HttpStatus.CREATED)
  async createIntent(
    @Body() dto: CreateIntentDto,
    @CurrentUser('id') userId: string,
  ) {
    const intent = await this.aiAgentService.parseIntent(dto.message);
    return this.paymentService.processIntent(userId, intent);
  }

  @Get()
  async findAll(
    @CurrentUser('id') userId: string,
    @Query() query: QueryPaymentsDto,
  ) {
    return this.paymentService.findAll({
      userId,
      status: query.status,
      limit: parseInt(query.limit || '20', 10),
      offset: parseInt(query.offset || '0', 10),
    });
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.paymentService.getPaymentById(id);
  }
}
