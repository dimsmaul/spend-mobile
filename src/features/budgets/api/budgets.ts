import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchCategories } from '@/features/categories/api/categories';
import { checkName, isLocked } from '@/features/categories/domain/categories';
import { fetchCutoff } from '@/features/cutoff/api/cutoff';
import { DEFAULT_CUTOFF, periodOf, todayLocal } from '@/features/cutoff/domain/cutoff';
import { fail } from '@/lib/errors';
import { invalidateMoney } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';
import type { Budget } from '@/types';

import { sumSpentByBudget } from '../domain/spent';

const loadCutoff = () => fetchCutoff().catch(() => DEFAULT_CUTOFF);

/** budget id -> covered category ids. A missing link table just means "no categories yet". */
async function fetchLinks(budgetIds: string[]): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  if (budgetIds.length === 0) return map;
  const { data, error } = await supabase
    .from('budget_categories')
    .select('budget_id, category_id')
    .in('budget_id', budgetIds);
  if (error) return map;
  for (const l of data ?? []) {
    map.set(l.budget_id, [...(map.get(l.budget_id) ?? []), l.category_id]);
  }
  return map;
}

/** Like the web app, spend is calculated from the transactions on every read, never read from the cached column. */
async function withSpent(rows: any[]): Promise<Budget[]> {
  const links = await fetchLinks(rows.map((b) => b.id));
  const categoryIds = [...new Set([...links.values()].flat())];
  let nameById = new Map<string, string>();
  let expenses: { amount: number; date: string; category: string }[] = [];

  if (categoryIds.length > 0) {
    const cats = await supabase.from('categories').select('id, name').in('id', categoryIds);
    if (cats.error) fail(cats.error);
    nameById = new Map((cats.data ?? []).map((c) => [c.id, c.name]));

    const txs = await supabase
      .from('transactions')
      .select('amount, date, category')
      .eq('type', 'EXPENSE')
      .in('category', [...new Set(nameById.values())]);
    if (txs.error) fail(txs.error);
    expenses = txs.data ?? [];
  }

  const spent = sumSpentByBudget(rows, links, nameById, expenses, await loadCutoff());
  return rows.map((b) => ({
    id: b.id,
    category: b.category,
    period: b.period,
    target_amount: Number(b.target_amount),
    spent_amount: spent.get(b.id) ?? 0,
    category_ids: links.get(b.id) ?? [],
  }));
}

/** The budgets of one period; without one, of the period today falls in (following the cut-off). */
export async function fetchBudgets(wanted?: string): Promise<Budget[]> {
  const period = wanted ?? periodOf(todayLocal(), await loadCutoff());
  const { data, error } = await supabase.from('budgets').select('*').eq('period', period);
  if (error) fail(error);
  return withSpent(data ?? []);
}

export async function fetchBudgetById(id: string): Promise<Budget | null> {
  const { data, error } = await supabase.from('budgets').select('*').eq('id', id).maybeSingle();
  if (error) fail(error);
  return data ? (await withSpent([data]))[0] : null;
}

