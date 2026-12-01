import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchCutoff } from '@/features/cutoff/api/cutoff';
import { DEFAULT_CUTOFF, periodOf } from '@/features/cutoff/domain/cutoff';
import { adjustNumeric } from '@/lib/atomic';
import { fail } from '@/lib/errors';
import { invalidateMoney } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';
import type { Transaction, TransactionType } from '@/types';

import { goalContribution, goalDeltas, transferReversal, walletImpact } from '../domain/impact';

const TX_SELECT = '*, wallets!transactions_wallet_id_fkey(name)';

function mapTransaction(row: any): Transaction {
  return {
    id: row.id,
    type: row.type,
    amount: Number(row.amount),
    category: row.category,
    description: row.description,
    date: row.date,
    wallet_id: row.wallet_id ?? '',
    wallet_name: row.wallets?.name ?? null,
    to_wallet_id: row.to_wallet_id ?? null,
    admin_fee: Number(row.admin_fee ?? 0),
    goal_id: row.goal_id ?? null,
  };
}

/** What the create and edit forms save. Transfers are made from the wallets feature. */
export interface TransactionInput {
  type: Exclude<TransactionType, 'TRANSFER'>;
  amount: number;
  category: string;
  description: string;
  wallet_id: string;
  date: string;
  /** The goal an expense saves into. Ignored for income. */
  goal_id: string | null;
  /** Tags automatic transactions: "recurring:<rule id>". */
  notes?: string;
}

async function adjustWallet(walletId: string, delta: number): Promise<void> {
  if (walletId && delta !== 0) await adjustNumeric('wallets', walletId, 'balance', delta);
}

/** A goal that no longer exists is not an error when undoing or moving an old attribution. */
async function adjustGoals(deltas: Map<string, number>): Promise<void> {
  for (const [goalId, delta] of deltas) {
    try {
      await adjustNumeric('goals', goalId, 'current_amount', delta);
    } catch (error) {
      if ((error as Error).message !== 'goals.errors.notFound') throw error;
    }
  }
}

/** Every budget of the transaction's period that covers this category gets `delta` added to its spend. */
async function adjustBudgetSpent(category: string, date: string, delta: number): Promise<void> {
  if (delta === 0 || !category) return;
  const cat = await supabase.from('categories').select('id').eq('name', category).maybeSingle();
  if (cat.error) fail(cat.error);
  if (!cat.data) return;

  const links = await supabase
    .from('budget_categories')
    .select('budget_id')
    .eq('category_id', cat.data.id);
  if (links.error) fail(links.error);
  const budgetIds = (links.data ?? []).map((l) => l.budget_id);
  if (budgetIds.length === 0) return;

  // Calendar months if the cut-off cannot be read, so recording a transaction never depends on it.
  const cutoff = await fetchCutoff().catch(() => DEFAULT_CUTOFF);
  const budgets = await supabase
    .from('budgets')
    .select('id')
    .in('id', budgetIds)
    .eq('period', periodOf(date, cutoff));
  if (budgets.error) fail(budgets.error);
  for (const b of budgets.data ?? []) {
    await adjustNumeric('budgets', b.id, 'spent_amount', delta, { min: 0 });
  }
}

export async function fetchTransactions(): Promise<Transaction[]> {
  const { data, error } = await supabase
    .from('transactions')
    .select(TX_SELECT)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) fail(error);
  return (data ?? []).map(mapTransaction);
}

export async function createTransaction(input: TransactionInput): Promise<void> {
  const goalId = input.type === 'EXPENSE' ? input.goal_id : null;
  const { data, error } = await supabase
    .from('transactions')
    .insert({ ...input, wallet_id: input.wallet_id || null, goal_id: goalId })
    .select('id')
    .single();
  if (error) fail(error);

  // If a side effect fails, undo the ones already applied and remove the row.
  const undo: (() => Promise<void>)[] = [];
  try {
    const delta = walletImpact(input.type, input.amount);
    await adjustWallet(input.wallet_id, delta);
    undo.push(() => adjustWallet(input.wallet_id, -delta));
    const saved = goalContribution(input.type, input.amount, goalId);
    if (goalId && saved !== 0) {
      await adjustNumeric('goals', goalId, 'current_amount', saved);
      undo.push(() => adjustNumeric('goals', goalId, 'current_amount', -saved));
    }
    if (input.type === 'EXPENSE') {
      await adjustBudgetSpent(input.category, input.date, input.amount);
    }
  } catch (err) {
    for (const step of undo.reverse()) await step().catch(() => {});
    await supabase.from('transactions').delete().eq('id', data.id);
    throw err;
  }
}

