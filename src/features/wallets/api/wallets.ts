import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { adjustNumeric } from '@/lib/atomic';
import { todayLocal } from '@/features/cutoff/domain/cutoff';
import { fail } from '@/lib/errors';
import { invalidateMoney } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';
import type { Wallet, WalletType } from '@/types';

function mapWallet(row: any): Wallet {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    balance: Number(row.balance),
    account_number: row.account_number ?? null,
    goal_ids: row.goal_ids ?? [],
  };
}

export async function fetchWallets(): Promise<Wallet[]> {
  const { data, error } = await supabase
    .from('wallets')
    .select('*')
    .eq('is_archived', false)
    .order('created_at', { ascending: true });
  if (error) fail(error);
  return (data ?? []).map(mapWallet);
}

export interface WalletInput {
  name: string;
  type: WalletType;
  balance: number;
  account_number: string | null;
}

const ICONS: Record<WalletType, string> = {
  BANK: 'Landmark',
  E_WALLET: 'Smartphone',
  CASH: 'Banknote',
  INVESTMENT: 'Banknote',
};

export async function createWallet(input: WalletInput): Promise<void> {
  const { error } = await supabase
    .from('wallets')
    .insert({ ...input, currency: 'IDR', icon: ICONS[input.type], goal_ids: [] });
  if (error) fail(error);
}

/** Leave `balance` out unless the user changed it, so a stale form never overwrites newer money. */
export async function updateWallet(
  id: string,
  { balance, ...input }: Omit<WalletInput, 'balance'> & { balance?: number },
): Promise<void> {
  const { data, error } = await supabase
    .from('wallets')
    .update({
      ...input,
      ...(balance === undefined ? {} : { balance }),
      icon: ICONS[input.type],
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('id');
  if (error) fail(error);
  if (!data || data.length === 0) throw new Error('wallets.errors.notFound');
}

/** Wallets are archived, not removed, so their history stays. */
export async function deleteWallet(id: string): Promise<void> {
  const { error } = await supabase.from('wallets').update({ is_archived: true }).eq('id', id);
  if (error) fail(error);
}

export interface TransferInput {
  fromWalletId: string;
  toWalletId: string;
  amount: number;
  adminFee: number;
  note: string;
}

export async function transferBetweenWallets(input: TransferInput): Promise<void> {
  const { fromWalletId, toWalletId, amount, adminFee, note } = input;
  if (!(amount > 0) || adminFee < 0) throw new Error('wallets.errors.invalidAmount');
  if (fromWalletId === toWalletId) throw new Error('wallets.errors.sameWallet');

  // ponytail: best-effort rollback, not a DB transaction; use an RPC if strict atomicity is needed
  const undo: (() => Promise<void>)[] = [];
  const move = async (walletId: string, delta: number) => {
    await adjustNumeric('wallets', walletId, 'balance', delta);
    undo.push(() => adjustNumeric('wallets', walletId, 'balance', -delta));
  };
  try {
    await move(fromWalletId, -(amount + adminFee));
    await move(toWalletId, amount);
    const { error } = await supabase.from('transactions').insert({
      wallet_id: fromWalletId,
      to_wallet_id: toWalletId,
      type: 'TRANSFER',
      amount,
      admin_fee: adminFee,
      category: 'Transfer Antar Dompet',
      description: note,
      date: todayLocal(),
    });
    if (error) fail(error);
  } catch (err) {
    // Without a record the transfer could never be reversed, so the balances go back.
    for (const step of undo.reverse()) await step().catch(() => {});
    throw err;
  }
}

export function useWallets() {
  return useQuery({ queryKey: ['wallets'], queryFn: fetchWallets });
}

function useWalletMutation<T>(mutationFn: (input: T) => Promise<void>) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => invalidateMoney(client) });
}

export const useCreateWallet = () => useWalletMutation(createWallet);
export const useUpdateWallet = () =>
  useWalletMutation(
    ({ id, input }: { id: string; input: Parameters<typeof updateWallet>[1] }) =>
      updateWallet(id, input),
  );
export const useDeleteWallet = () => useWalletMutation(deleteWallet);
export const useTransferWallets = () => useWalletMutation(transferBetweenWallets);
