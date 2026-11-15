import { describe, expect, it } from "vitest";
import { containsVerbatim, foldForSearch, normalize, verbatimEqual } from "../../src/normalize.ts";

describe("Verbatim normalization steps (Glossary: Verbatim)", () => {
  it("step 1: a hyphen at a line end joins the next word", () => {
    expect(normalize("regu-\nlation")).toBe("regulation");
    expect(normalize("regu- \t\r\n   lation")).toBe("regulation");
    expect(normalize("regu\u2010\nlation")).toBe("regulation");
    expect(normalize("regu\u2011\nlation")).toBe("regulation");
    expect(normalize("regu\u00AD\nlation")).toBe("regulation");
  });

  it("step 1: no join without a letter on both sides, or across two line breaks of text", () => {
    expect(normalize("page-\n2")).toBe("page- 2");
    expect(normalize("1-\nb")).toBe("1- b");
    expect(normalize("word\u2014\nnext")).toBe("word- next");
    expect(normalize("word\u2013\nnext")).toBe("word- next");
  });

  it("step 2: other soft hyphens are removed", () => {
    expect(normalize("co\u00ADoperate")).toBe("cooperate");
  });

  it("step 3: Unicode NFKC", () => {
    expect(normalize("\uFB01nal")).toBe("final");
    expect(normalize("\uFF21")).toBe("A");
    expect(normalize("e\u0301")).toBe("\u00E9");
  });

  it("step 4: curly and straight quotes are unified", () => {
    expect(normalize("\u201Cit\u2019s\u201D \u2018x\u2019")).toBe("\"it's\" 'x'");
  });

  it("step 5: hyphen, en dash, em dash and minus are unified", () => {
    expect(normalize("a\u2013b\u2014c\u2212d\u2010e\u2011f")).toBe("a-b-c-d-e-f");
  });

  it("step 6: whitespace runs collapse to one space", () => {
    expect(normalize("a \t\n\n\u00A0 b")).toBe("a b");
    expect(normalize("a\u2028b\u3000c")).toBe("a b c");
  });

  it("nothing else changes: case, letters and digits stay as they are", () => {
    expect(normalize("ABC abc 123")).toBe("ABC abc 123");
    expect(verbatimEqual("color", "colour")).toBe(false);
    expect(verbatimEqual("Price", "price")).toBe(false);
  });

  it("P13: the two revision 1 counterexamples are now idempotent", () => {
    for (const s of ["e\u00AD\u0301", "\u1100-\n\u1161"]) {
      expect(normalize(normalize(s))).toBe(normalize(s));
    }
    expect(normalize("e\u00AD\u0301")).toBe("\u00E9");
    expect(normalize("\u1100-\n\u1161")).toBe("\uAC00");
  });
});

describe("trimmed comparisons (revision 2, item 7)", () => {
  it("verbatimEqual trims the normalized strings", () => {
    expect(verbatimEqual("  a \n b ", "a b")).toBe(true);
    expect(verbatimEqual("\u201Cquoted\u201D", '"quoted"')).toBe(true);
  });

  it("containsVerbatim trims the needle and ignores line breaks in the haystack", () => {
    expect(containsVerbatim("x  the\n rule  y", " the rule ")).toBe(true);
    expect(containsVerbatim("the regu-\nlation applies", "the regulation applies")).toBe(true);
    expect(containsVerbatim("the rule", "the rules")).toBe(false);
  });

  it("an empty or blank needle never matches", () => {
    expect(containsVerbatim("abc", "")).toBe(false);
    expect(containsVerbatim("abc", " \n ")).toBe(false);
  });
});

describe("foldForSearch", () => {
  it("ignores letter case, including sharp s", () => {
    expect(foldForSearch("EMBALMING")).toBe(foldForSearch("embalming"));
    expect(foldForSearch("Stra\u00DFe")).toBe("strasse");
    expect(foldForSearch("  Casket\nPrice ")).toBe("casket price");
  });
});
