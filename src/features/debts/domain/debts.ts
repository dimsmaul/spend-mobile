import type { DebtStatus, DebtType } from '@/types';

export function debtStatus(amount: number, remaining: number): DebtStatus {
  if (remaining <= 0) return 'PAID';
  return remaining >= amount ? 'UNPAID' : 'PARTIALLY_PAID';
}

/** Percentage paid, clamped to 0-100; 0 without a total. */
export function paidPercent(amount: number, remaining: number): number {
  if (!(amount > 0)) return 0;
  return Math.min(100, Math.max(0, Math.round(((amount - remaining) / amount) * 100)));
}

/** Paying my debt takes money out of the wallet; being repaid puts money in. */
export const paymentImpact = (type: DebtType, amount: number) =>
  type === 'PAYABLE' ? -amount : amount;
