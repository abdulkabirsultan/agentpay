import { ActionType } from '../enums/action-type.enum';

export interface AuditAction {
  action: ActionType;
  userId: string;
  paymentId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}
