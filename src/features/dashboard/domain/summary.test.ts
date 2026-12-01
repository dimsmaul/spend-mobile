/// <reference types="bun" />
import { describe, expect, it } from 'bun:test';

import { sumSpentByBudget } from '@/features/budgets/domain/spent';
import { DEFAULT_CUTOFF, periodOf } from '@/features/cutoff/domain/cutoff';
import type { Budget, Debt, Transaction, Wallet } from '@/types';

import { summarize } from './summary';

const tx = (type: Transaction['type'], amount: number, date: string, category = 'Kuliner') =>
  ({ id: date + amount, type, amount, date, category }) as Transaction;

describe('periodOf', () => {
  it('uses calendar months by default and honours a fixed cut-off day', () => {
    expect(periodOf('2026-11-30', DEFAULT_CUTOFF)).toBe('2026-11');
    const cfg = { mode: 'FIXED_DAY' as const, day: 25, starts: {} };
    expect(periodOf('2026-11-24', cfg)).toBe('2026-11');
    expect(periodOf('2026-11-25', cfg)).toBe('2026-12');
  });
});

describe('sumSpentByBudget', () => {
  it('adds only expenses of the budget period in a covered category', () => {
    const spent = sumSpentByBudget(
      [{ id: 'b1', period: '2026-11' }],
      new Map([['b1', ['c1']]]),
      new Map([['c1', 'Kuliner']]),
      [
        { amount: 100, date: '2026-11-02', category: 'Kuliner' },
        { amount: 50, date: '2026-10-31', category: 'Kuliner' },
        { amount: 70, date: '2026-11-03', category: 'Transport' },
      ],
      DEFAULT_CUTOFF,
    );
    expect(spent.get('b1')).toBe(100);
  });
});

describe('summarize', () => {
  const result = summarize({
    wallets: [{ balance: 1000 }, { balance: 500 }] as Wallet[],
    debts: [
      { type: 'PAYABLE', status: 'UNPAID', remaining_amount: 300 },
      { type: 'PAYABLE', status: 'PAID', remaining_amount: 999 },
      { type: 'RECEIVABLE', status: 'UNPAID', remaining_amount: 999 },
    ] as Debt[],
    budgets: [
      { target_amount: 400, spent_amount: 100 },
      { target_amount: 100, spent_amount: 25 },
    ] as Budget[],
    transactions: [
      tx('INCOME', 900, '2026-11-01'),
      tx('EXPENSE', 200, '2026-11-02'),
      tx('TRANSFER', 50, '2026-11-02'),
      tx('EXPENSE', 80, '2026-10-30'),
    ],
    cutoff: DEFAULT_CUTOFF,
    period: '2026-11',
  });

  it('subtracts only unpaid payables from cash', () => {
    expect(result.totalCash).toBe(1500);
    expect(result.netWorth).toBe(1200);
  });

  it('counts cash flow for the current period only, ignoring transfers', () => {
    expect(result.monthIncome).toBe(900);
    expect(result.monthExpense).toBe(200);
  });

  it('totals budgets and handles having none', () => {
    expect(result.budgetPercentage).toBe(25);
    const empty = summarize({
      wallets: [],
      debts: [],
      budgets: [],
      transactions: [],
      cutoff: DEFAULT_CUTOFF,
      period: '2026-11',
    });
    expect(empty.budgetPercentage).toBe(0);
  });
});
