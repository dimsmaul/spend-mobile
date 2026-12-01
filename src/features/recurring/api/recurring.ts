import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { todayLocal } from '@/features/cutoff/domain/cutoff';
import { createTransaction } from '@/features/transactions/api/transactions';
import { fail } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import type { Interval, RecurringRule } from '@/types';

import { occurrenceAt } from '../domain/schedule';

export async function fetchRules(): Promise<RecurringRule[]> {
  const { data, error } = await supabase
    .from('recurring_rules')
    .select('*, wallets!recurring_rules_wallet_id_fkey(name)')
    .order('next_due_date', { ascending: true });
  if (error) fail(error);
  return (data ?? []).map((row: any) => ({
    id: row.id,
    name: row.name,
    amount: Number(row.amount),
    type: row.type,
    interval: row.interval,
    next_due_date: row.next_due_date,
    category: row.category,
    is_paused: !!row.is_paused,
    wallet_id: row.wallet_id ?? null,
    wallet_name: row.wallets?.name ?? null,
  }));
}

export interface RuleInput {
  name: string;
  amount: number;
  type: 'EXPENSE' | 'INCOME';
  interval: Interval;
  next_due_date: string;
  category: string;
  wallet_id: string;
}

/** Checks the input and adds `category_id` when the category name is a known one. */
async function ruleColumns(input: RuleInput) {
  if (!(input.amount > 0)) throw new Error('recurring.errors.invalidAmount');
  if (!input.wallet_id) throw new Error('recurring.errors.walletRequired');
  const category = await supabase
    .from('categories')
    .select('id')
    .eq('name', input.category)
    .maybeSingle();
  if (category.error) fail(category.error);
  return { ...input, ...(category.data ? { category_id: category.data.id } : {}) };
}

export async function createRule(input: RuleInput): Promise<void> {
  const { error } = await supabase
    .from('recurring_rules')
    .insert({ ...(await ruleColumns(input)), is_paused: false });
  if (error) fail(error);
}

async function patchRule(id: string, patch: Record<string, unknown>): Promise<void> {
  const { data, error } = await supabase
    .from('recurring_rules')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('id');
  if (error) fail(error);
  // Matching no row is not an error for the database, but it is for the user.
  if (!data || data.length === 0) throw new Error('recurring.errors.notFound');
}

export const updateRule = async (id: string, input: RuleInput) =>
  patchRule(id, await ruleColumns(input));
export const setRulePaused = (id: string, paused: boolean) => patchRule(id, { is_paused: paused });

export async function deleteRule(id: string): Promise<void> {
  const { error } = await supabase.from('recurring_rules').delete().eq('id', id);
  if (error) fail(error);
}

export interface RunResult {
  created: number;
  errors: { name: string; message: string }[];
}

const MAX_CATCHUP = 366;

/**
 * Records a transaction for every due occurrence of every active rule, oldest first, and moves
 * `next_due_date` past `today`. Each occurrence is first claimed with a compare-and-swap on
 * `next_due_date`, so the app and the web running at once never record it twice. A failed
 * transaction releases the claim, to be tried again later. Rules without a usable wallet wait.
 */
export async function runDueRules(today: string = todayLocal()): Promise<RunResult> {
  const result: RunResult = { created: 0, errors: [] };
  const rules = await supabase
    .from('recurring_rules')
    .select('*')
    .eq('is_paused', false)
    .lte('next_due_date', today)
    .order('next_due_date', { ascending: true });
  if (rules.error) fail(rules.error);
  if (!rules.data || rules.data.length === 0) return result;

  const wallets = await supabase.from('wallets').select('id').eq('is_archived', false);
  if (wallets.error) fail(wallets.error);
  const active = new Set((wallets.data ?? []).map((w) => w.id));

  for (const rule of rules.data) {
    if (!rule.wallet_id || !active.has(rule.wallet_id)) continue;
    const start: string = rule.next_due_date;
    let occurrence = start;

    for (let k = 0; occurrence <= today && k < MAX_CATCHUP; k++) {
      const next = occurrenceAt(start, rule.interval, k + 1);
      const claim = await supabase
        .from('recurring_rules')
        .update({ next_due_date: next, updated_at: new Date().toISOString() })
        .eq('id', rule.id)
        .eq('next_due_date', occurrence)
        .eq('is_paused', false)
        .select('id');
      if (claim.error) {
        result.errors.push({ name: rule.name, message: claim.error.message });
        break;
      }
      // Someone else claimed it, or paused the rule.
      if (claim.data?.length !== 1) break;

      try {
        await createTransaction({
          type: rule.type,
          amount: Number(rule.amount),
          category: rule.category,
          description: rule.name,
          wallet_id: rule.wallet_id,
          date: occurrence,
          goal_id: null,
          notes: `recurring:${rule.id}`,
        });
        result.created++;
      } catch (error) {
        await supabase
          .from('recurring_rules')
          .update({ next_due_date: occurrence })
          .eq('id', rule.id)
          .eq('next_due_date', next);
        result.errors.push({ name: rule.name, message: (error as Error).message });
        break;
      }
      occurrence = next;
    }
  }
  return result;
}

export function useRules() {
  return useQuery({ queryKey: ['recurring'], queryFn: fetchRules });
}

function useRuleMutation<T>(mutationFn: (input: T) => Promise<void>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => client.invalidateQueries({ queryKey: ['recurring'] }),
  });
}

export const useCreateRule = () => useRuleMutation(createRule);
export const useUpdateRule = () =>
  useRuleMutation(({ id, input }: { id: string; input: RuleInput }) => updateRule(id, input));
export const usePauseRule = () =>
  useRuleMutation(({ id, paused }: { id: string; paused: boolean }) => setRulePaused(id, paused));
export const useDeleteRule = () => useRuleMutation(deleteRule);
