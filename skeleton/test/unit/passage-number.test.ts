// Example tests for Passage_Number (requirements.md R10.9 with D18, D39, D53, D54, D59 and D60;
// design.md, "Passage_Number (passage-number.ts)"). Task 12.1 of tasks.md.
//
// | Requirement | Tests |
// |---|---|
// | R10.9 | every "R10.9: ..." test in this file |
// | R10.9 with D53 | "R10.9 (D53): ..." |
// | R10.9 with D54 | every "R10.9 (D54): ..." test |
// | R10.9 with D59 | "R10.9 (D59): ..." |
// | R10.9 with D60 | "R10.9 (D60): ..." |
//
// Each test uses the whole passage as the Span, unless its title says "inside". R10.9 names no order
// for the Passage_Numbers of a Span, so each test compares them sorted.
//
// This file holds no literal U+2013, U+2014 or U+2212 character (D52). Those characters, U+00A0,
// U+FEFF and the tab are built with escapes.

import { describe, expect, it } from "vitest";
import { passageNumbers } from "../../src/intake/passage-number.ts";
import type { Span } from "../../src/types.ts";

const EN_DASH = "\u2013";
const MINUS_SIGN = "\u2212";
const NBSP = "\u00A0";
const BOM = "\uFEFF";
const TAB = "\t";

const sorted = (ns: readonly number[]): number[] => [...ns].sort((a, b) => a - b);

/** The Passage_Numbers of a Span that covers the whole text, sorted. */
function whole(text: string): number[] {
  const span: Span = { start: 0, end: text.length, text };
  return sorted(passageNumbers(text, span));
}

/** The Passage_Numbers of the Span at the one place of `quote` inside `text`, sorted. */
function inside(text: string, quote: string): number[] {
  const start = text.indexOf(quote);
  expect(start, "the quote must occur in the text").toBeGreaterThanOrEqual(0);
  expect(text.indexOf(quote, start + 1), "the quote must occur once").toBe(-1);
  const span: Span = { start, end: start + quote.length, text: quote };
  return sorted(passageNumbers(text, span));
}

describe("Passage_Number amounts (R10.9)", () => {
  it('R10.9: "$1,200.00" holds 1200', () => {
    expect(whole("$1,200.00")).toEqual([1200]);
  });

  it('R10.9: "12.50" holds 12.5', () => {
    expect(whole("12.50")).toEqual([12.5]);
  });

  it('R10.9: "$85k" holds 85', () => {
    expect(whole("$85k")).toEqual([85]);
  });

  it('R10.9: a Span "$85" inside "$850" holds nothing, because the run crosses the Span\'s end', () => {
    expect(inside("$850", "$85")).toEqual([]);
  });

  it('R10.9: "1,2345" and "555.123.4567" hold nothing', () => {
    expect(whole("1,2345")).toEqual([]);
    expect(whole("555.123.4567")).toEqual([]);
  });
});

describe("Passage_Number minus signs (R10.9)", () => {
  it(`R10.9: "-5", "pay: -5", "[U+2013]5" and "[U+2212]5" hold nothing`, () => {
    expect(whole("-5")).toEqual([]);
    expect(whole("pay: -5")).toEqual([]);
    expect(whole(`${EN_DASH}5`)).toEqual([]);
    expect(whole(`${MINUS_SIGN}5`)).toEqual([]);
  });

  it('R10.9: "x -5" holds nothing, because the nearest character before the dash in the Span, skipping the space, is not a digit', () => {
    expect(whole("x -5")).toEqual([]);
  });

  it('R10.9 (D53): a Span "  -5" and a Span "[U+00A0]-5" hold nothing, because only White_Space of the Span comes before the dash', () => {
    expect(whole("  -5")).toEqual([]);
    expect(whole(`${NBSP}-5`)).toEqual([]);
  });
});

describe("Passage_Number ranges (R10.9)", () => {
  it('R10.9: "$50,000-60,000", "$50,000 - 60,000", "$50,000 [U+2013]60,000" and "$50,000[U+2013]60,000" each hold 50000 and 60000', () => {
    expect(whole("$50,000-60,000")).toEqual([50000, 60000]);
    expect(whole("$50,000 - 60,000")).toEqual([50000, 60000]);
    expect(whole(`$50,000 ${EN_DASH}60,000`)).toEqual([50000, 60000]);
    expect(whole(`$50,000${EN_DASH}60,000`)).toEqual([50000, 60000]);
  });

  it('R10.9: "$50,000 -60,000" holds 50000 and 60000', () => {
    expect(whole("$50,000 -60,000")).toEqual([50000, 60000]);
  });

  it('R10.9 (D54): "$50,000[U+00A0]-[U+00A0]60,000" holds 50000 and 60000, because the look-back skips the no-break space', () => {
    expect(whole(`$50,000${NBSP}-${NBSP}60,000`)).toEqual([50000, 60000]);
  });

  it('R10.9 (D54): "50,000[tab]-60,000" holds 50000 and 60000, because the look-back skips the tab', () => {
    expect(whole(`50,000${TAB}-60,000`)).toEqual([50000, 60000]);
  });

  it('R10.9 (D54): "555-1234" holds 555 and 1234', () => {
    expect(whole("555-1234")).toEqual([555, 1234]);
  });

  it('R10.9 (D54): "2026-11-19" holds 2026, 11 and 19', () => {
    expect(whole("2026-11-19")).toEqual([11, 19, 2026]);
  });

  it('R10.9 (D60): "50,000[U+2212]60,000" holds 50000 only, and "5[U+2212]6" holds 5 only, because U+2212 is always a minus sign', () => {
    expect(whole(`50,000${MINUS_SIGN}60,000`)).toEqual([50000]);
    expect(whole(`5${MINUS_SIGN}6`)).toEqual([5]);
  });

  it('R10.9: "5[U+FEFF]-6" holds 5 only, because U+FEFF is not White_Space and stops the look-back', () => {
    expect(whole(`5${BOM}-6`)).toEqual([5]);
  });

  it('R10.9 (D59): a Quote "60,000" inside "50,000-60,000" holds nothing, because the dash lies outside the Span', () => {
    expect(inside("50,000-60,000", "60,000")).toEqual([]);
  });
});
