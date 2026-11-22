// Property test for P8, "Found means verified", Passage_Number part (requirements.md R10.9 with D18,
// D39, D53, D54, D59, D60 and D67; design.md, "Passage_Number (passage-number.ts)"). Task 12.1 of tasks.md.
//
// | Property | Test | Validates |
// |---|---|---|
// | P8 (Passage_Number part) | "P8 (Passage_Number part): for every generated number context, passageNumbers equals the R10.9 oracle, ranges and joined runs give every run, no run directly after a minus sign counts, and a run after U+2212 then White_Space counts (D67)" | R10.9 |
//
// **Validates: Requirements 10.9**
//
// The oracle below is written from the words of R10.9, step by step, and uses no pattern from the
// design. R10.9 names no order for the Passage_Numbers of a Span, so the test compares them sorted.
//
// This file holds no literal U+2013, U+2014 or U+2212 character (D52). They are built with escapes.

import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { passageNumbers } from "../../src/intake/passage-number.ts";
import type { Span } from "../../src/types.ts";
import { arbNumberContext, type GeneratedNumberContext } from "../arbitraries.ts";

const HYPHEN_MINUS = "-";
const EN_DASH = "\u2013";
const MINUS_SIGN = "\u2212";

const isDigit = (c: string | undefined): boolean => c !== undefined && c >= "0" && c <= "9";
/** A character of a run: a digit, a comma or a decimal point. */
const isRunChar = (c: string): boolean => isDigit(c) || c === "," || c === ".";
/** White_Space from the Glossary: the Unicode White_Space property. U+FEFF does not have it. */
const isWhiteSpace = (c: string): boolean => /^\p{White_Space}$/u.test(c);

interface OracleRun {
  readonly start: number;
  readonly end: number;
  readonly value: number;
}

/**
 * "each maximal run of digits, commas and decimal points that starts and ends with a digit in the
 * whole Document text". Each maximal stretch of those characters is cut down to its first and last
 * digit. A stretch with no digit holds no run.
 */
function runsOf(text: string): { start: number; end: number }[] {
  const out: { start: number; end: number }[] = [];
  let i = 0;
  while (i < text.length) {
    if (!isRunChar(text[i]!)) {
      i++;
      continue;
    }
    let j = i;
    while (j < text.length && isRunChar(text[j]!)) j++;
    let a = i;
    let b = j;
    while (a < b && !isDigit(text[a])) a++;
    while (b > a && !isDigit(text[b - 1])) b--;
    if (a < b) out.push({ start: a, end: b });
    i = j;
  }
  return out;
}

/** "1 or more digits, then any number of groups of a comma and 3 digits, then optionally one decimal point and 1 or more digits". */
function hasShape(s: string): boolean {
  let i = 0;
  while (isDigit(s[i])) i++;
  if (i === 0) return false;
  while (s[i] === ",") {
    if (!(isDigit(s[i + 1]) && isDigit(s[i + 2]) && isDigit(s[i + 3]))) return false;
    i += 4;
    if (isDigit(s[i])) return false; // a group of more than 3 digits
  }
  if (s[i] === ".") {
    i++;
    const from = i;
    while (isDigit(s[i])) i++;
    if (i === from) return false;
  }
  return i === s.length;
}

/** "the character directly before the run in the Document text is not a minus sign", with each case of R10.9. */
function isMinusBefore(text: string, span: Span, runStart: number): boolean {
  if (runStart === 0) return false; // no character before the run
  const at = runStart - 1;
  const c = text[at]!;
  // "A U+2212 MINUS SIGN directly before a run is always a minus sign" (D60).
  if (c === MINUS_SIGN) return true;
  if (c !== HYPHEN_MINUS && c !== EN_DASH) return false;
  // "when it lies outside the Span, even directly before the Span's start" (D59).
  if (at < span.start || at >= span.end) return true;
  const before = text.slice(span.start, at);
  // "when no character of the Span comes before it".
  if (before.length === 0) return true;
  let k = before.length;
  while (k > 0 && isWhiteSpace(before[k - 1]!)) k--;
  // "when every character of the Span before it is White_Space" (D53).
  if (k === 0) return true;
  // "when the nearest character before it in the Span, skipping every White_Space character, is not a digit" (D54).
  return !isDigit(before[k - 1]);
}

/** The Passage_Numbers of a Span under R10.9, with their places. */
function oracle(text: string, span: Span): OracleRun[] {
  const out: OracleRun[] = [];
  for (const r of runsOf(text)) {
    if (r.start < span.start || r.end > span.end) continue; // "the run lies wholly inside the Span"
    const s = text.slice(r.start, r.end);
    if (!hasShape(s)) continue;
    if (isMinusBefore(text, span, r.start)) continue;
    // "read as a decimal number with its commas removed".
    out.push({ ...r, value: Number(s.split(",").join("")) });
  }
  return out;
}

const sorted = (ns: readonly number[]): number[] => [...ns].sort((a, b) => a - b);

const MINUS_KINDS = new Set<GeneratedNumberContext["kind"]>([
  "minus_at_start",
  "minus_outside",
  "minus_after_other",
  "minus_after_feff",
  "minus_after_white_space",
  "minus_sign_between",
]);

describe("P8: found means verified", () => {
  it("P8 (Passage_Number part): for every generated number context, passageNumbers equals the R10.9 oracle, ranges and joined runs give every run, no run directly after a minus sign counts, and a run after U+2212 then White_Space counts (D67)", () => {
    fc.assert(
      fc.property(arbNumberContext as fc.Arbitrary<GeneratedNumberContext>, (g) => {
        const span: Span = { start: g.span.start, end: g.span.end, text: g.text.slice(g.span.start, g.span.end) };
        const want = oracle(g.text, span);

        // The forms the generator writes give what R10.9 says, checked on the oracle's runs.
        const inSpan = runsOf(g.text).filter((r) => r.start >= span.start && r.end <= span.end);
        if (g.kind === "range") {
          // "a-b", "a - b" and "a -b" give both numbers.
          expect(inSpan.length).toBe(2);
          expect(want.length).toBe(2);
        } else if (g.kind === "joined") {
          // Digit runs joined by U+002D give every run.
          expect(want.length).toBe(span.text.split(HYPHEN_MINUS).length);
        } else if (g.kind === "minus_sign_then_white_space") {
          // "a[U+2212]<White_Space run>b": the character directly before b is White_Space, so under
          // R10.9 both runs are Passage_Numbers (D67).
          expect(inSpan.length).toBe(2);
          expect(isWhiteSpace(g.text[inSpan[1]!.start - 1]!)).toBe(true);
          expect(want.map((w) => w.start)).toEqual(inSpan.map((r) => r.start));
        } else if (MINUS_KINDS.has(g.kind)) {
          // The run directly after the sign is no Passage_Number.
          const afterSign = inSpan.filter((r) => r.start > 0 && g.text[r.start - 1] === g.dash);
          expect(afterSign.length).toBeGreaterThan(0);
          for (const r of afterSign) expect(want.some((w) => w.start === r.start)).toBe(false);
        }

        expect(sorted(passageNumbers(g.text, span))).toEqual(sorted(want.map((w) => w.value)));
      }),
    );
  });
});
