// What a transaction does to wallets and goals. Pure rules, ported from the web app.
import type { TransactionType } from '@/types';

export function walletImpact(type: TransactionType, amount: number): number {
  return type === 'INCOME' ? amount : type === 'EXPENSE' ? -amount : 0;
}

/**
 * Spending from a wallet into a goal is saving: the wallet goes down and the goal goes up.
 * Only an expense can be linked to a goal; income and transfers never move one.
 */
export function goalContribution(
  type: TransactionType,
  amount: number,
  goalId: string | null,
): number {
  return type === 'EXPENSE' && goalId && amount > 0 ? amount : 0;
}

interface GoalSide {
  goalId: string | null;
  type: TransactionType;
  amount: number;
}

/** goal id -> change to apply when a transaction goes from `before` to `after`. */
export function goalDeltas(before: GoalSide, after: GoalSide): Map<string, number> {
  const deltas = new Map<string, number>();
  const add = (goalId: string | null, delta: number) => {
    if (goalId && delta !== 0) deltas.set(goalId, (deltas.get(goalId) ?? 0) + delta);
  };
  add(before.goalId, -goalContribution(before.type, before.amount, before.goalId));
  add(after.goalId, goalContribution(after.type, after.amount, after.goalId));
  for (const [goalId, delta] of deltas) if (delta === 0) deltas.delete(goalId);
  return deltas;
}

/**
 * Wallet changes that undo a transfer: the source gets the amount and the admin fee back,
 * the destination gives the amount back. A wallet that no longer exists is skipped.
 */
export function transferReversal(transfer: {
  walletId: string | null;
  toWalletId: string | null;
  amount: number;
  adminFee: number;
}): { walletId: string; delta: number }[] {
  return [
    { walletId: transfer.walletId, delta: transfer.amount + transfer.adminFee },
    { walletId: transfer.toWalletId, delta: -transfer.amount },
  ].filter((step): step is { walletId: string; delta: number } => !!step.walletId);
}
