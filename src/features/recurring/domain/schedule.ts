// Ported from the web app's recurring rules. Keep both in step: they run on the same data.
import type { Interval } from '@/types';

const daysInMonth = (year: number, month0: number) =>
  new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate();

const format = (year: number, month0: number, day: number) =>
  `${year}-${String(month0 + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

/**
 * The k-th occurrence after `start`. Always counted from `start`, so a 31st shortened to the
 * 28th does not drift: 31 Jan -> 28 Feb -> 31 Mar.
 */
export function occurrenceAt(start: string, interval: Interval, k: number): string {
  const [y, m, d] = start.split('-').map(Number);
  if (interval === 'WEEKLY') {
    const date = new Date(Date.UTC(y, m - 1, d + 7 * k));
    return format(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  }
  const months = m - 1 + (interval === 'YEARLY' ? 12 * k : k);
  const year = y + Math.floor(months / 12);
  const month0 = ((months % 12) + 12) % 12;
  return format(year, month0, Math.min(d, daysInMonth(year, month0)));
}

/** A rule's cost per month, so weekly and yearly rules can be added together. */
export function monthlyAmount(amount: number, interval: Interval): number {
  if (interval === 'WEEKLY') return (amount * 52) / 12;
  if (interval === 'YEARLY') return amount / 12;
  return amount;
}
