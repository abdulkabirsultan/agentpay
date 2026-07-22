export interface PolicyResult {
  approved: boolean;
  requiresApproval: boolean;
  reason?: string;
}
