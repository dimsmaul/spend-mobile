/// <reference types="bun" />
import { describe, expect, it } from 'bun:test';

import {
  DEFAULT_CUTOFF,
  periodEnd,
  periodOf,
  periodStart,
  type CutoffConfig,
} from '@/features/cutoff/domain/cutoff';
import type { Transaction } from '@/types';

import { compactAmount, rangeGrid, rangeSummary } from './calendar';

const range = (period: string, cutoff: CutoffConfig) =>
  [periodStart(period, cutoff), periodEnd(period, cutoff)] as const;

describe('rangeGrid', () => {
  it('shows a plain calendar month in whole weeks from Sunday', () => {
    const cells = rangeGrid(...range('2026-12', DEFAULT_CUTOFF));
    expect(cells).toHaveLength(35);
    expect(cells[0].date).toBe('2026-11-29');
    expect(cells.filter((c) => c.inPeriod)).toHaveLength(31);
  });

  it('follows a cut-off day that starts the month early', () => {
    const cutoff: CutoffConfig = { mode: 'FIXED_DAY', day: 25, starts: {} };
    const cells = rangeGrid(...range('2026-12', cutoff));
    const inside = cells.filter((c) => c.inPeriod);
    expect([inside[0].date, inside.at(-1)?.date]).toEqual(['2026-11-25', '2026-12-24']);
    expect(cells.length % 7).toBe(0);
    expect(new Set(cells.map((c) => c.date)).size).toBe(cells.length);
    // every highlighted day belongs to that period, and no other day does
    expect(cells.every((c) => (periodOf(c.date, cutoff) === '2026-12') === c.inPeriod)).toBe(true);
  });
});

describe('rangeSummary', () => {
  const tx = (type: Transaction['type'], amount: number, date: string) =>
    ({ type, amount, date }) as Transaction;

  it('counts from the cut-off start, ignores transfers and averages over days with spending', () => {
    const summary = rangeSummary(
      [
        tx('INCOME', 900, '2026-11-25'), // salary on the cut-off day counts for the new period
        tx('EXPENSE', 100, '2026-11-25'),
        tx('EXPENSE', 50, '2026-11-25'),
        tx('EXPENSE', 51, '2026-12-24'),
        tx('TRANSFER', 999, '2026-12-03'),
        tx('EXPENSE', 777, '2026-11-24'),
        tx('INCOME', 888, '2026-12-25'),
      ],
      '2026-11-25',
      '2026-12-24',
    );
    expect(summary).toEqual({ spending: 201, income: 900, activeDays: 2, averageDaily: 101 });
  });
});

describe('compactAmount', () => {
  it('shortens in the chosen language', () => {
    expect(compactAmount(65_000, 'id')).toBe('65rb');
    expect(compactAmount(1_500_000, 'id')).toBe('1.5jt');
    expect(compactAmount(2_000_000, 'en')).toBe('2M');
    expect(compactAmount(999, 'en')).toBe('999');
  });
});
