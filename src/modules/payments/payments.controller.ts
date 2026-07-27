import { Controller, Post, Get, Param, Body, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiOkResponse, ApiCreatedResponse } from '@nestjs/swagger';
import { PaymentService } from './payments.service';
import { AiAgentService } from '../ai-agent/ai-agent.service';
import { CreateIntentDto, QueryPaymentsDto } from './dto/create-intent.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Payments')
@Controller('payments')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PaymentController {
  constructor(
    private readonly paymentService: PaymentService,
    private readonly aiAgentService: AiAgentService,
  ) {}

  @Post('intent')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create payment from natural language' })
  @ApiCreatedResponse({ description: 'Payment created with full flow (verify → policy → execute/approve)' })
  async createIntent(
    @Body() dto: CreateIntentDto,
    @CurrentUser('id') userId: string,
  ) {
    const intent = await this.aiAgentService.parseIntent(dto.message);
    return this.paymentService.processIntent(userId, intent);
  }

  @Get()
  @ApiOperation({ summary: 'List payments for authenticated user' })
  @ApiOkResponse({ description: 'Paginated payments list' })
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
  @ApiOperation({ summary: 'Get payment details with audit trail' })
  @ApiOkResponse({ description: 'Payment with approval and audit trail' })
  async findById(@Param('id') id: string) {
    return this.paymentService.getPaymentById(id);
  }
}
