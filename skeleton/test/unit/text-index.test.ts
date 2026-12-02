// Spec 03, the text index (design.md, "Text index"). R11.2 (Lines), R9.9.
import { describe, expect, it } from "vitest";
import { indexText } from "../../src/extract/text-index.ts";
import { normalizeMapped } from "../../src/normalize-map.ts";
import { foldForSearch } from "../../src/normalize.ts";

const texts = (s: string) => indexText(s).lines.map((l) => l.text);

describe("Text index", () => {
  it("R11.2: Lines split at U+000A, U+000D, U+0085, U+2028 and U+2029, and U+000D U+000A counts as one break", () => {
    expect(texts("a\nb\rc\u0085d\u2028e\u2029f")).toEqual(["a", "b", "c", "d", "e", "f"]);
    expect(texts("a\r\nb")).toEqual(["a", "b"]);
  });
  it("R11.2: each Line_Span starts and ends outside White_Space and keeps its offsets into the text", () => {
    const s = "  one two \u00A0\n\tthree\u3000";
    const idx = indexText(s);
    expect(idx.lines.map((l) => l.text)).toEqual(["one two", "three"]);
    for (const l of idx.lines) expect(s.slice(l.start, l.end)).toBe(l.text);
    expect(idx.lines[0]!.start).toBe(2);
  });
  it("R11.2: a Line of only White_Space gives no Line_Span", () => {
    expect(texts("a\n \u00A0\t\n\nb")).toEqual(["a", "b"]);
    expect(texts("")).toEqual([]);
  });
  it("R9.9: indexText gives deeply equal indexes for equal texts", () => {
    const s = "Location: Seattle, Washington\r\nPay range: $1 - $2";
    expect(indexText(s)).toEqual(indexText(String(s)));
  });
  it("R9.9: folded equals foldForSearch(text) and map equals normalizeMapped(text)", () => {
    const s = "Caf\u00E9 \uFB01ne \u2013 GENERAL Price List";
    const idx = indexText(s);
    expect(idx.text).toBe(s);
    expect(idx.folded).toBe(foldForSearch(s));
    expect(idx.map).toEqual(normalizeMapped(s));
  });
});