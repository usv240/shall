import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { arbEngineCase, proposalIsValid, runCase, withProposal } from "../arbitraries.ts";

describe("P8: downgrade only", () => {
  it("P8: the final Verdict is the proposed one or Needs_Human_Review", () => {
    fc.assert(
      fc.property(arbEngineCase, (c) => {
        const report = runCase(c);
        c.pack.checks.forEach((check, i) => {
          const o = c.outcomes.get(check.id)!;
          const r = report.results[i]!;
          if (!o.ok) {
            expect(r.proposed).toBeNull();
            expect(r.verdict).toBe("needs_human_review");
            return;
          }
          expect([o.proposal.verdict, "needs_human_review"]).toContain(r.verdict);
          if (proposalIsValid(c.pack, check, o.proposal)) expect(r.proposed).toBe(o.proposal.verdict);
        });
      }),
    );
  });

  it("P8: removing every Evidence_Item from a Possible_Violation proposal gives Needs_Human_Review", () => {
    fc.assert(
      fc.property(arbEngineCase, fc.nat(), (c, k) => {
        const index = k % c.pack.checks.length;
        const check = c.pack.checks[index]!;
        const report = runCase(withProposal(c, index, { verdict: "possible_violation", clauseIds: [check.implements[0]], evidence: [], reason: "Plain reason.", modelJudgment: false }));
        expect(report.results[index]!.verdict).toBe("needs_human_review");
        expect(report.results[index]!.reasons.map((r) => r.code)).toContain("missing_or_invalid_evidence");
      }),
    );
  });
});
