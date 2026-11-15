import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkAbsence, lowConfidenceShare } from "../../src/absence.ts";
import type { FieldDecl, FieldId } from "../../src/types.ts";
import { arbOcrDoc, arbPlainDoc, arbWord, nearMissOf, ocrDoc } from "../arbitraries.ts";

const field = (terms: [string, ...string[]]): FieldDecl => ({
  id: "f" as FieldId,
  type: "money_range",
  description: "pay range",
  absenceSearchTerms: terms,
});
const READS = ["f" as FieldId];
const ABSENT = { status: "absent" } as const;
/** Independent oracle for ASCII lower-case words joined by whitespace. */
const naiveHas = (text: string, term: string) => text.replace(/\s+/g, " ").includes(term);

describe("P4: absence is confirmed absence (function level)", () => {
  it("P4: an absent, read Field whose terms are not in a plain Document is accepted", () => {
    fc.assert(
      fc.property(arbPlainDoc, arbWord, (doc, term) => {
        fc.pre(!naiveHas(doc.text, term));
        expect(checkAbsence(doc, field([term]), ABSENT, READS, 90)).toEqual({ ok: true });
      }),
    );
  });

  it("P4: inserting any search term anywhere in the Document gives absence_contradicted", () => {
    fc.assert(
      fc.property(arbPlainDoc, fc.array(arbWord, { minLength: 1, maxLength: 3 }), fc.nat(), fc.nat(), (doc, termWords, which, at) => {
        const terms = [termWords.join(" "), "zzzz"] as [string, ...string[]];
        const term = terms[which % terms.length]!;
        const pos = at % (doc.text.length + 1);
        const withTerm = { ...doc, text: `${doc.text.slice(0, pos)} ${term.toUpperCase()} ${doc.text.slice(pos)}` };
        expect(checkAbsence(withTerm, field(terms), ABSENT, READS, 90)).toEqual({ ok: false, cause: "absence_contradicted" });
      }),
    );
  });

  it("P4: a low-confidence OCR word within the Near_Miss distance of a term word gives low_ocr_confidence", () => {
    fc.assert(
      fc.property(
        arbOcrDoc,
        fc.stringMatching(/^[a-z]{2,10}$/),
        fc.nat(),
        fc.constantFrom(..."abcdefghijklmnopqrstuvwxyz"),
        fc.integer({ min: 0, max: 89 }),
        ({ words }, term, pick, letter, lowConf) => {
          const edits = term.length <= 4 ? 1 : 2;
          const miss = nearMissOf(term, edits, pick, letter);
          fc.pre(miss !== term);
          const all = [...words, miss];
          const doc = ocrDoc(all, all.map((_, i) => (i === all.length - 1 ? lowConf : 99)));
          fc.pre(!naiveHas(doc.text, term));
          expect(checkAbsence(doc, field([term]), ABSENT, READS, 90)).toEqual({ ok: false, cause: "low_ocr_confidence" });
        },
      ),
    );
  });

  it("P4: the same near-miss word at or above the threshold does not block the absence", () => {
    fc.assert(
      fc.property(arbOcrDoc, fc.stringMatching(/^[a-z]{5,10}$/), fc.nat(), (_g, term, pick) => {
        const miss = nearMissOf(term, 2, pick, "q");
        fc.pre(miss !== term);
        const doc = ocrDoc(["the", miss, "end"], [99, 90, 99]);
        fc.pre(!naiveHas(doc.text, term));
        expect(checkAbsence(doc, field([term]), ABSENT, READS, 90)).toEqual({ ok: true });
      }),
    );
  });

  it("P4: the low-confidence share counts words strictly below the threshold", () => {
    fc.assert(
      fc.property(arbOcrDoc, fc.integer({ min: 0, max: 100 }), ({ doc }, threshold) => {
        const low = doc.words.filter((w) => w.confidence < threshold).length;
        expect(lowConfidenceShare(doc, threshold)).toBeCloseTo(low / doc.words.length, 12);
      }),
    );
  });
});
