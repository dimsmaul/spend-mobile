/// <reference types="bun" />
import { describe, expect, it } from 'bun:test';

import { buildReport } from '@/features/reports/domain/report';
import type { Transaction } from '@/types';

import { monthlyAmount, occurrenceAt } from './schedule';

describe('occurrenceAt', () => {
  it('keeps the day of month without drifting after a short month', () => {
    expect(occurrenceAt('2026-01-31', 'MONTHLY', 1)).toBe('2026-02-28');
    expect(occurrenceAt('2026-01-31', 'MONTHLY', 2)).toBe('2026-03-31');
    expect(occurrenceAt('2026-12-15', 'MONTHLY', 1)).toBe('2027-01-15');
  });

  it('adds weeks and years', () => {
    expect(occurrenceAt('2026-12-29', 'WEEKLY', 1)).toBe('2027-01-05');
    expect(occurrenceAt('2028-02-29', 'YEARLY', 1)).toBe('2029-02-28');
  });
});

describe('monthlyAmount', () => {
  it('converts weekly and yearly rules to a month', () => {
    expect(monthlyAmount(120_000, 'MONTHLY')).toBe(120_000);
    expect(monthlyAmount(120_000, 'YEARLY')).toBe(10_000);
    expect(monthlyAmount(12_000, 'WEEKLY')).toBe(52_000);
  });
});

describe('buildReport', () => {
  const tx = (type: Transaction['type'], amount: number, date: string, category = 'Kuliner') =>
    ({ type, amount, date, category }) as Transaction;

  it('reports only the period, sorts categories and ignores transfers', () => {
    const report = buildReport(
      [
        tx('INCOME', 1000, '2026-11-25'),
        tx('EXPENSE', 100, '2026-12-01'),
        tx('EXPENSE', 300, '2026-12-24', 'Tagihan'),
        tx('TRANSFER', 999, '2026-12-02'),
        tx('EXPENSE', 777, '2026-11-24'),
      ],
      '2026-11-25',
      '2026-12-24',
    );
    expect([report.income, report.expense, report.netSavings, report.savingsRate]).toEqual([
      1000, 400, 600, 60,
    ]);
    expect(report.categories).toEqual([
      { name: 'Tagihan', amount: 300, percentage: 75 },
      { name: 'Kuliner', amount: 100, percentage: 25 },
    ]);
  });

  it('gives zeros, never made-up figures, for an empty period', () => {
    const empty = buildReport([], '2026-12-01', '2026-12-31');
    expect([empty.income, empty.expense, empty.netSavings, empty.savingsRate]).toEqual([0, 0, 0, 0]);
    expect(empty.categories).toEqual([]);
  });
});
