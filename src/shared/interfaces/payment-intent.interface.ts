export interface PaymentIntent {
  action: 'pay' | 'collect' | 'schedule';
  amount: number;
  currency: string;
  recipientName?: string;
  recipientAccount?: string;
  recipientBankCode?: string;
  purpose?: string;
  urgency?: 'immediate' | 'today' | 'scheduled';
  confidence: number;
}
