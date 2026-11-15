import { describe, expect, it } from "vitest";
import { checkAbsence, isNearMiss, letterCount, levenshtein, lowConfidenceShare } from "../../src/absence.ts";
import { checkPassage, overlappingWords } from "../../src/evidence.ts";
import type { Document, FieldDecl, FieldId } from "../../src/types.ts";
import { ocrDoc } from "../arbitraries.ts";

const plain: Document = { origin: "pasted_text", text: "Pay range: \u201C$80,000 to $95,000\u201D per year." };
const f = (id: string, ...terms: [string, ...string[]]): FieldDecl => ({ id: id as FieldId, type: "text", description: id, absenceSearchTerms: terms });

describe("checkPassage (R3.4, R7.3, R7.4)", () => {
  it("R7.3: rejects offsets outside the text, empty spans and non-integers", () => {
    for (const [start, end] of [[-1, 3], [0, 999], [5, 5], [6, 2], [0.5, 3]] as const) {
      expect(checkPassage(plain, { start, end, text: "x" }, 90)).toEqual({ ok: false, cause: "bad_offsets" });
    }
  });

  it("R7.3: accepts a passage that differs only by the Verbatim normalization", () => {
    const start = plain.text.indexOf("\u201C");
    const end = plain.text.indexOf("\u201D") + 1;
    const r = checkPassage(plain, { start, end, text: ' "$80,000 to $95,000" ' }, 90);
    expect(r.ok).toBe(true);
  });

  it("R7.3: rejects a passage whose text is not at its offsets", () => {
    expect(checkPassage(plain, { start: 0, end: 9, text: "Pay scale" }, 90)).toEqual({ ok: false, cause: "not_verbatim" });
  });

  it("R7.3: on OCR, attaches the page and box of every overlapped word, in order", () => {
    const doc = ocrDoc(["Embalming", "$750", "Viewing", "$300"], [99, 98, 97, 96]);
    const start = doc.text.indexOf("$750") + 1;
    const end = doc.text.indexOf("Viewing") + 2;
    expect(overlappingWords(doc, start, end).map((w) => w.text)).toEqual(["$750", "Viewing"]);
    const r = checkPassage(doc, { start, end, text: doc.text.slice(start, end) }, 90);
    expect(r.ok && r.passage.boxes.length).toBe(2);
  });

  it("R7.4: a word below the threshold under the passage rejects it; a word at the threshold does not", () => {
    const doc = ocrDoc(["Embalming", "$750"], [99, 89.9]);
    const span = { start: 0, end: doc.text.length, text: doc.text };
    expect(checkPassage(doc, span, 90)).toEqual({ ok: false, cause: "low_ocr_confidence" });
    expect(checkPassage(ocrDoc(["Embalming", "$750"], [99, 90]), span, 90).ok).toBe(true);
  });
});

describe("Near_Miss and Levenshtein (R7.8)", () => {
  it("levenshtein counts code points", () => {
    expect(levenshtein("", "abc")).toBe(3);
    expect(levenshtein("kitten", "sitting")).toBe(3);
    expect(levenshtein("\u{1F600}a", "a")).toBe(1);
    expect(levenshtein("same", "same")).toBe(0);
  });

  it("letterCount counts letters only", () => {
    expect(letterCount("w-2")).toBe(1);
    expect(letterCount("caf\u00E9")).toBe(4);
  });

  it("a term word of 4 letters or fewer allows distance 1, longer allows distance 2", () => {
    expect(isNearMiss("wagx", "wage")).toBe(true);
    expect(isNearMiss("wxgx", "wage")).toBe(false);
    expect(isNearMiss("rxngx", "range")).toBe(true);
    expect(isNearMiss("rxxgx", "range")).toBe(false);
    expect(isNearMiss("", "range")).toBe(false);
  });

  it("R7.8: compares after foldForSearch, and splits multi-word terms into words", () => {
    const doc = ocrDoc(["Our", "SALAKY", "is", "great"], [99, 40, 99, 99]);
    expect(checkAbsence(doc, f("pay", "salary range"), { status: "absent" }, ["pay" as FieldId], 90)).toEqual({
      ok: false,
      cause: "low_ocr_confidence",
    });
  });

  it("R7.8: a low-confidence word far from every term word does not block the absence", () => {
    const doc = ocrDoc(["Our", "xqzv", "is", "great"], [99, 40, 99, 99]);
    expect(checkAbsence(doc, f("pay", "salary range"), { status: "absent" }, ["pay" as FieldId], 90)).toEqual({ ok: true });
  });

  it("R7.8: a plain-text Document has no near misses", () => {
    expect(checkAbsence({ origin: "html", text: "Our salaky is great" }, f("pay", "salary"), { status: "absent" }, ["pay" as FieldId], 90)).toEqual({ ok: true });
  });
});

describe("checkAbsence (R7.5, R7.6)", () => {
  const reads = ["pay" as FieldId];
  it("R7.5: the Field must be read by the Check and be absent", () => {
    expect(checkAbsence(plain, f("other", "zzz"), { status: "absent" }, reads, 90)).toEqual({ ok: false, cause: "not_read" });
    expect(checkAbsence(plain, f("pay", "zzz"), { status: "unsure" }, reads, 90)).toEqual({ ok: false, cause: "not_absent" });
    expect(checkAbsence(plain, f("pay", "zzz"), undefined, reads, 90)).toEqual({ ok: false, cause: "not_absent" });
  });

  it("R7.6: the Absence_Search ignores case and normalization", () => {
    expect(checkAbsence(plain, f("pay", "PAY RANGE"), { status: "absent" }, reads, 90)).toEqual({ ok: false, cause: "absence_contradicted" });
    expect(checkAbsence(plain, f("pay", "\u201C$80,000"), { status: "absent" }, reads, 90)).toEqual({ ok: false, cause: "absence_contradicted" });
  });
});

describe("lowConfidenceShare (R7.9)", () => {
  it("is 0 for non-OCR Documents and for OCR Documents with no words", () => {
    expect(lowConfidenceShare(plain, 90)).toBe(0);
    expect(lowConfidenceShare({ origin: "ocr", text: "", words: [] }, 90)).toBe(0);
  });

  it("is exactly 0.1 for 1 low word in 10, which is not above 10%", () => {
    const doc = ocrDoc(Array.from({ length: 10 }, (_, i) => `w${i}`), [50, 99, 99, 99, 99, 99, 99, 99, 99, 99]);
    expect(lowConfidenceShare(doc, 90)).toBe(0.1);
  });
});
