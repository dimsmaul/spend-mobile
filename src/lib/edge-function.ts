import { supabase } from '@/lib/supabase';

/** Server error codes that have their own wording in the app. */
const KNOWN = [
  'not_signed_in',
  'not_allowed',
  'not_configured',
  'message_too_long',
  'context_too_long',
  'no_credit',
  'rate_limited',
  'invalid_email',
  'email_taken',
  'email_not_authorized',
  'not_found',
  'protected',
  'already_active',
  'photo_gone',
  'invalid_input',
  'bad_token',
  'bad_secret',
  'platform_failed',
  'bad_key',
  'no_key',
  'bad_answer',
];

/**
 * Calls one of the project's Edge Functions. A failure becomes an `<area>.errors.<code>`
 * translation key.
 */
export async function callFunction(name: string, area: string, body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    // For an HTTP error, `context` is the response; a missing function answers 404.
    const response = (error as { context?: Response }).context;
    if (response?.status === 404) throw new Error(`${area}.errors.not_deployed`);
    const answer = await response?.json?.().catch(() => null);
    const code = KNOWN.includes(answer?.error) ? answer.error : 'failed';
    throw new Error(`${area}.errors.${code}`);
  }
  return data as Record<string, unknown> | null;
}
