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
  return mapped(s, true);
}

/** normalizeMapped without the ASCII fast path: every cluster goes through Intl.Segmenter (spec 03 R32). */
export function normalizeMappedFull(s: string): NormalizedMap | null {
  return mapped(s, false);
}

function mapped(s: string, fastPath: boolean): NormalizedMap | null {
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
  const piece = (segment: string, first: number) => {
    const from = keptAt[first]!;
    const to = keptAt[first + segment.length - 1]! + 1;
    const text = segment
      .normalize("NFKC")
      .replace(SINGLE_QUOTES, "'")
      .replace(DOUBLE_QUOTES, '"')
      .replace(DASHES, "-");
    for (let j = 0; j < text.length; j++) {
      units.push(text[j]!);
      unitFrom.push(from);
      unitTo.push(to);
    }
  };
  // Fast path (spec 03 R9.10): an ASCII unit with an ASCII neighbour on each side that is not part of
  // CR LF is a grapheme cluster on its own (UAX 29), and NFKC and steps 4 and 5 leave it unchanged.
  // Only the runs between such units go through Intl.Segmenter. Each run starts and ends at a cluster
  // break, so segmenting it alone gives the same clusters.
  const isFast = (k: number): boolean => {
    if (!fastPath) return false;
    const c = kept.charCodeAt(k);
    if (c >= 0x80) return false;
    const prev = k === 0 ? -1 : kept.charCodeAt(k - 1);
    const next = k + 1 === kept.length ? -1 : kept.charCodeAt(k + 1);
    if (prev >= 0x80 || next >= 0x80) return false;
    return prev !== 0x0d && !(c === 0x0d && next === 0x0a);
  };
  let k = 0;
  while (k < kept.length) {
    if (isFast(k)) {
      units.push(kept[k]!);
      unitFrom.push(keptAt[k]!);
      unitTo.push(keptAt[k]! + 1);
      k++;
      continue;
    }
    let end = k + 1;
    while (end < kept.length && !isFast(end)) end++;
    for (const seg of GRAPHEMES.segment(kept.slice(k, end))) piece(seg.segment, k + seg.index);
    k = end;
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
