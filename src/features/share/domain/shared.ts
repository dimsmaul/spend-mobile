/** The parts of what another app shared that are used here. */
export interface SharedItem {
  value: string;
  shareType: string;
  contentType?: string | null;
  contentUri?: string | null;
}

export type Shared = { kind: 'image'; uri: string } | { kind: 'text'; text: string };

/** A picture when there is one, otherwise text. Null for anything else, such as a PDF. */
export function pickShared(items: SharedItem[]): Shared | null {
  const picture = items.find(
    (item) => (item.contentType === 'image' || item.shareType === 'image') && item.contentUri,
  );
  if (picture) return { kind: 'image', uri: picture.contentUri! };
  const text = items.find((item) => item.shareType === 'text' && item.value.trim());
  return text ? { kind: 'text', text: text.value.trim() } : null;
}
