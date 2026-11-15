import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkPassage } from "../../src/evidence.ts";
import { arbEngineCase, proposalIsValid, runCase, statedPassage } from "../arbitraries.ts";

describe("P6: unsure, unscoped or unclear means review", () => {
  it("P6: an unsure read Field, an unconfirmed Scope_Field, or a low-confidence word under a used passage gives review with the matching reason", () => {
    fc.assert(
      fc.property(arbEngineCase, (c) => {
        const report = runCase(c);
        c.pack.checks.forEach((check, i) => {
          const outcome = c.outcomes.get(check.id)!;
          if (!outcome.ok || !proposalIsValid(c.pack, check, outcome.proposal)) return;
          const p = outcome.proposal;
          const r = report.results[i]!;
          for (const f of check.reads) {
            const s = c.extraction[f];
            if (s?.status === "unsure" || (s?.status === "found" && !statedPassage(c.doc, s))) {
              expect(r.verdict).toBe("needs_human_review");
              expect(r.reasons).toContainEqual({ code: "unsure_field", field: f });
            }
          }
          const naWithPassage =
            p.verdict === "not_applicable" && p.evidence.some((e) => e.type === "passage" && checkPassage(c.doc, e.span, c.pack.ocrThreshold).ok);
          for (const f of check.scopeFields) {
            const s = c.extraction[f];
            if (!statedPassage(c.doc, s) && !naWithPassage) {
              expect(r.verdict).toBe("needs_human_review");
              expect(r.reasons).toContainEqual({ code: "scope_not_confirmed", field: f });
            }
          }
          for (const e of p.evidence) {
            if (e.type === "passage") {
              const cp = checkPassage(c.doc, e.span, c.pack.ocrThreshold);
              if (!cp.ok && cp.cause === "low_ocr_confidence") {
                expect(r.verdict).toBe("needs_human_review");
                expect(r.reasons).toContainEqual({ code: "low_ocr_confidence" });
              }
            }
          }
        });
      }),
    );
  });
});

describe("P7: model judgment means review", () => {
  it("P7: a valid proposal marked as Model_Judgment gives review with model_judgment_only", () => {
    fc.assert(
      fc.property(arbEngineCase, (c) => {
        const report = runCase(c);
        c.pack.checks.forEach((check, i) => {
          const o = c.outcomes.get(check.id)!;
          if (!o.ok || !proposalIsValid(c.pack, check, o.proposal) || !o.proposal.modelJudgment) return;
          expect(report.results[i]!.verdict).toBe("needs_human_review");
          expect(report.results[i]!.reasons).toContainEqual({ code: "model_judgment_only" });
        });
      }),
    );
  });
});
