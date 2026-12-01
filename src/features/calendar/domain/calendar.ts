// Ported from the web calendar, but following the budget cut-off periods (the web uses calendar months).
import { parseDate, toDateString } from '@/lib/date';
import type { Transaction } from '@/types';

export interface CalendarCell {
  date: string; // YYYY-MM-DD
  day: number;
  inPeriod: boolean;
}

/** Whole weeks, Sunday first, covering every day from `start` to `end` (both included). */
export function rangeGrid(start: string, end: string): CalendarCell[] {
  const cursor = parseDate(start);
  cursor.setDate(cursor.getDate() - cursor.getDay());
  const last = parseDate(end);
  last.setDate(last.getDate() + (6 - last.getDay()));

  const cells: CalendarCell[] = [];
  while (cursor <= last) {
    const date = toDateString(cursor);
    cells.push({ date, day: cursor.getDate(), inPeriod: date >= start && date <= end });
    cursor.setDate(cursor.getDate() + 1);
  }
  return cells;
}

export interface DayTotal {
  expense: number;
  income: number;
}

/** date -> what was spent and received that day. Transfers count as neither. */
export function dailyTotals(transactions: Transaction[]): Map<string, DayTotal> {
  const totals = new Map<string, DayTotal>();
  for (const tx of transactions) {
    if (tx.type === 'TRANSFER') continue;
    const day = totals.get(tx.date) ?? { expense: 0, income: 0 };
    if (tx.type === 'EXPENSE') day.expense += tx.amount;
    else day.income += tx.amount;
    totals.set(tx.date, day);
  }
  return totals;
}

/** Totals from `start` to `end`, both included. */
export function rangeSummary(transactions: Transaction[], start: string, end: string) {
  const days = [...dailyTotals(transactions)].filter(([date]) => date >= start && date <= end);
  const spending = days.reduce((sum, [, day]) => sum + day.expense, 0);
  const activeDays = days.filter(([, day]) => day.expense > 0).length;
  return {
    spending,
    income: days.reduce((sum, [, day]) => sum + day.income, 0),
    activeDays,
    averageDaily: activeDays ? Math.round(spending / activeDays) : 0,
  };
}

/** Short enough for a calendar cell: 65rb, 1.5jt, 2.5M (or 65K, 1.5M, 2.5B). */
export function compactAmount(amount: number, locale: 'en' | 'id'): string {
  const units = locale === 'id' ? ['rb', 'jt', 'M'] : ['K', 'M', 'B'];
  const value = Math.round(amount);
  const short = (n: number) => n.toFixed(1).replace(/\.0$/, '');
  if (value >= 1e9) return `${short(value / 1e9)}${units[2]}`;
  if (value >= 1e6) return `${short(value / 1e6)}${units[1]}`;
  if (value >= 1e3) return `${Math.round(value / 1e3)}${units[0]}`;
  return String(value);
}
