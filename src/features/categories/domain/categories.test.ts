/// <reference types="bun" />
import { describe, expect, it } from 'bun:test';

import { checkName, startingCategory } from './categories';

const list = [
  { id: '1', name: 'Kuliner' },
  { id: '2', name: 'Lainnya' },
];

describe('categories', () => {
  it('refuses empty, long and duplicate names, ignoring case', () => {
    expect(() => checkName('  ', list)).toThrow('categories.errors.required');
    expect(() => checkName('a'.repeat(51), list)).toThrow('categories.errors.tooLong');
    expect(() => checkName(' kuliner ', list)).toThrow('categories.errors.exists');
  });

  it('lets a category change the case of its own name', () => {
    expect(checkName(' KULINER ', list, '1')).toBe('KULINER');
  });

  it('starts a new record on a category that exists', () => {
    expect(startingCategory('Kuliner', ['Kuliner'])).toBe('Kuliner');
    expect(startingCategory('Kuliner', ['Makan'])).toBe('Lainnya');
    expect(startingCategory('Kuliner', [])).toBe('Kuliner');
  });
});
