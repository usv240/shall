// The text index (spec 03 design, "Text index"). Built once per Check_Run and shared by every pack.
import { normalizeMapped, type NormalizedMap } from "../normalize-map.ts";
import { foldForSearch } from "../normalize.ts";
import type { Span } from "../types.ts";

export interface TextIndex {
  readonly text: string;
  /** normalizeMapped(text), or null in the rare case spec 02 describes. */
  readonly map: NormalizedMap | null;
  /** foldForSearch(text). */
  readonly folded: string;
  /** The Line_Span of every Line that holds a character outside White_Space. */
  readonly lines: readonly Span[];
}

/** A line break. U+000D U+000A counts as one break. */
export const LINE_BREAK = /\r\n|[\n\r\u0085\u2028\u2029]/g;
const LEADING = /^\p{White_Space}+/u;
const TRAILING = /\p{White_Space}+$/u;

function lineSpans(text: string): Span[] {
  const out: Span[] = [];
  const push = (from: number, to: number) => {
    const raw = text.slice(from, to);
    const lead = LEADING.exec(raw)?.[0].length ?? 0;
    if (lead === raw.length) return;
    const trail = TRAILING.exec(raw)?.[0].length ?? 0;
    const start = from + lead;
    const end = to - trail;
    out.push({ start, end, text: text.slice(start, end) });
  };
  let from = 0;
  for (const m of text.matchAll(LINE_BREAK)) {
    push(from, m.index);
    from = m.index + m[0].length;
  }
  push(from, text.length);
  return out;
}

export function indexText(text: string): TextIndex {
  return { text, map: normalizeMapped(text), folded: foldForSearch(text), lines: lineSpans(text) };
}