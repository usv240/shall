import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { arbEngineCase, runCase } from "../arbitraries.ts";

const CODES = [
  "unsure_field",
  "model_judgment_only",
  "missing_or_invalid_evidence",
  "scope_not_confirmed",
  "low_ocr_confidence",
  "absence_contradicted",
  "guidance_only",
  "check_error",
];

describe("P9: review always has a reason", () => {
  it("P9: reasons are non-empty exactly for Needs_Human_Review, come from the list, and Field reasons name the right Field", () => {
    fc.assert(
      fc.property(arbEngineCase, (c) => {
        const report = runCase(c);
        report.results.forEach((r, i) => {
          const check = c.pack.checks[i]!;
          expect(r.reasons.length > 0).toBe(r.verdict === "needs_human_review");
          for (const reason of r.reasons) {
            expect(CODES).toContain(reason.code);
            if (reason.code === "unsure_field") expect(check.reads).toContain(reason.field);
            if (reason.code === "scope_not_confirmed") expect(check.scopeFields).toContain(reason.field);
            if (reason.code === "absence_contradicted") expect(reason.field).toBeDefined();
          }
          for (const g of r.guidance) {
            expect(g.kind).toBe("guidance");
            expect(check.cites).toContain(g.id);
          }
          if (r.verdict !== "needs_human_review") expect(r.guidance).toEqual([]);
          const keys = r.reasons.map((x) => `${x.code}|${x.field ?? ""}`);
          expect(new Set(keys).size).toBe(keys.length);
          expect([...keys].sort()).toEqual(keys);
        });
      }),
    );
  });
});