/** A linked goal stays linked only while the transaction's wallet is connected to it. */
async function keepGoalLink(goalId: string, walletId: string): Promise<string | null> {
  const wallet = await supabase.from('wallets').select('goal_ids').eq('id', walletId).maybeSingle();
  if (wallet.error) fail(wallet.error);
  if (wallet.data?.goal_ids?.includes(goalId)) return goalId;
  const goal = await supabase.from('goals').select('wallet_id').eq('id', goalId).maybeSingle();
  if (goal.error) fail(goal.error);
  return goal.data?.wallet_id === walletId ? goalId : null;
}

export async function updateTransaction(id: string, input: TransactionInput): Promise<void> {
  const found = await supabase.from('transactions').select(TX_SELECT).eq('id', id).maybeSingle();
  if (found.error) fail(found.error);
  if (!found.data) throw new Error('transactions.errNotFound');
  const before = mapTransaction(found.data);
  if (before.type === 'TRANSFER') throw new Error('transactions.errTransferEdit');

  const walletChanged = input.wallet_id !== before.wallet_id;
  const requested = input.type === 'EXPENSE' ? input.goal_id : null;
  // A newly chosen goal, or a new wallet, has to be connected to each other.
  const goalId =
    requested && (walletChanged || requested !== before.goal_id)
      ? await keepGoalLink(requested, input.wallet_id)
      : requested;

  // The row first: if it fails nothing else has been touched.
  const { error } = await supabase
    .from('transactions')
    .update({
      ...input,
      wallet_id: input.wallet_id || null,
      goal_id: goalId,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('id')
    .single();
  if (error) fail(error);

  await adjustGoals(
    goalDeltas(
      { goalId: before.goal_id, type: before.type, amount: before.amount },
      { goalId, type: input.type, amount: input.amount },
    ),
  );

  const oldImpact = walletImpact(before.type, before.amount);
  const newImpact = walletImpact(input.type, input.amount);
  if (walletChanged) {
    await adjustWallet(before.wallet_id, -oldImpact);
    await adjustWallet(input.wallet_id, newImpact);
  } else {
    await adjustWallet(input.wallet_id, newImpact - oldImpact);
  }

  // Reverse the old expense and apply the new one: amount, category, date or type may have changed.
  if (before.type === 'EXPENSE') {
    await adjustBudgetSpent(before.category, before.date, -before.amount);
  }
  if (input.type === 'EXPENSE') {
    await adjustBudgetSpent(input.category, input.date, input.amount);
  }
}

export async function deleteTransaction(id: string): Promise<void> {
  // Delete first and use the deleted row: whoever really removed it reverses it, exactly once.
  const { data, error } = await supabase.from('transactions').delete().eq('id', id).select('*');
  if (error) fail(error);
  if (!data || data.length === 0) return; // already gone
  const tx = mapTransaction(data[0]);

  if (tx.type === 'TRANSFER') {
    // Unlike the web app, deleting a transfer puts both wallets back.
    const steps = transferReversal({
      walletId: tx.wallet_id || null,
      toWalletId: tx.to_wallet_id,
      amount: tx.amount,
      adminFee: tx.admin_fee,
    });
    for (const step of steps) await adjustWallet(step.walletId, step.delta);
    return;
  }

  if (tx.goal_id) {
    await adjustGoals(
      new Map([[tx.goal_id, -goalContribution(tx.type, tx.amount, tx.goal_id)]]),
    );
  }
  await adjustWallet(tx.wallet_id, -walletImpact(tx.type, tx.amount));
  if (tx.type === 'EXPENSE') await adjustBudgetSpent(tx.category, tx.date, -tx.amount);
}

export function useTransactions() {
  return useQuery({ queryKey: ['transactions'], queryFn: fetchTransactions });
}

/** Money mutations refresh even after a failure: part of the change may already be stored. */
function useMoneyMutation<T>(mutationFn: (input: T) => Promise<void>) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => invalidateMoney(client) });
}

export const useCreateTransaction = () => useMoneyMutation(createTransaction);
export const useUpdateTransaction = () =>
  useMoneyMutation(({ id, input }: { id: string; input: TransactionInput }) =>
    updateTransaction(id, input),
  );
export const useDeleteTransaction = () => useMoneyMutation(deleteTransaction);
