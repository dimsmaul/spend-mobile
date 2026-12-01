/** "-1500000" -> "-1.500.000". `raw` is digits with an optional leading minus. */
export function groupDigits(raw: string, separator: '.' | ','): string {
  return raw.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/**
 * Turns what an amount field now holds back into raw digits. `shown` is what it held before.
 * Separators are simply dropped: while deleting, "1.50" means 150, not one and a half.
 */
export function readAmountInput(text: string, shown: string): string {
  // Only pasted text can grow a two-digit tail such as "15.000,00": those are cents.
  const pastedCents = text.length >= shown.length && /[.,]\d{2}$/.test(text);
  const digits = (pastedCents ? text.slice(0, -3) : text)
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '')
    .slice(0, 13); // the database column holds 13 whole digits
  return text.trim().startsWith('-') ? `-${digits}` : digits;
}

/**
 * Reads a rupiah amount as typed or pasted: "15000", "15.000", "1,500,000", "15.000,00".
 * Returns a whole number of rupiah, 0 when there is nothing to read.
 */
export function parseAmount(value: string): number {
  const token = value
    .trim()
    .match(/(?:RP\.?\s*)?([0-9]{1,3}(?:[.,][0-9]{3})+(?:[.,][0-9]{2})?|[0-9]+(?:[.,][0-9]+)?)/i);
  let clean = token ? token[1] : value.replace(/[^0-9,.-]/g, '');
  if (!clean) return 0;

  const dot = clean.lastIndexOf('.');
  const comma = clean.lastIndexOf(',');
  if (dot >= 0 && comma >= 0) {
    // Whichever comes last is the decimal mark.
    clean = dot < comma ? clean.replace(/\./g, '').replace(',', '.') : clean.replace(/,/g, '');
  } else if (dot >= 0 || comma >= 0) {
    const mark = dot >= 0 ? '.' : ',';
    const parts = clean.split(mark);
    // Repeated, or followed by exactly three digits: a thousands separator.
    clean = parts.length > 2 || parts[1].length === 3 ? parts.join('') : parts.join('.');
  }

  const amount = parseFloat(clean);
  return Number.isNaN(amount) ? 0 : Math.max(0, Math.round(amount));
}
