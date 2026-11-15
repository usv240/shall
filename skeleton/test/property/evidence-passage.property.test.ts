import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkPassage } from "../../src/evidence.ts";
import { arbOcrDoc, arbPlainDoc } from "../arbitraries.ts";

const arbSpanIn = (len: number) =>
  fc.tuple(fc.nat({ max: Math.max(0, len - 1) }), fc.nat({ max: len })).map(([a, b]) => {
    const start = Math.min(a, len - 1);
    const end = Math.max(start + 1, Math.min(len, b));
    return { start, end };
  });

describe("P3: evidence is verbatim and locatable (function level)", () => {
  it("P3: a passage equal to the Document text at its offsets is accepted, on any origin", () => {
    fc.assert(
      fc.property(arbPlainDoc.chain((doc) => fc.tuple(fc.constant(doc), arbSpanIn(doc.text.length))), ([doc, { start, end }]) => {
        const r = checkPassage(doc, { start, end, text: doc.text.slice(start, end) }, 90);
        expect(r.ok).toBe(true);
        if (r.ok) expect(r.passage.boxes).toEqual([]);
      }),
    );
  });

  it("P3: on an OCR Document the boxes are exactly the overlapped words, and any low-confidence word rejects it", () => {
    fc.assert(
      fc.property(
        arbOcrDoc.chain((g) => fc.tuple(fc.constant(g), arbSpanIn(g.doc.text.length), fc.integer({ min: 0, max: 100 }))),
        ([{ doc }, { start, end }, threshold]) => {
          const overlapped = doc.words.filter((w) => w.start < end && start < w.end);
          const r = checkPassage(doc, { start, end, text: doc.text.slice(start, end) }, threshold);
          if (overlapped.some((w) => w.confidence < threshold)) {
            expect(r).toEqual({ ok: false, cause: "low_ocr_confidence" });
          } else {
            expect(r.ok).toBe(true);
            if (r.ok) expect(r.passage.boxes).toEqual(overlapped.map((w) => ({ page: w.page, box: w.box })));
          }
        },
      ),
    );
  });

  it("P3: changing one letter of the passage text rejects it as not verbatim", () => {
    fc.assert(
      fc.property(
        arbPlainDoc.chain((doc) => fc.tuple(fc.constant(doc), arbSpanIn(doc.text.length), fc.nat(), fc.constantFrom(..."abcdefghijklmnopqrstuvwxyz"))),
        ([doc, { start, end }, k, letter]) => {
          const text = doc.text.slice(start, end);
          const letters = [...text].flatMap((c, i) => (/[a-z]/.test(c) ? [i] : []));
          fc.pre(letters.length > 0);
          const i = letters[k % letters.length]!;
          fc.pre(text[i] !== letter);
          const mutated = text.slice(0, i) + letter + text.slice(i + 1);
          expect(checkPassage(doc, { start, end, text: mutated }, 90)).toEqual({ ok: false, cause: "not_verbatim" });
        },
      ),
    );
  });
});
