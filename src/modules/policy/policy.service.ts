import { Injectable } from '@nestjs/common';
import { PolicyResult } from '../../shared/interfaces/policy-result.interface';

@Injectable()
export class PolicyService {
  private readonly maxAutoPayAmount = 100000;
  private readonly blockedKeywords = ['gambling', 'crypto', 'betting'];

  checkPolicy(userId: string, amount: number, purpose?: string): PolicyResult {
    const lowerPurpose = (purpose || '').toLowerCase();

    for (const keyword of this.blockedKeywords) {
      if (lowerPurpose.includes(keyword)) {
        return {
          approved: false,
          requiresApproval: false,
          reason: `Payments related to '${keyword}' are blocked by policy`,
        };
      }
    }

    if (amount > this.maxAutoPayAmount) {
      return {
        approved: false,
        requiresApproval: true,
        reason: `Amount ₦${amount.toLocaleString()} exceeds auto-approval limit of ₦${this.maxAutoPayAmount.toLocaleString()}`,
      };
    }

    return {
      approved: true,
      requiresApproval: false,
    };
  }
}
