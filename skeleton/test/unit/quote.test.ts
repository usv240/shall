// Example tests for Quote location (requirements.md R10.7 and R10.13; design.md revision 10,
// "Quote location (normalize-map.ts, quote.ts)"). Task 11.1 of tasks.md.
//
// | Requirement | Tests |
// |---|---|
// | R10.13 | every "R10.13: ..." test in this file |
// | R10.7 (a Quote empty after the Verbatim normalization) | "R10.7: a quote of only White_Space and soft hyphens gives empty_quote" |
//
// This file holds no literal U+2013, U+2014 or U+2212 character (D52). Those characters, and U+FB01,
// U+00AD, curly quotes and spaces other than U+0020, are built with escapes.

import { describe, expect, it } from "vitest";
import { normalizeMapped } from "../../src/normalize-map.ts";
import { findQuotePlaces, type QuotePlaces } from "../../src/intake/quote.ts";
import { verbatimEqual } from "../../src/normalize.ts";
import type { Document, Span } from "../../src/types.ts";

const EN_DASH = "\u2013";
const EM_DASH = "\u2014";
const MINUS_SIGN = "\u2212";
const NBSP = "\u00A0";
const SOFT_HYPHEN = "\u00AD";
const LIGATURE_FI = "\uFB01";
const LEFT_DOUBLE = "\u201C";
const RIGHT_DOUBLE = "\u201D";
const RIGHT_SINGLE = "\u2019";
const LINE_SEPARATOR = "\u2028";
const IDEOGRAPHIC_SPACE = "\u3000";

const docOf = (text: string): Document => ({ origin: "pasted_text", text });

/** Runs findQuotePlaces with the map of the Document text. The map must exist for these examples. */
function places(text: string, quote: string): QuotePlaces {
  const map = normalizeMapped(text);
  expect(map, "normalizeMapped gave null").not.toBeNull();
  return findQuotePlaces(docOf(text), quote, map!);
}

/** The Spans of an ok result. Fails the test on an ok: false result. */
function spansOf(text: string, quote: string): readonly Span[] {
  const r = places(text, quote);
  expect(r.ok, JSON.stringify(r)).toBe(true);
  if (!r.ok) return [];
  for (const s of r.spans) {
    expect(s.text).toBe(text.slice(s.start, s.end));
    expect(verbatimEqual(s.text, quote), `${JSON.stringify(s.text)} vs ${JSON.stringify(quote)}`).toBe(true);
  }
  return r.spans;
}

