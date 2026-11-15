import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { absenceSearchFinds, hasNearMiss } from "../../src/absence.ts";
import { overlappingWords } from "../../src/evidence.ts";
import { verbatimEqual } from "../../src/normalize.ts";
import type { Document } from "../../src/types.ts";
import { arbEngineCase, arbOcrDoc, ocrDoc, proposalIsValid, runCase, withProposal, type EngineCase } from "../arbitraries.ts";

describe("P3 (engine level): accepted passages are verbatim and locatable", () => {
  it("P3: every accepted passage in a Report is Verbatim at its offsets, with the boxes of exactly the overlapped words", () => {
    fc.assert(
      fc.property(arbEngineCase, (c) => {
        for (const r of runCase(c).results) {
          for (const e of r.evidence) {
            if (e.type !== "passage") continue;
            const { span, boxes } = e.passage;
            expect(verbatimEqual(c.doc.text.slice(span.start, span.end), span.text)).toBe(true);
            expect(boxes).toEqual(overlappingWords(c.doc, span.start, span.end).map((w) => ({ page: w.page, box: w.box })));
          }
        }
      }),
    );
  });
});

describe("P4 (engine level): absence is confirmed absence", () => {
  it("P4: every accepted absence names a read, absent, non-confirmable Field with no search hit and no near miss", () => {
    fc.assert(
      fc.property(arbEngineCase, (c) => {
        runCase(c).results.forEach((r, i) => {
          for (const e of r.evidence) {
            if (e.type !== "absence") continue;
            const field = c.pack.fields.find((f) => f.id === e.field)!;
            expect(c.pack.checks[i]!.reads).toContain(e.field);
            expect(c.extraction[e.field]).toEqual({ status: "absent" });
            expect(field.confirm).toBeUndefined();
            expect(absenceSearchFinds(c.doc, field)).toBe(false);
            expect(hasNearMiss(c.doc, field, c.pack.ocrThreshold)).toBe(false);
          }
        });
      }),
    );
  });

  it("P4: inserting a Field's search term into the Document turns its absence into absence_contradicted for that Field", () => {
    fc.assert(
      fc.property(
        arbEngineCase.filter((c) => c.doc.origin !== "ocr" && c.pack.fields.some((f) => f.confirm === undefined && c.extraction[f.id]?.status === "absent")),
        fc.nat(),
        (c, k) => {
          const field = c.pack.fields.find((f) => f.confirm === undefined && c.extraction[f.id]?.status === "absent")!;
          const index = c.pack.checks.findIndex((ch) => ch.reads.includes(field.id));
          fc.pre(index >= 0);
          const check = c.pack.checks[index]!;
          const pos = k % (c.doc.text.length + 1);
          const doc: Document = { ...c.doc, text: `${c.doc.text.slice(0, pos)} ${field.absenceSearchTerms[0].toUpperCase()} ${c.doc.text.slice(pos)}` };
          const proposal = { verdict: "possible_violation" as const, clauseIds: [check.implements[0]], evidence: [{ type: "absence" as const, field: field.id }], reason: "Plain reason.", modelJudgment: false };
          fc.pre(proposalIsValid(c.pack, check, proposal));
          // Found passages may no longer sit at their offsets after the insert; drop them to keep the case valid.
          const extraction = Object.fromEntries(Object.entries(c.extraction).map(([id, s]) => [id, s.status === "found" ? { status: "unsure" as const } : s]));
          const report = runCase(withProposal({ ...c, doc, extraction } as EngineCase, index, proposal));
          expect(report.results[index]!.reasons).toContainEqual({ code: "absence_contradicted", field: field.id });
        },
      ),
    );
  });

  it("P4: on an OCR Document with more than 10% low-confidence words, every result is review with low_ocr_confidence", () => {
    fc.assert(
      fc.property(arbEngineCase, arbOcrDoc, (c, { words }) => {
        const n = words.length;
        const lowCount = Math.floor(n / 10) + 1;
        const doc = ocrDoc(words, words.map((_, i) => (i < lowCount ? c.pack.ocrThreshold - 1 : 100)));
        fc.pre(c.pack.ocrThreshold >= 1);
        const extraction = Object.fromEntries(Object.keys(c.extraction).map((id) => [id, { status: "absent" as const }]));
        const report = runCase({ ...c, doc, extraction });
        for (const r of report.results) {
          expect(r.verdict).toBe("needs_human_review");
          expect(r.reasons).toContainEqual({ code: "low_ocr_confidence" });
        }
      }),
    );
  });
});
