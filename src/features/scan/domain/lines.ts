export interface TextBox {
  text: string;
  frame: { left: number; top: number; right: number; bottom: number };
}

/**
 * Text recognition returns columns as separate pieces: item names in one block, prices in
 * another. This puts pieces at the same height back on one line, left to right.
 */
export function joinRows(pieces: TextBox[]): string {
  const rows: { centre: number; height: number; pieces: TextBox[] }[] = [];
  const centreOf = ({ frame }: TextBox) => (frame.top + frame.bottom) / 2;

  for (const piece of [...pieces].sort((a, b) => centreOf(a) - centreOf(b))) {
    const centre = centreOf(piece);
    const height = piece.frame.bottom - piece.frame.top;
    const row = rows.at(-1);
    // The same line when the middles are within half a line of each other.
    if (row && Math.abs(centre - row.centre) < Math.min(height, row.height) / 2) {
      row.pieces.push(piece);
      row.centre = row.pieces.reduce((sum, p) => sum + centreOf(p), 0) / row.pieces.length;
    } else {
      rows.push({ centre, height, pieces: [piece] });
    }
  }

  return rows
    .map((row) =>
      row.pieces
        .sort((a, b) => a.frame.left - b.frame.left)
        .map((p) => p.text.trim())
        .join('  '),
    )
    .join('\n');
}
