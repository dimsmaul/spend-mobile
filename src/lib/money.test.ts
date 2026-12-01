/// <reference types="bun" />
import { describe, expect, it } from 'bun:test';

import { DEFAULT_CUTOFF, periodEnd } from '@/features/cutoff/domain/cutoff';

import { groupDigits, parseAmount, readAmountInput } from './amount';
import { calculate } from './calculator';
import { isDateString } from './date';

describe('parseAmount', () => {
  it('reads plain and separated rupiah amounts', () => {
    expect(parseAmount('500000')).toBe(500000);
    expect(parseAmount('1.500.000')).toBe(1500000);
    expect(parseAmount('15,000')).toBe(15000);
    expect(parseAmount('Rp 15.000,00')).toBe(15000);
  });

  it('gives 0 when there is no amount', () => {
    expect(parseAmount('')).toBe(0);
    expect(parseAmount('abc')).toBe(0);
  });
});

describe('amount field', () => {
  /** Types one key at a time, the way the field sees it. */
  const type = (keys: string) =>
    [...keys].reduce((raw, key) => {
      const shown = groupDigits(raw, '.');
      return readAmountInput(shown + key, shown);
    }, '');

  it('groups thousands while typing', () => {
    expect(type('1500000')).toBe('1500000');
    expect(groupDigits('1500000', '.')).toBe('1.500.000');
    expect(groupDigits('-25000', ',')).toBe('-25,000');
  });

  it('keeps deleting digit by digit', () => {
    expect(readAmountInput('1.50', '1.500')).toBe('150');
    expect(readAmountInput('15.00', '15.000')).toBe('1500');
    expect(readAmountInput('', '5')).toBe('');
  });

  it('drops cents from pasted amounts, leading zeros and letters', () => {
    expect(readAmountInput('15.000,00', '')).toBe('15000');
    expect(readAmountInput('Rp 2,500.00', '')).toBe('2500');
    expect(readAmountInput('007', '00')).toBe('7');
    expect(readAmountInput('-5.000', '')).toBe('-5000');
  });
});

describe('calculate', () => {
  it('follows operator precedence and rounds', () => {
    expect(calculate('2+3*4')).toBe(14);
    expect(calculate('100000-25000-5000')).toBe(70000);
    expect(calculate('100/3')).toBe(33);
    expect(calculate('0-5')).toBe(-5);
    expect(calculate('1.5*4')).toBe(6);
  });

  it('gives 0 for unfinished or impossible sums', () => {
    expect(calculate('5+')).toBe(0);
    expect(calculate('5/0')).toBe(0);
    expect(calculate('1..2')).toBe(0);
    expect(calculate('')).toBe(0);
  });
});

describe('dates and periods', () => {
  it('rejects dates that do not exist', () => {
    expect(isDateString('2026-02-28')).toBe(true);
    expect(isDateString('2026-02-30')).toBe(false);
  });

  it('ends a period the day before the next one starts', () => {
    expect(periodEnd('2026-02', DEFAULT_CUTOFF)).toBe('2026-02-28');
    expect(periodEnd('2026-12', { mode: 'FIXED_DAY', day: 25, starts: {} })).toBe('2026-12-24');
  });
});
