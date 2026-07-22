import {
  Controller,
  Post,
  Body,
  UseGuards,
  Res,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { AiAgentService } from './ai-agent.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiAgentController {
  constructor(private readonly aiAgentService: AiAgentService) {}

  @Post('chat')
  async chat(
    @Body() body: { message: string; history?: { role: string; content: string }[] },
    @Res() response: Response,
  ) {
    const result = await this.aiAgentService.chatStream(body.message, body.history);

    response.setHeader('Content-Type', 'text/event-stream');
    response.setHeader('Cache-Control', 'no-cache');
    response.setHeader('Connection', 'keep-alive');

    for await (const chunk of result.textStream) {
      response.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
    }

    response.write('data: [DONE]\n\n');
    response.end();
  }

  @Post('parse-intent')
  @HttpCode(HttpStatus.OK)
  async parseIntent(@Body() body: { message: string }) {
    return this.aiAgentService.parseIntent(body.message);
  }
}
