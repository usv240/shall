// Passage_Number (design.md, "Passage_Number (passage-number.ts)"; R10.9, D18, D39, D53, D54, D59, D60).
// Reads the Passage_Numbers of a Span. It scans the whole Document text, not only the Span, so a run
// cut by a Span edge is seen whole.
//
// This file holds no literal U+2013, U+2014 or U+2212 character (D52). Each dash and minus character
// is written as an escape.

import type { Span } from "../types.ts";

/** Maximal runs that start and end with a digit. */
const RUN = /[0-9](?:[0-9.,]*[0-9])?/g;
/** Digits, comma groups of 3, optional decimals. */
const SHAPE = /^[0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?$/;
/** MINUS SIGN. It is always a minus sign (D60). */
const MINUS_SIGN = "\u2212";
/** HYPHEN-MINUS and EN DASH. Each is a minus sign or a range dash. */
const DASHES: ReadonlySet<string> = new Set(["\u002D", "\u2013"]);
/** One White_Space character (D54). U+FEFF does not match. */
const WHITE_SPACE_CHAR_RE = /^\p{White_Space}$/u;

function isDigit(c: string): boolean {
  return c >= "0" && c <= "9";
}

/** R10.9: is the character directly before the run at `start` a minus sign? */
function minusBefore(text: string, span: Span, start: number): boolean {
  if (start === 0) return false; // Nothing comes before the run.
  const c = text[start - 1]!;
  if (c === MINUS_SIGN) return true; // U+2212 is always a minus sign (D60).
  if (!DASHES.has(c)) return false; // Any other character is no minus sign.
  const dash = start - 1;
  if (dash < span.start) return true; // The dash lies outside the Span (D59).
  let i = dash - 1;
  // Skip every White_Space character of the Span (D54).
  while (i >= span.start && WHITE_SPACE_CHAR_RE.test(text[i]!)) i--;
  if (i < span.start) return true; // Nothing of the Span before the dash, or only White_Space (D53).
  return !isDigit(text[i]!); // A digit before it makes it a range dash.
}

export function passageNumbers(text: string, span: Span): number[] {
  const out: number[] = [];
  for (const m of text.matchAll(RUN)) {
    const start = m.index;
    const end = start + m[0].length;
    if (start < span.start || end > span.end) continue; // The run is not wholly inside the Span.
    if (!SHAPE.test(m[0])) continue; // For example "1,2345" or "555.123.4567".
    if (minusBefore(text, span, start)) continue; // The run comes directly after a minus sign.
    out.push(Number(m[0].replaceAll(",", "")));
  }
  return out;
}
