import { callFunction } from '@/lib/edge-function';

import { maskLongNumbers, readAiReceipt, type ScannedReceipt } from '../domain/receipt';

/** The server refuses more than this. */
const MAX_TEXT = 20_000;

/** Smart mode: only the recognised text goes to the server, never the photo. */
export async function analyzeReceipt(
  text: string,
  today: string,
  categories: string[],
): Promise<ScannedReceipt> {
  const data = await callFunction('receipt', 'scan', {
    text: maskLongNumbers(text).slice(0, MAX_TEXT),
    categories,
  });
  if (!data?.receipt) throw new Error('scan.errors.failed');
  return readAiReceipt(data.receipt, today, categories);
}
