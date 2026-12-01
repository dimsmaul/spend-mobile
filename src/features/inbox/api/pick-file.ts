import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

const MAX_BYTES = 2_000_000;

/** Lets the user choose a statement file and reads it. Null when the picker is closed. */
export async function pickTextFile(): Promise<{ name: string; text: string } | null> {
  const result = await DocumentPicker.getDocumentAsync({
    // Banks and phones label CSV files in many ways, so plain text and spreadsheet types count too.
    type: [
      'text/csv',
      'text/comma-separated-values',
      'text/plain',
      'application/csv',
      'application/vnd.ms-excel',
    ],
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if ((asset.size ?? 0) > MAX_BYTES) throw new Error('inbox.errors.tooLarge');
  // Web hands over a browser File; phones give a cached copy to read.
  const text = asset.file ? await asset.file.text() : await new File(asset.uri).text();
  return { name: asset.name, text };
}
