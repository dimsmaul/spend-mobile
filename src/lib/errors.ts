/** Throw a real Error from a Supabase/PostgREST error object (which is not an Error instance). */
export function fail(error: { message?: string } | null | undefined): never {
  throw new Error(error?.message || 'Unknown error');
}