describe("Quote_Places (R10.13)", () => {
  it('R10.13: "aa" in "aaa" gives 2 overlapping Quote_Places', () => {
    expect(spansOf("aaa", "aa")).toEqual([
      { start: 0, end: 2, text: "aa" },
      { start: 1, end: 3, text: "aa" },
    ]);
  });

  it("R10.13: a quote with no Quote_Place gives ok with no Span", () => {
    expect(places("Casket $1,200", "Vault")).toEqual({ ok: true, spans: [] });
  });

  it("R10.13: a quote placed twice apart gives 2 Spans in text order", () => {
    const text = "Urn $95. Vault $950. Urn $95.";
    expect(spansOf(text, "Urn $95")).toEqual([
      { start: 0, end: 7, text: "Urn $95" },
      { start: 21, end: 28, text: "Urn $95" },
    ]);
  });

  it("R10.13: a hyphen at a line end maps back to the Span that holds the hyphen and the break", () => {
    const text = "Basic ser-\nvices fee";
    expect(spansOf(text, "services")).toEqual([{ start: 6, end: 16, text: "ser-\nvices" }]);
    const text2 = `Basic ser\u2010 \r\n  vices fee`;
    const s2 = spansOf(text2, "Basic services fee");
    expect(s2).toEqual([{ start: 0, end: text2.length, text: text2 }]);
  });

  it("R10.13: a soft hyphen inside a word maps back to the Span that holds it", () => {
    const text = `Embal${SOFT_HYPHEN}ming $500`;
    expect(spansOf(text, "Embalming")).toEqual([{ start: 0, end: 10, text: `Embal${SOFT_HYPHEN}ming` }]);
    expect(spansOf("Embalming $500", `Embal${SOFT_HYPHEN}ming`)).toEqual([{ start: 0, end: 9, text: "Embalming" }]);
  });

  it("R10.13: curly quotes and dashes match their plain forms, and the Span keeps the original characters", () => {
    const text = `The ${LEFT_DOUBLE}Basic${RIGHT_DOUBLE} fee ${EN_DASH} $1,200`;
    const start = text.indexOf(LEFT_DOUBLE);
    expect(spansOf(text, '"Basic" fee - $1,200')).toEqual([{ start, end: text.length, text: text.slice(start) }]);

    const text2 = `Director${RIGHT_SINGLE}s fee`;
    expect(spansOf(text2, "Director's fee")).toEqual([{ start: 0, end: text2.length, text: text2 }]);

    const text3 = `a${EM_DASH}b and c${MINUS_SIGN}d`;
    expect(spansOf(text3, "a-b")).toEqual([{ start: 0, end: 3, text: `a${EM_DASH}b` }]);
    expect(spansOf(text3, `c${EN_DASH}d`)).toEqual([{ start: 8, end: 11, text: `c${MINUS_SIGN}d` }]);
  });

  it("R10.13: a run of White_Space matches one space, and the Span covers the whole run", () => {
    const text = `Casket${NBSP}${NBSP}\n\tprice   $950`;
    expect(spansOf(text, "Casket price $950")).toEqual([{ start: 0, end: text.length, text }]);
    expect(spansOf("Casket price", `Casket ${IDEOGRAPHIC_SPACE}${LINE_SEPARATOR}price`)).toEqual([{ start: 0, end: 12, text: "Casket price" }]);
  });

  it("R10.13: White_Space at the ends of the quote is not part of the Span", () => {
    const text = `Casket${NBSP}${NBSP}\n\tprice`;
    expect(spansOf(text, "  Casket\n")).toEqual([{ start: 0, end: 6, text: "Casket" }]);
  });

  it("R10.13: a combining mark composes under NFKC, and the Span holds the base and the mark", () => {
    const text = "Cafe\u0301 menu";
    expect(spansOf(text, "Caf\u00E9")).toEqual([{ start: 0, end: 5, text: "Cafe\u0301" }]);
  });

  it("R10.13: a quote that covers a whole ligature maps back to the ligature", () => {
    const text = `${LIGATURE_FI}ne print`;
    expect(spansOf(text, "fine")).toEqual([{ start: 0, end: 3, text: `${LIGATURE_FI}ne` }]);
  });

  it('R10.13: a quote of "f" inside the ligature U+FB01 gives split_expansion', () => {
    expect(places(`${LIGATURE_FI}ne print`, "f")).toEqual({ ok: false, cause: "split_expansion" });
  });

  it('R10.13: a quote of "ine" that starts inside the ligature U+FB01 gives split_expansion', () => {
    expect(places(`${LIGATURE_FI}ne print`, "ine")).toEqual({ ok: false, cause: "split_expansion" });
  });

  it("R10.13: every Span's text is Verbatim equal to the quote", () => {
    const cases: readonly (readonly [string, string])[] = [
      ["aaa", "aa"],
      ["Basic ser-\nvices fee", "services"],
      [`Embal${SOFT_HYPHEN}ming $500`, "Embalming"],
      [`The ${LEFT_DOUBLE}Basic${RIGHT_DOUBLE} fee ${EN_DASH} $1,200`, '"Basic" fee - $1,200'],
      [`Casket${NBSP}${NBSP}\n\tprice   $950`, "Casket price $950"],
      ["Cafe\u0301 menu, Cafe\u0301 bar", "Caf\u00E9"],
      [`${LIGATURE_FI}ne print, ${LIGATURE_FI}ne`, "fine"],
    ];
    for (const [text, quote] of cases) {
      const spans = spansOf(text, quote);
      expect(spans.length, `${JSON.stringify(quote)} in ${JSON.stringify(text)}`).toBeGreaterThan(0);
      for (const s of spans) expect(verbatimEqual(s.text, quote)).toBe(true);
    }
  });
});

describe("empty quotes (R10.7)", () => {
  it("R10.7: a quote of only White_Space and soft hyphens gives empty_quote", () => {
    for (const quote of ["", "  ", `\t${NBSP}\n`, `${SOFT_HYPHEN}`, ` ${SOFT_HYPHEN}${IDEOGRAPHIC_SPACE}`]) {
      expect(places("Casket $1,200", quote), JSON.stringify(quote)).toEqual({ ok: false, cause: "empty_quote" });
    }
  });
});
