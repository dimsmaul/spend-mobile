/// <reference types="bun" />
import { describe, expect, it } from 'bun:test';

import { joinRows } from './lines';
import { maskLongNumbers, parseReceipt, readAiReceipt } from './receipt';

const TODAY = '2026-12-01';

describe('joinRows', () => {
  const box = (text: string, left: number, top: number, height = 20) => ({
    text,
    frame: { left, right: left + 100, top, bottom: top + height },
  });

  it('puts names and prices from separate columns back on one line', () => {
    const pieces = [
      box('Kopi Susu', 10, 100),
      box('Roti Bakar', 10, 130),
      box('18.000', 300, 133),
      box('25.000', 300, 96),
    ];
    expect(joinRows(pieces)).toBe('Kopi Susu  25.000\nRoti Bakar  18.000');
  });
});

describe('parseReceipt (fast mode)', () => {
  const receipt = [
    'KOPI KENANGAN SENOPATI',
    'Jl. Senopati No. 12',
    'Tanggal: 28/11/2026 14:02',
    'Kopi Susu  25.000',
    'Roti Bakar  18.000',
    'Subtotal  43.000',
    'PPN 11%  4.730',
    'TOTAL BAYAR  47.730',
    'TUNAI  50.000',
    'KEMBALI  2.270',
  ].join('\n');

  it('reads store, date, total, items and category', () => {
    expect(parseReceipt(receipt, TODAY)).toEqual({
      storeName: 'KOPI KENANGAN SENOPATI',
      date: '2026-11-28',
      total: 47_730,
      items: [
        { name: 'Kopi Susu', price: 25_000 },
        { name: 'Roti Bakar', price: 18_000 },
      ],
      category: 'Kuliner',
    });
  });

  it('prefers the total over the subtotal, in any order', () => {
    expect(parseReceipt('Toko\nTOTAL 50.000\nSUBTOTAL 55.000', TODAY).total).toBe(50_000);
    expect(parseReceipt('Toko\nSUBTOTAL 55.000', TODAY).total).toBe(55_000);
  });

  it('leaves an unreadable date and total empty instead of guessing', () => {
    const result = parseReceipt('Warung Bu Sri\nNasi Goreng  15.000', TODAY);
    expect([result.date, result.total]).toEqual([null, 0]);
    expect(result.items).toHaveLength(1);
  });

  it('matches category words only as whole words', () => {
    expect(parseReceipt('Toko Plastik\nKemasan 5.000', TODAY).category).toBe('Lainnya');
  });
});

describe('readAiReceipt', () => {
  it('accepts a well formed answer', () => {
    expect(
      readAiReceipt(
        {
          storeName: ' Indomaret ',
          date: '2026-11-30',
          total: '32.500',
          items: [{ name: 'Air', price: 4000 }, { name: '', price: 1 }, { name: 'X', price: -2 }],
          category: 'Belanja',
        },
        TODAY,
      ),
    ).toEqual({
      storeName: 'Indomaret',
      date: '2026-11-30',
      total: 32_500,
      items: [{ name: 'Air', price: 4000 }],
      category: 'Belanja',
    });
  });

  it('empties what is missing, impossible or unknown', () => {
    for (const answer of [null, 'text', { date: '2027-05-05', total: -5, category: 'Pets' }]) {
      expect(readAiReceipt(answer, TODAY)).toEqual({
        storeName: '',
        date: null,
        total: 0,
        items: [],
        category: 'Lainnya',
      });
    }
  });
});

describe('maskLongNumbers', () => {
  it('removes card and account numbers but keeps amounts and dates', () => {
    expect(maskLongNumbers('Kartu 4111 1111 1111 1111 total 1.250.000 tgl 28/11/2026')).toBe(
      'Kartu [number removed] total 1.250.000 tgl 28/11/2026',
    );
  });
});
