import type { User } from '@supabase/supabase-js';

export function displayName(user: User | undefined): string {
  return user?.user_metadata?.name || user?.email?.split('@')[0] || 'User';
}

/** The first word of the name; also splits an email prefix like "budi.santoso". */
export function firstName(user: User | undefined): string {
  const [first = ''] = displayName(user).trim().split(/[\s._-]+/);
  return first.charAt(0).toUpperCase() + first.slice(1) || 'User';
}
