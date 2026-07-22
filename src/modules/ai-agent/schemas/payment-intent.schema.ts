import { z } from 'zod';

export const paymentIntentSchema = z.object({
  action: z.enum(['pay', 'collect', 'schedule']),
  amount: z.number().positive(),
  currency: z.string().default('NGN'),
  recipientName: z.string().optional(),
  recipientAccount: z.string().optional(),
  recipientBankCode: z.string().optional(),
  purpose: z.string().optional(),
  urgency: z.enum(['immediate', 'today', 'scheduled']).optional().default('immediate'),
  confidence: z.number().min(0).max(1),
});

export type PaymentIntentSchema = z.infer<typeof paymentIntentSchema>;
