/// <reference types="bun" />
import { describe, expect, it } from 'bun:test';

import type { CutoffConfig } from '@/features/cutoff/domain/cutoff';
import type { Transaction, Wallet } from '@/types';

import { releasedPeriod, scoreFacts, unratedPeriods } from './score';

/** Payday on the 25th: budget month 2026-11 runs from 25 October to 24 November. */
const cutoff: CutoffConfig = { mode: 'FIXED_DAY', day: 25, starts: {} };
const tx = (date: string, type: string, amount: number) =>
  ({ date, type, amount, category: 'Makan' }) as Transaction;

describe('monthly score', () => {
  it('comes out the day before payday', () => {
    expect(releasedPeriod('2026-11', cutoff, '2026-11-23')).toBe('2026-10');
    expect(releasedPeriod('2026-11', cutoff, '2026-11-24')).toBe('2026-11');
  });

  it('fills in September to November, skipping rated months', () => {
    const list = ['2026-08-30', '2026-09-30', '2026-11-01'].map((date) => tx(date, 'EXPENSE', 1));
    expect(unratedPeriods('2026-11', cutoff, list, [])).toEqual(['2026-09', '2026-10', '2026-11']);
    expect(unratedPeriods('2026-11', cutoff, list, ['2026-10'])).toEqual(['2026-09', '2026-11']);
  });

  it('takes the new salary back out of the balance', () => {
    const facts = scoreFacts('2026-11', cutoff, {
      transactions: [
        tx('2026-10-25', 'INCOME', 1000),
        tx('2026-11-01', 'EXPENSE', 400),
        tx('2026-11-25', 'INCOME', 1000),
      ],
      wallets: [{ balance: 1800 } as Wallet],
      budgets: [],
      debts: [],
    })!;
    expect(facts.balanceAtMonthEnd).toBe(800);
    expect(facts.savingsRatePercent).toBe(60);
    expect(facts.emergencyFundMonths).toBe(2);
  });
});
