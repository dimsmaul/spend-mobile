import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

import { queryClient } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';

/**
 * Only real Supabase Auth sessions. The web app's bootstrap login and offline password
 * fallback are intentionally not ported: neither is verified by the server.
 */
export const useAuthStore = create<{
  session: Session | null;
  isLoading: boolean;
  /** The invitation code gave a session, but the password is not set yet. */
  acceptingInvite: boolean;
}>(() => ({
  session: null,
  isLoading: true,
  acceptingInvite: false,
}));

/** Keeps the store in step with Supabase. Returns the unsubscribe function. */
export function initAuth(): () => void {
  // onAuthStateChange emits INITIAL_SESSION with the stored session, so no separate getSession call.
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    useAuthStore.setState({ session, isLoading: false });
    if (!session) queryClient.clear();
  });
  return () => data.subscription.unsubscribe();
}

export async function signIn(email: string, password: string): Promise<{ failed: boolean }> {
  try {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { failed: !!error };
  } catch {
    return { failed: true };
  }
}

/**
 * Turns an emailed invitation code into an account with a password. The app stays on the
 * signed-out screens until the password is saved. Resolves to what went wrong, or null.
 */
export async function acceptInvite(
  email: string,
  code: string,
  password: string,
): Promise<'code' | 'password' | null> {
  try {
    // A code works once. After a refused password, the session it gave is used again.
    const { acceptingInvite, session } = useAuthStore.getState();
    if (!acceptingInvite || !session) {
      useAuthStore.setState({ acceptingInvite: true });
      const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'invite' });
      if (error) {
        useAuthStore.setState({ acceptingInvite: false });
        return 'code';
      }
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return 'password';
    useAuthStore.setState({ acceptingInvite: false });
    return null;
  } catch {
    const failedAtPassword = !!useAuthStore.getState().session;
    if (!failedAtPassword) useAuthStore.setState({ acceptingInvite: false });
    return failedAtPassword ? 'password' : 'code';
  }
}

export async function signOut(): Promise<void> {
  // 'local' clears this device even when the server cannot be reached.
  await supabase.auth.signOut({ scope: 'local' });
  useAuthStore.setState({ acceptingInvite: false });
}
