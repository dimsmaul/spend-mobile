/** Used whenever nothing else fits, so it can be neither renamed nor deleted. */
export const FALLBACK_CATEGORY = 'Lainnya';

export const isLocked = (name: string) => name === FALLBACK_CATEGORY;

/** Throws a translation key when the name cannot be used. `ownId` is the one being renamed. */
export function checkName(
  name: string,
  existing: { id: string; name: string }[],
  ownId?: string,
): string {
  const next = name.trim();
  if (!next) throw new Error('categories.errors.required');
  if (next.length > 50) throw new Error('categories.errors.tooLong');
  const taken = existing.some(
    (c) => c.id !== ownId && c.name.toLowerCase() === next.toLowerCase(),
  );
  if (taken) throw new Error('categories.errors.exists');
  return next;
}

/**
 * The category a new record starts with. A preferred name that was renamed or deleted becomes the
 * fallback. `names` is empty while the list is unknown; then the preference is kept.
 */
export const startingCategory = (preferred: string, names: string[]) =>
  names.length === 0 || names.includes(preferred) ? preferred : FALLBACK_CATEGORY;
