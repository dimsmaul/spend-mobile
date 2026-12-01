import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fail } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

import { checkName } from '../domain/categories';

export interface Category {
  id: string;
  name: string;
}

/** Used only while the categories table is empty or unreachable. */
export const STANDARD_CATEGORIES = [
  'Kuliner',
  'Belanja',
  'Transport',
  'Tagihan',
  'Hiburan',
  'Kesehatan',
  'Investasi',
  'Lainnya',
];

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase.from('categories').select('id, name').order('name');
  if (error) fail(error);
  return data ?? [];
}

export async function createCategory(name: string): Promise<Category> {
  const next = checkName(name, await fetchCategories());
  const { data, error } = await supabase
    .from('categories')
    .insert({ name: next })
    .select('id, name')
    .single();
  if (error) fail(error);
  return data;
}

export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: fetchCategories });
}

export function useCreateCategory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: createCategory,
    onSuccess: () => client.invalidateQueries({ queryKey: ['categories'] }),
  });
}
