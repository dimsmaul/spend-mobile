/// <reference types="bun" />
import { describe, expect, it } from 'bun:test';

import { goalDeltas, transferReversal, walletImpact } from './impact';

describe('walletImpact', () => {
  it('adds income, takes expense, leaves transfers to the wallet feature', () => {
    expect(walletImpact('INCOME', 100)).toBe(100);
    expect(walletImpact('EXPENSE', 100)).toBe(-100);
    expect(walletImpact('TRANSFER', 100)).toBe(0);
  });
});

describe('goalDeltas', () => {
  const side = (goalId: string | null, type: 'INCOME' | 'EXPENSE', amount: number) => ({
    goalId,
    type,
    amount,
  });

  it('raises the goal by an expense saved into it', () => {
    const deltas = goalDeltas(side(null, 'EXPENSE', 100), side('g1', 'EXPENSE', 100));
    expect([...deltas]).toEqual([['g1', 100]]);
  });

  it('applies only the difference when the goal stays', () => {
    const deltas = goalDeltas(side('g1', 'EXPENSE', 100), side('g1', 'EXPENSE', 150));
    expect([...deltas]).toEqual([['g1', 50]]);
  });

  it('takes the money back out when the link is dropped or it becomes income', () => {
    const unlinked = goalDeltas(side('g1', 'EXPENSE', 100), side(null, 'EXPENSE', 100));
    expect([...unlinked]).toEqual([['g1', -100]]);
    const income = goalDeltas(side('g1', 'EXPENSE', 100), side('g1', 'INCOME', 100));
    expect([...income]).toEqual([['g1', -100]]);
  });

  it('never lets income move a goal', () => {
    expect(goalDeltas(side(null, 'INCOME', 1), side('g1', 'INCOME', 9)).size).toBe(0);
    expect(goalDeltas(side('g1', 'EXPENSE', 5), side('g1', 'EXPENSE', 5)).size).toBe(0);
  });
});

describe('transferReversal', () => {
  it('returns amount and fee to the source and takes the amount from the destination', () => {
    expect(
      transferReversal({ walletId: 'a', toWalletId: 'b', amount: 100, adminFee: 5 }),
    ).toEqual([
      { walletId: 'a', delta: 105 },
      { walletId: 'b', delta: -100 },
    ]);
  });

  it('skips a wallet that no longer exists', () => {
    expect(
      transferReversal({ walletId: null, toWalletId: 'b', amount: 100, adminFee: 5 }),
    ).toEqual([{ walletId: 'b', delta: -100 }]);
  });
});
