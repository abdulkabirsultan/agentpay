import { randomUUID } from 'crypto';

export function generateMonnifyReference(paymentId: string): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const shortId = paymentId.split('-').pop()?.toUpperCase() || randomUUID().split('-')[0].toUpperCase();
  return `MNFY|${timestamp}|${shortId}`;
}
