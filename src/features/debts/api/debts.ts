import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { todayLocal } from '@/features/cutoff/domain/cutoff';
import { adjustNumeric } from '@/lib/atomic';
import { fail } from '@/lib/errors';
import { invalidateMoney } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';
import type { Debt, DebtType } from '@/types';

import { debtStatus, paymentImpact } from '../domain/debts';

function mapDebt(row: any): Debt {
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    person_name: row.person_name,
    amount: Number(row.amount),
    remaining_amount: Number(row.remaining_amount),
    due_date: row.due_date,
    wallet_id: row.wallet_id ?? null,
    wallet_name: row.wallets?.name ?? null,
    notes: row.notes || null,
  };
}

export async function fetchDebts(): Promise<Debt[]> {
  const { data, error } = await supabase
    .from('debts')
    .select('*, wallets!debts_wallet_id_fkey(name)')
    .order('due_date', { ascending: true });
  if (error) fail(error);
  return (data ?? []).map(mapDebt);
}

export interface DebtInput {
  type: DebtType;
  person_name: string;
  amount: number;
  due_date: string;
  wallet_id: string;
  notes: string | null;
}

/** Recording a debt moves no money; only payments do. */
export async function createDebt(input: DebtInput): Promise<void> {
  if (!(input.amount > 0)) throw new Error('debts.errors.invalidAmount');
  const { error } = await supabase
    .from('debts')
    .insert({ ...input, remaining_amount: input.amount, status: 'UNPAID' });
  if (error) fail(error);
}

export type DebtDetails = Pick<Debt, 'person_name' | 'due_date' | 'notes'>;

export async function updateDebt(id: string, details: DebtDetails): Promise<void> {
  const { data, error } = await supabase
    .from('debts')
    .update({ ...details, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('id');
  if (error) fail(error);
  if (!data || data.length === 0) throw new Error('debts.errors.notFound');
}

export interface PaymentInput {
  debtId: string;
  amount: number;
  walletId: string;
  note: string | null;
}

/** A part or full payment: lowers what is left, moves the wallet, and keeps a payment record. */
export async function recordPayment({ debtId, amount, walletId, note }: PaymentInput) {
  if (!(amount > 0)) throw new Error('debts.errors.invalidAmount');
  if (!walletId) throw new Error('debts.errors.walletRequired');

  let before: any;
  let applied = false;
  // Compare-and-swap on the remaining amount, so two payments never overwrite each other.
  for (let attempt = 0; attempt < 5 && !applied; attempt++) {
    const found = await supabase.from('debts').select('*').eq('id', debtId).maybeSingle();
    if (found.error) fail(found.error);
    if (!found.data) throw new Error('debts.errors.notFound');
    before = found.data;
    const remaining = Number(before.remaining_amount);
    if (amount > remaining) throw new Error('debts.errors.exceedsRemaining');

    const saved = await supabase
      .from('debts')
      .update({
        remaining_amount: remaining - amount,
        status: debtStatus(Number(before.amount), remaining - amount),
        updated_at: new Date().toISOString(),
      })
      .eq('id', debtId)
      .eq('remaining_amount', remaining)
      .select('id');
    if (saved.error) fail(saved.error);
    applied = !!saved.data && saved.data.length > 0;
  }
  if (!applied) throw new Error('wallets.errors.concurrentUpdate');

  // ponytail: best-effort rollback, not a DB transaction; use an RPC for strict atomicity
  const restoreDebt = () =>
    supabase
      .from('debts')
      .update({ remaining_amount: Number(before.remaining_amount), status: before.status })
      .eq('id', debtId);
  const delta = paymentImpact(before.type, amount);
  try {
    await adjustNumeric('wallets', walletId, 'balance', delta);
  } catch (err) {
    await restoreDebt();
    throw err;
  }

  const { error } = await supabase
    .from('debt_payments')
    .insert({ debt_id: debtId, wallet_id: walletId, amount, note, date: todayLocal() });
  if (error) {
    await adjustNumeric('wallets', walletId, 'balance', -delta).catch(() => {});
    await restoreDebt();
    fail(error);
  }
}

/** Removes the record only. Wallet balances are not reverted (the same as the web app). */
export async function deleteDebt(id: string): Promise<void> {
  const { error } = await supabase.from('debts').delete().eq('id', id);
  if (error) fail(error);
}

export function useDebts() {
  return useQuery({ queryKey: ['debts'], queryFn: fetchDebts });
}

function useDebtMutation<T>(mutationFn: (input: T) => Promise<void>) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => invalidateMoney(client) });
}

export const useCreateDebt = () => useDebtMutation(createDebt);
export const useUpdateDebt = () =>
  useDebtMutation(({ id, details }: { id: string; details: DebtDetails }) =>
    updateDebt(id, details),
  );
export const usePayDebt = () => useDebtMutation(recordPayment);
export const useDeleteDebt = () => useDebtMutation(deleteDebt);
