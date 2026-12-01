import type { Flow } from './types';

export function computeFee(flow: Flow, amount: number): number {
  if (!amount || !flow.feeRate) return 0;
  return Math.max(100, Math.round(amount * flow.feeRate));
}
