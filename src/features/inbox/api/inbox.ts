import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createTransaction } from '@/features/transactions/api/transactions';
import { fail } from '@/lib/errors';
import { invalidateMoney } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';
import type { InboxItem } from '@/types';

import type { StatementRow } from '../domain/csv';

export async function fetchInbox(): Promise<InboxItem[]> {
  const { data, error } = await supabase
    .from('transaction_inbox')
    .select('*, wallets!transaction_inbox_wallet_id_fkey(name)')
    .eq('status', 'PENDING')
    .is('discarded_at', null)
    .order('date', { ascending: false });
  if (error) fail(error);
  return (data ?? []).map((row: any) => ({
    id: row.id,
    source: row.source,
    description: row.description,
    amount: Number(row.amount),
    date: row.date,
    category: row.category,
    wallet_id: row.wallet_id ?? null,
    wallet_name: row.wallets?.name ?? null,
    // Set on drafts that came from a chat bot.
    photo: typeof row.raw_data?.photo === 'string' ? row.raw_data.photo : null,
    date_guessed: row.raw_data?.date_guessed === true,
  }));
}

/** Every row ever imported from a statement, handled or not, to spot repeats. */
export async function fetchImportedRows(): Promise<StatementRow[]> {
  const { data, error } = await supabase
    .from('transaction_inbox')
    .select('date, description, amount')
    .eq('source', 'BANK_CSV');
  if (error) fail(error);
  return (data ?? []).map((row) => ({ ...row, amount: Number(row.amount) }));
}

/** Saves drafts only: nothing touches a wallet until a draft is approved. */
export async function importRows({
  rows,
  walletId,
  fileName,
}: {
  rows: StatementRow[];
  walletId: string;
  fileName: string;
}): Promise<void> {
  // One insert, so a failure never leaves half a statement behind.
  const { error } = await supabase.from('transaction_inbox').insert(
    rows.map(({ date, description, amount }) => ({
      source: 'BANK_CSV',
      description,
      amount,
      date,
      category: 'Lainnya',
      wallet_id: walletId,
      status: 'PENDING',
      raw_data: { file: fileName },
    })),
  );
  if (error) fail(error);
}

/** A receipt or payment proof shared into the app. Nothing is recorded until it is approved. */
export async function addSharedDraft(
  receipt: { storeName: string; date: string | null; total: number; category: string; items: unknown[] },
  { today, fallbackName }: { today: string; fallbackName: string },
): Promise<void> {
  if (!(receipt.total > 0)) throw new Error('share.errors.noTotal');
  const { error } = await supabase.from('transaction_inbox').insert({
    source: 'RECEIPT',
    description: receipt.storeName || fallbackName,
    amount: receipt.total,
    // The inbox needs a date. A guessed one is flagged, and shown before approval.
    date: receipt.date ?? today,
    category: receipt.category,
    status: 'PENDING',
    raw_data: { shared: true, date_guessed: !receipt.date, items: receipt.items },
  });
  if (error) fail(error);
}

/** Moves a pending draft to `status`; fails when it was already handled. */
async function claim(id: string, status: 'APPROVED' | 'DISCARDED'): Promise<void> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('transaction_inbox')
    .update(status === 'APPROVED' ? { status, posted_at: now } : { status, discarded_at: now })
    .eq('id', id)
    .eq('status', 'PENDING')
    .select('id');
  if (error) fail(error);
  if (!data || data.length === 0) throw new Error('inbox.errors.notPending');
}

export interface Approval {
  item: InboxItem;
  walletId: string;
  category: string;
}

/** Records the draft as an expense. */
export async function approveItem({ item, walletId, category }: Approval): Promise<void> {
  if (!walletId) throw new Error('inbox.errors.walletRequired');
  // Claimed first, so two taps (or the web) can never record it twice.
  await claim(item.id, 'APPROVED');
  try {
    await createTransaction({
      type: 'EXPENSE',
      amount: item.amount,
      category,
      description: item.description,
      wallet_id: walletId,
      date: item.date,
      goal_id: null,
    });
  } catch (err) {
    await supabase
      .from('transaction_inbox')
      .update({ status: 'PENDING', posted_at: null })
      .eq('id', item.id);
    throw err;
  }
}

/** One after the other; stops at the first failure and keeps what was already recorded. */
export async function approveMany(approvals: Approval[]): Promise<void> {
  for (const approval of approvals) await approveItem(approval);
}

export const discardItem = (id: string) => claim(id, 'DISCARDED');

export function useInbox() {
  return useQuery({ queryKey: ['inbox'], queryFn: fetchInbox });
}

function useInboxMutation<T>(mutationFn: (input: T) => Promise<void>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all([client.invalidateQueries({ queryKey: ['inbox'] }), invalidateMoney(client)]),
  });
}

export const useImportRows = () => useInboxMutation(importRows);
export const useApproveItem = () => useInboxMutation(approveItem);
export const useApproveMany = () => useInboxMutation(approveMany);
export const useDiscardItem = () => useInboxMutation(discardItem);
