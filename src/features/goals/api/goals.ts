import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { adjustNumeric } from '@/lib/atomic';
import { fail } from '@/lib/errors';
import { invalidateMoney } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';
import type { Goal } from '@/types';

function mapGoal(row: any): Goal {
  return {
    id: row.id,
    name: row.name,
    target_amount: Number(row.target_amount),
    current_amount: Number(row.current_amount),
    deadline: row.deadline || null,
    wallet_id: row.wallet_id ?? null,
    icon: row.icon || null,
  };
}

export async function fetchGoals(): Promise<Goal[]> {
  const { data, error } = await supabase
    .from('goals')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) fail(error);
  return (data ?? []).map(mapGoal);
}

export interface GoalInput {
  name: string;
  target_amount: number;
  deadline: string | null;
  icon: string | null;
  wallet_ids: string[];
}

/** Makes exactly the chosen wallets list this goal. */
async function setGoalWallets(goalId: string, walletIds: string[]): Promise<void> {
  const { data, error } = await supabase.from('wallets').select('id, goal_ids');
  if (error) fail(error);
  for (const wallet of data ?? []) {
    const ids: string[] = wallet.goal_ids ?? [];
    const wanted = walletIds.includes(wallet.id);
    if (ids.includes(goalId) === wanted) continue;
    const next = wanted ? [...ids, goalId] : ids.filter((id) => id !== goalId);
    const saved = await supabase
      .from('wallets')
      .update({ goal_ids: next, updated_at: new Date().toISOString() })
      .eq('id', wallet.id);
    if (saved.error) fail(saved.error);
  }
}

const columns = ({ wallet_ids, ...input }: GoalInput) => ({
  ...input,
  wallet_id: wallet_ids[0] ?? null,
});

export async function createGoal({
  current_amount,
  ...input
}: GoalInput & { current_amount: number }): Promise<void> {
  const { data, error } = await supabase
    .from('goals')
    .insert({ ...columns(input), current_amount, is_emergency_fund: false })
    .select('id')
    .single();
  if (error) fail(error);
  await setGoalWallets(data.id, input.wallet_ids);
}

/** The saved amount is not edited here: it only moves through deposits and transactions. */
export async function updateGoal(id: string, input: GoalInput): Promise<void> {
  const { data, error } = await supabase
    .from('goals')
    .update(columns(input))
    .eq('id', id)
    .select('id');
  if (error) fail(error);
  if (!data || data.length === 0) throw new Error('goals.errors.notFound');
  await setGoalWallets(id, input.wallet_ids);
}

/**
 * Counts money already set aside towards a goal. Only the goal's amount changes: no wallet
 * balance and no transaction (the same as the web app).
 */
export async function depositToGoal(id: string, amount: number): Promise<void> {
  if (!(amount > 0)) throw new Error('goals.errors.invalidAmount');
  await adjustNumeric('goals', id, 'current_amount', amount);
  const { error } = await supabase
    .from('goal_transactions')
    .insert({ goal_id: id, amount, direction: 'DEPOSIT' });
  if (error) {
    await adjustNumeric('goals', id, 'current_amount', -amount).catch(() => {});
    fail(error);
  }
}

export async function deleteGoal(id: string): Promise<void> {
  const { error } = await supabase.from('goals').delete().eq('id', id);
  if (error) fail(error);
  // `wallets.goal_ids` has no foreign key, so the id has to be removed by hand.
  await setGoalWallets(id, []);
}

export function useGoals() {
  return useQuery({ queryKey: ['goals'], queryFn: fetchGoals });
}

function useGoalMutation<T>(mutationFn: (input: T) => Promise<void>) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => invalidateMoney(client) });
}

export const useCreateGoal = () => useGoalMutation(createGoal);
export const useUpdateGoal = () =>
  useGoalMutation(({ id, input }: { id: string; input: GoalInput }) => updateGoal(id, input));
export const useDepositGoal = () =>
  useGoalMutation(({ id, amount }: { id: string; amount: number }) => depositToGoal(id, amount));
export const useDeleteGoal = () => useGoalMutation(deleteGoal);
