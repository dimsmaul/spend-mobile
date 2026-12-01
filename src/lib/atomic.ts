import { fail } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

const NOT_FOUND_KEY = {
  wallets: 'wallets.errors.notFound',
  goals: 'goals.errors.notFound',
  budgets: 'budget.errors.notFound',
} as const;

/**
 * Adds `delta` to a numeric column with compare-and-swap, so concurrent writers never
 * overwrite each other. Retries on conflict and throws on any error. `min` clamps the result.
 */
export async function adjustNumeric(
  table: 'wallets' | 'goals' | 'budgets',
  id: string,
  column: 'balance' | 'current_amount' | 'spent_amount',
  delta: number,
  opts: { min?: number } = {},
): Promise<void> {
  // ponytail: 30 retries covers about 30 simultaneous writers on one row; use an RPC beyond that
  for (let attempt = 0; attempt < 30; attempt++) {
    const { data: row, error } = await supabase.from(table).select(column).eq('id', id).maybeSingle();
    if (error) fail(error);
    if (!row) throw new Error(NOT_FOUND_KEY[table]);

    const current = Number((row as unknown as Record<string, unknown>)[column]);
    let next = current + delta;
    if (opts.min !== undefined) next = Math.max(opts.min, next);
    const { data: updated, error: updateError } = await supabase
      .from(table)
      .update({ [column]: next, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq(column, current)
      .select('id');
    if (updateError) fail(updateError);
    if (updated && updated.length > 0) return;
  }
  throw new Error('wallets.errors.concurrentUpdate');
}
