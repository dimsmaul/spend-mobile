import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fail } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

import { DEFAULT_CUTOFF, type CutoffConfig } from '../domain/cutoff';

/** Stored setting, or plain calendar months when nothing is saved yet. */
export async function fetchCutoff(): Promise<CutoffConfig> {
  const { data, error } = await supabase
    .from('app_settings')
    .select('value')
    .eq('key', 'cutoff')
    .maybeSingle();
  if (error) fail(error);
  const v = data?.value as Partial<CutoffConfig> | undefined;
  if (!v) return DEFAULT_CUTOFF;
  return {
    mode: v.mode === 'LAST_WORKDAY' ? 'LAST_WORKDAY' : 'FIXED_DAY',
    day: Number.isInteger(v.day) && v.day! >= 1 && v.day! <= 31 ? v.day! : 1,
    starts: v.starts && typeof v.starts === 'object' ? v.starts : {},
  };
}

export async function saveCutoff(config: CutoffConfig): Promise<void> {
  const existing = await supabase
    .from('app_settings')
    .select('key')
    .eq('key', 'cutoff')
    .maybeSingle();
  if (existing.error) fail(existing.error);
  const row = { value: config, updated_at: new Date().toISOString() };
  const { error } = existing.data
    ? await supabase.from('app_settings').update(row).eq('key', 'cutoff')
    : await supabase.from('app_settings').insert({ key: 'cutoff', ...row });
  if (error) fail(error);
}

export function useCutoff() {
  return useQuery({ queryKey: ['cutoff'], queryFn: fetchCutoff });
}

export function useSaveCutoff() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: saveCutoff,
    onSuccess: () =>
      Promise.all(
        ['cutoff', 'budgets'].map((key) => client.invalidateQueries({ queryKey: [key] })),
      ),
  });
}
