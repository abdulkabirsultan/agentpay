import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { generateObject, streamText } from 'ai';
import { createGroq } from '@ai-sdk/groq';
import { paymentIntentSchema } from './schemas/payment-intent.schema';
import { PaymentIntent } from '../../shared/interfaces/payment-intent.interface';

const SYSTEM_PROMPT = `You are AgentPay, a professional financial AI assistant for African businesses. 
Your role is to help users execute payments, verify accounts, and manage approvals.
You operate with Monnify's secure payment infrastructure.
Be concise, professional, and context-aware. Always confirm amounts and recipient details before execution.
When you cannot fulfill a request, explain why and suggest alternatives.`;

const BANK_CODES: Record<string, string> = {
  '058': 'GTB',
  '044': 'ACCESS',
  '011': 'FIRST',
  '221': 'STANBIC',
  '063': 'ZENITH',
  '035': 'WEMA',
  '214': 'FCMB',
  '050': 'ECOBANK',
  '070': 'FIDELITY',
  '232': 'STERLING',
  '033': 'UNITED',
  '032': 'UBA',
  '50515': 'MONIEPOINT',
};

@Injectable()
export class AiAgentService {
  private readonly logger = new Logger(AiAgentService.name);
  private provider: ReturnType<typeof createGroq> | null = null;
  private modelName: string;
  private useAI: boolean;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('groq.apiKey');
    this.modelName = this.configService.get<string>('groq.model') || 'gemma2-9b-it';
    if (apiKey && !apiKey.includes('your-')) {
      try {
        this.provider = createGroq({ apiKey });
        this.useAI = true;
        this.logger.log('Groq AI initialized with ' + this.modelName);
      } catch {
        this.useAI = false;
      }
    } else {
      this.useAI = false;
      this.logger.warn('GROQ_API_KEY not configured. Using rule-based fallback.');
    }
  }

  async parseIntent(message: string): Promise<PaymentIntent> {
    if (this.useAI && this.provider) {
      try {
        return await this.parseWithAI(message);
      } catch (error: any) {
        this.logger.warn(`AI parse failed, falling back to rules: ${error.message}`);
        return this.parseWithRules(message);
      }
    }
    return this.parseWithRules(message);
  }

  private async parseWithAI(message: string): Promise<PaymentIntent> {
    const model = this.provider!(this.modelName);
    const result = await generateObject({
      model: model as any,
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
    return result.object as PaymentIntent;
  }

  private parseWithRules(message: string): PaymentIntent {
    const intent: PaymentIntent = {
      action: 'pay',
      amount: 0,
      currency: 'NGN',
      urgency: 'immediate',
      confidence: 0.85,
    };

    if (/COLLECT/i.test(message)) intent.action = 'collect';
    else if (/SCHEDULE/i.test(message)) intent.action = 'schedule';

    const amountMatch = message.match(/(\d{3,10})(?:\.\d{2})?/);
    if (amountMatch) {
      intent.amount = parseInt(amountMatch[1], 10);
    }

    const accountMatch = message.match(/\b(\d{10})\b/);
    if (accountMatch) {
      intent.recipientAccount = accountMatch[1];
    }

    for (const [code, name] of Object.entries(BANK_CODES)) {
      const regex = new RegExp(name, 'i');
      if (regex.test(message)) {
        intent.recipientBankCode = code;
        break;
      }
    }

    if (!intent.recipientBankCode) {
      const bankCodeMatch = message.match(/\b(\d{3})\b/);
      if (bankCodeMatch && BANK_CODES[bankCodeMatch[1]]) {
        intent.recipientBankCode = bankCodeMatch[1];
      }
    }

    const forMatch = message.match(/for\s+(.+?)(?:\s+to\s|\s+in\s+|\s*$)/i);
    if (forMatch) {
      intent.purpose = forMatch[1].trim();
    }

    const payMatch = message.match(/pay\s+(.+?)\s+(\d{3,10})/i);
    if (payMatch && !intent.recipientName) {
      intent.recipientName = payMatch[1].trim();
    }

    if (!intent.recipientName) {
      const toMatch = message.match(/to\s+(.+?)(?:\s+\d|\s+for|$)/i);
      if (toMatch) {
        intent.recipientName = toMatch[1].trim();
      }
    }

    if (intent.amount === 0) {
      intent.confidence = 0.3;
    }

    return intent;
  }

  async chatStream(message: string, history?: { role: string; content: string }[]) {
    if (this.useAI && this.provider) {
      try {
        const model = this.provider(this.modelName);
        const messages = [
          ...(history || []).map((h) => ({
            role: h.role as 'user' | 'assistant',
            content: h.content,
          })),
          { role: 'user' as const, content: message },
        ];
        return streamText({
          model: model as any,
          system: SYSTEM_PROMPT,
          messages,
          temperature: 0.7,
        });
      } catch {
        return this.createFallbackStream(message);
      }
    }
    return this.createFallbackStream(message);
  }

  private createFallbackStream(message: string) {
    const intent = this.parseWithRules(message);
    let response = '';

    if (intent.action === 'pay' && intent.amount > 0) {
      response = `I'll help you pay ${intent.recipientName || 'the recipient'} ₦${intent.amount.toLocaleString()}.`;
      if (intent.recipientAccount) {
        response += ` I'll verify account ${intent.recipientAccount} first.`;
      }
      if (intent.purpose) {
        response += ` Purpose: ${intent.purpose}.`;
      }
      response += ' Processing your payment now...';
    } else if (intent.action === 'collect') {
      response = `I'll help you set up a collection request. Please provide the customer details and amount.`;
    } else if (intent.action === 'schedule') {
      response = `I'll help you schedule a payment. Please specify the date and frequency.`;
    } else {
      response = `Hi! I'm AgentPay, your financial assistant. I can help you pay suppliers, collect payments, or schedule transactions. Try saying something like "Pay Acme Supplies 250000 for delivery to GTB 0123456789".`;
    }

    const textStream = (async function* () {
      for (const char of response) {
        yield char;
        await new Promise((r) => setTimeout(r, 15));
      }
    })();

    return { textStream } as unknown as ReturnType<typeof streamText>;
  }
}
