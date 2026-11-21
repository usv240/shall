// Mapped normalization (design.md, "Quote location (normalize-map.ts, quote.ts)"; R10.13).
// normalizeMapped runs the six steps of normalize() and keeps, for each UTF-16 unit of the output,
// the range of the original string that produced it.

import { DASHES, DOUBLE_QUOTES, LINE_END_HYPHEN, normalize, SINGLE_QUOTES } from "./normalize.ts";

export type NormalizedMap = { readonly text: string; readonly from: Int32Array; readonly to: Int32Array };

const SOFT_HYPHEN_UNIT = 0x00ad;
/** Step 6 tests one UTF-16 unit at a time. Every White_Space code point is in the BMP. */
const WHITE_SPACE_UNIT = /\s/u;

const GRAPHEMES = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** The same six steps as normalize(), with, for each UTF-16 unit of the output, the original range that produced it. */
export function normalizeMapped(s: string): NormalizedMap | null {
  // Steps 1 and 2 as deletions on the original.
  const deleted = new Uint8Array(s.length);
  for (const m of s.matchAll(LINE_END_HYPHEN)) {
    const firstLetterEnd = m.index + m[1]!.length;
    deleted.fill(1, firstLetterEnd, m.index + m[0].length);
  }
  for (let i = 0; i < s.length; i++) {
    if (s.charCodeAt(i) === SOFT_HYPHEN_UNIT) deleted[i] = 1;
  }

  const keptAt: number[] = [];
  const keptParts: string[] = [];
  for (let i = 0; i < s.length; i++) {
    if (deleted[i] === 0) {
      keptAt.push(i);
      keptParts.push(s[i]!);
    }
  }
  const kept = keptParts.join("");

  // Step 3 by grapheme cluster, then steps 4 and 5, which swap one unit for one unit.
  // Each unit of a piece's text gets the piece's range.
  const units: string[] = [];
  const unitFrom: number[] = [];
  const unitTo: number[] = [];
  for (const seg of GRAPHEMES.segment(kept)) {
    const first = seg.index;
    const last = seg.index + seg.segment.length - 1;
    const from = keptAt[first]!;
    const to = keptAt[last]! + 1;
    const text = seg.segment
      .normalize("NFKC")
      .replace(SINGLE_QUOTES, "'")
      .replace(DOUBLE_QUOTES, '"')
      .replace(DASHES, "-");
    for (let j = 0; j < text.length; j++) {
      units.push(text[j]!);
      unitFrom.push(from);
      unitTo.push(to);
    }
  }

  // Step 6: each run of White_Space units becomes one space whose range covers the whole run.
  const outParts: string[] = [];
  const outFrom: number[] = [];
  const outTo: number[] = [];
  let i = 0;
  while (i < units.length) {
    if (WHITE_SPACE_UNIT.test(units[i]!)) {
      const runFrom = unitFrom[i]!;
      let j = i;
      while (j + 1 < units.length && WHITE_SPACE_UNIT.test(units[j + 1]!)) j++;
      outParts.push(" ");
      outFrom.push(runFrom);
      outTo.push(unitTo[j]!);
      i = j + 1;
    } else {
      outParts.push(units[i]!);
      outFrom.push(unitFrom[i]!);
      outTo.push(unitTo[i]!);
      i++;
    }
  }

  const text = outParts.join("");
  // Cluster-wise NFKC can differ from whole-string NFKC for rare compatibility characters.
  if (text !== normalize(s)) return null;
  return { text, from: Int32Array.from(outFrom), to: Int32Array.from(outTo) };
}