/** Keeps the stored spent_amount column in step; it is a cache for other readers. */
async function recomputeSpent(id: string): Promise<void> {
  const budget = await fetchBudgetById(id);
  if (!budget) return;
  const { error } = await supabase
    .from('budgets')
    .update({ spent_amount: budget.spent_amount, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) fail(error);
}

async function setLinks(budgetId: string, categoryIds: string[]): Promise<void> {
  const removed = await supabase.from('budget_categories').delete().eq('budget_id', budgetId);
  if (removed.error) fail(removed.error);
  if (categoryIds.length === 0) return;
  const { error } = await supabase
    .from('budget_categories')
    .insert(categoryIds.map((category_id) => ({ budget_id: budgetId, category_id })));
  if (error) fail(error);
}

export interface BudgetInput {
  category: string;
  target_amount: number;
  category_ids: string[];
}

export async function createBudget({
  category_ids,
  ...columns
}: BudgetInput & { period: string }): Promise<void> {
  const { data, error } = await supabase
    .from('budgets')
    .insert({ ...columns, spent_amount: 0 })
    .select('id')
    .single();
  if (error) fail(error);
  try {
    await setLinks(data.id, category_ids);
    await recomputeSpent(data.id);
  } catch (err) {
    await supabase.from('budgets').delete().eq('id', data.id);
    throw err;
  }
}

export async function updateBudget(id: string, { category_ids, ...columns }: BudgetInput) {
  const { data, error } = await supabase
    .from('budgets')
    .update({ ...columns, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('id');
  if (error) fail(error);
  if (!data || data.length === 0) throw new Error('budget.errors.notFound');
  await setLinks(id, category_ids);
  await recomputeSpent(id);
}

export async function deleteBudget(id: string): Promise<void> {
  const { error } = await supabase.from('budgets').delete().eq('id', id);
  if (error) fail(error);
}

async function findUnlocked(categoryId: string) {
  const all = await fetchCategories();
  const current = all.find((c) => c.id === categoryId);
  if (!current) throw new Error('categories.errors.notFound');
  if (isLocked(current.name)) throw new Error('categories.errors.locked');
  return { all, current };
}

/** Records store the category by name, so a rename rewrites them too. */
const NAMED_BY_TEXT = ['transactions', 'recurring_rules', 'transaction_inbox'];

export async function renameCategory(categoryId: string, name: string): Promise<void> {
  const { all, current } = await findUnlocked(categoryId);
  const next = checkName(name, all, categoryId);
  if (next === current.name) return;
  // The category row goes last: after a failure it still has the old name, so trying again
  // picks up the records that were not rewritten yet.
  for (const table of NAMED_BY_TEXT) {
    const { error } = await supabase
      .from(table)
      .update({ category: next })
      .eq('category', current.name);
    if (error) fail(error);
  }
  const { error } = await supabase.from('categories').update({ name: next }).eq('id', categoryId);
  if (error) fail(error);
  const links = await supabase
    .from('budget_categories')
    .select('budget_id')
    .eq('category_id', categoryId);
  if (links.error) fail(links.error);
  for (const l of links.data ?? []) await recomputeSpent(l.budget_id);
}

/** Budgets that covered the category lose it and are recalculated. Old transactions keep the text. */
export async function deleteCategory(categoryId: string): Promise<void> {
  await findUnlocked(categoryId);
  const links = await supabase
    .from('budget_categories')
    .select('budget_id')
    .eq('category_id', categoryId);
  if (links.error) fail(links.error);
  const unlink = await supabase.from('budget_categories').delete().eq('category_id', categoryId);
  if (unlink.error) fail(unlink.error);
  const { error } = await supabase.from('categories').delete().eq('id', categoryId);
  if (error) fail(error);
  for (const l of links.data ?? []) await recomputeSpent(l.budget_id);
}

export function useBudgets(period?: string) {
  return useQuery({
    queryKey: period ? ['budgets', 'period', period] : ['budgets'],
    queryFn: () => fetchBudgets(period),
  });
}

export function useBudget(id: string) {
  return useQuery({ queryKey: ['budgets', id], queryFn: () => fetchBudgetById(id) });
}

function useBudgetMutation<T>(mutationFn: (input: T) => Promise<void>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['categories'] }),
        invalidateMoney(client),
      ]),
  });
}

export const useCreateBudget = () => useBudgetMutation(createBudget);
export const useUpdateBudget = () =>
  useBudgetMutation(({ id, input }: { id: string; input: BudgetInput }) => updateBudget(id, input));
export const useDeleteBudget = () => useBudgetMutation(deleteBudget);
export const useDeleteCategory = () => useBudgetMutation(deleteCategory);

export function useRenameCategory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => renameCategory(id, name),
    // The name shows up almost everywhere.
    onSettled: () => client.invalidateQueries(),
  });
}
