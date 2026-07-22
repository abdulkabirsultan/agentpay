import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { generateObject, streamText } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { paymentIntentSchema } from './schemas/payment-intent.schema';

const SYSTEM_PROMPT = `You are AgentPay, a professional financial AI assistant for African businesses. 
Your role is to help users execute payments, verify accounts, and manage approvals.
You operate with Monnify's secure payment infrastructure.
Be concise, professional, and context-aware. Always confirm amounts and recipient details before execution.
When you cannot fulfill a request, explain why and suggest alternatives.`;

@Injectable()
export class AiAgentService {
  private readonly logger = new Logger(AiAgentService.name);
  private provider!: ReturnType<typeof createGoogleGenerativeAI>;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('gemini.apiKey');
    if (apiKey) {
      this.provider = createGoogleGenerativeAI({
        apiKey,
      });
    } else {
      this.logger.warn('GEMINI_API_KEY not set. AI features will fail.');
    }
  }

  async parseIntent(message: string) {
    try {
      const model = this.provider('gemini-1.5-flash');

      const result = await generateObject({
        model,
        schema: paymentIntentSchema,
        system: SYSTEM_PROMPT,
        prompt: `Parse the following payment request into structured data: "${message}".
Extract:
- action: pay, collect, or schedule
- amount: the numeric amount (in kobo/lowest denomination, e.g., 250000 for ₦250,000)
- currency: always "NGN"
- recipientName: the name of the recipient if mentioned
- recipientAccount: bank account number if mentioned
- recipientBankCode: bank code (058 for GTB/GTBank, 044 for Access Bank, 011 for First Bank)
- purpose: what the payment is for
- urgency: immediate, today, or scheduled
- confidence: how confident you are (0-1)`,
      });

      return result.object;
    } catch (error: any) {
      this.logger.error(`Intent parsing failed: ${error.message}`);
      throw error;
    }
  }

  async chatStream(message: string, history?: { role: string; content: string }[]) {
    const model = this.provider('gemini-1.5-flash');

    const messages = [
      ...(history || []).map((h) => ({
        role: h.role as 'user' | 'assistant',
        content: h.content,
      })),
      { role: 'user' as const, content: message },
    ];

    return streamText({
      model,
      system: SYSTEM_PROMPT,
      messages,
      temperature: 0.7,
    });
  }
}
