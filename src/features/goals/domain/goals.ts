import type { Goal, Wallet } from '@/types';

/** Percentage saved, clamped to 0-100; 0 without a target. */
export function goalProgress(current: number, target: number): number {
  if (!(target > 0)) return 0;
  return Math.min(100, Math.max(0, Math.round((current / target) * 100)));
}

/** Still needed to reach the target; never negative. */
export const goalRemaining = (current: number, target: number) => Math.max(0, target - current);

/** Connected through the wallet's list or the goal's primary wallet. */
export const isConnected = (goal: Goal, wallet: Wallet) =>
  wallet.goal_ids.includes(goal.id) || goal.wallet_id === wallet.id;

export function goalsOfWallet(goals: Goal[], wallet: Wallet | undefined): Goal[] {
  return wallet ? goals.filter((goal) => isConnected(goal, wallet)) : [];
}
