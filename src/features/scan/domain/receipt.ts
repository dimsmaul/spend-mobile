// Turns receipt text (or the AI's reading of it) into form values. Ported from the web app, with
// one difference: a date or total that cannot be read stays empty instead of being guessed.
import { readDate } from '@/features/inbox/domain/csv';
import { parseAmount } from '@/lib/amount';

export interface ScannedReceipt {
  storeName: string;
  /** YYYY-MM-DD, or null when the receipt does not show a readable date. */
  date: string | null;
  /** 0 when no total could be read. */
  total: number;
  items: { name: string; price: number }[];
  category: string;
}

/** Card and account numbers have no use here, so they never leave the phone. */
export const maskLongNumbers = (text: string) =>
  text.replace(/\d(?:[ -]?\d){11,}/g, '[number removed]');

const CATEGORY_WORDS: [string, string[]][] = [
  ['Belanja', ['indomaret', 'alfamart', 'alfamidi', 'superindo', 'hypermart', 'toserba', 'minimarket', 'supermarket', 'gramedia', 'uniqlo', 'ace hardware', 'matahari', 'toko buku', 'belanja']],
  ['Transport', ['pertamina', 'spbu', 'shell', 'pertalite', 'pertamax', 'bensin', 'parkir', 'jalan tol', 'grab', 'gojek', 'bluebird', 'taksi', 'transjakarta', 'kereta', 'commuter', 'transport']],
  ['Kesehatan', ['apotek', 'apotik', 'kimia farma', 'farmasi', 'klinik', 'rumah sakit', 'dokter', 'prodia', 'optik', 'kesehatan']],
  ['Tagihan', ['pln', 'listrik', 'pdam', 'indihome', 'pulsa', 'telkomsel', 'indosat', 'biznet', 'bpjs', 'tagihan']],
  ['Hiburan', ['cinema', 'xxi', 'bioskop', 'cgv', 'timezone', 'karaoke', 'hiburan']],
  ['Kuliner', ['kopi', 'coffee', 'cafe', 'kafe', 'resto', 'warung', 'bakso', 'nasi', 'ayam', 'burger', 'pizza', 'makan', 'kuliner']],
  ['Investasi', ['emas', 'reksadana', 'saham', 'investasi']],
];

/** Whole words only, so "emas" does not match "kemasan". */
const mentions = (text: string, word: string) => new RegExp(`\\b${word}\\b`, 'i').test(text);

const categoryFor = (text: string) =>
  CATEGORY_WORDS.find(([, words]) => words.some((word) => mentions(text, word)))?.[0] ?? 'Lainnya';

const HEADER_NOISE =
  /selamat|struk|receipt|tanggal|date|^jl|^jalan|^ruko|telp|telepon|phone|kasir|npwp|^no[ .:]|nomor|www\.|http|\.com|total|bayar|transaksi/i;
const DATE_IN_LINE =
  /\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}[ -](?:jan|feb|peb|mar|apr|may|mei|jun|jul|aug|agu|ags|sep|oct|okt|nov|nop|dec|des)[a-z]*[ -]\d{2,4}/i;
const NOT_AN_ITEM =
  /total|jumlah|ppn|pb1|pajak|\btax\b|service|biaya|ongkir|pembulatan|rounding|diskon|potongan|voucher|promo|telp|kasir|cashier|struk|invoice|order|npwp|harga\/liter|^spbu|^jl\.?|jalan|terima kasih|thank you/i;
const PAYMENT = /kembali|change|tunai|cash|debit|qris|kartu|sisa|bayar/i;

/** The amount at the end of a line, or after "Rp". */
function lineAmount(line: string): number {
  const match =
    line.match(/rp\.?\s*([0-9][0-9.,]*)/i) ?? line.match(/([0-9]+(?:[.,][0-9]+)*)\s*(?:,-)?\s*$/);
  return match ? parseAmount(match[1].replace(/[.,]$/, '')) : 0;
}

/** Fast mode: patterns only, no AI, nothing leaves the phone. */
export function parseReceipt(text: string, today: string): ScannedReceipt {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const storeName =
    lines
      .slice(0, 10)
      .find(
        (line) =>
          line.length >= 3 &&
          /[a-z]/i.test(line) &&
          !HEADER_NOISE.test(line) &&
          !DATE_IN_LINE.test(line),
      ) ?? '';

  let date: string | null = null;
  for (const line of lines) {
    const found = line.match(DATE_IN_LINE)?.[0];
    date = found ? readDate(found, today) : null;
    if (date) break;
  }

  let grand = 0;
  let plain = 0;
  let sub = 0;
  const items: ScannedReceipt['items'] = [];
  for (const line of lines) {
    const amount = lineAmount(line);
    // Total lines are checked first: "TOTAL BAYAR" is a total, not the payment.
    if (/grand total|total (akhir|bayar|belanja|tagihan)/i.test(line)) grand = amount || grand;
    else if (/sub\s?total/i.test(line)) sub = Math.max(sub, amount);
    else if (/\b(total|jumlah)\b/i.test(line) && !/total (item|qty|diskon)|jumlah (item|liter)/i.test(line)) {
      plain = Math.max(plain, amount);
    } else if (!PAYMENT.test(line) && !NOT_AN_ITEM.test(line) && !DATE_IN_LINE.test(line)) {
      const item = line.match(/^(.+?)\s+(?:rp\.?\s*)?([0-9][0-9.,]{2,})\s*(?:,-)?$/i);
      const name = item?.[1]
        .replace(/^\d+[.)-]\s*/, '')
        .replace(/(?:@\s*[0-9.,]+|\d+\s*[x*]\s*[0-9.,]+)\s*$/i, '')
        .trim();
      const price = item ? parseAmount(item[2]) : 0;
      if (name && name.length > 2 && !name.endsWith(':') && price > 0 && price < 50_000_000) {
        items.push({ name, price });
      }
    }
  }

  return {
    storeName,
    date,
    // No total line: left empty rather than adding up lines that may not be items.
    total: grand || plain || sub,
    items,
    category: categoryFor(`${storeName}\n${text}`),
  };
}

const CATEGORIES = [...CATEGORY_WORDS.map(([name]) => name), 'Lainnya'];

/** Checks the AI's answer field by field; anything odd becomes empty, never invented. */
export function readAiReceipt(
  value: unknown,
  today: string,
  categories: string[] = CATEGORIES,
): ScannedReceipt {
  const data = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const money = (raw: unknown) =>
    typeof raw === 'number'
      ? Number.isFinite(raw) && raw > 0
        ? Math.round(raw)
        : 0
      : typeof raw === 'string'
        ? parseAmount(raw)
        : 0;
  const items = (Array.isArray(data.items) ? data.items : [])
    .map((item: any) => ({ name: String(item?.name ?? '').trim(), price: money(item?.price) }))
    .filter((item) => item.name && item.price > 0);
  const date = typeof data.date === 'string' ? readDate(data.date, today) : null;

  return {
    storeName: typeof data.storeName === 'string' ? data.storeName.trim() : '',
    // A date in the future is a misreading.
    date: date && date <= today ? date : null,
    total: money(data.total),
    items,
    category: categories.includes(data.category as string) ? (data.category as string) : 'Lainnya',
  };
}
