import { features } from '@/lib/features';

import { joinRows } from '../domain/lines';

/** Reads the text of a photo on the phone itself. */
export async function readText(uri: string): Promise<string> {
  if (!features.receiptScan) throw new Error('scan.errors.unsupported');
  // Loaded only now: importing it where the native module is missing (Expo Go) would crash.
  const { recognizeText } =
    require('@infinitered/react-native-mlkit-text-recognition') as typeof import('@infinitered/react-native-mlkit-text-recognition');
  const result = await recognizeText(uri);
  const text = joinRows(result.blocks.flatMap((block) => block.lines)).trim();
  if (!text) throw new Error('scan.errors.noText');
  return text;
}
