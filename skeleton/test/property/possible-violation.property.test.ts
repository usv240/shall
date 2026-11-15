import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { arbEngineCase, arbSpan, runCase, withProposal } from "../arbitraries.ts";

describe("P2: possible violations carry a law clause", () => {
  it("P2: every Possible_Violation names law Clauses the Check implements, copied unchanged from the pack", () => {
    fc.assert(
      fc.property(arbEngineCase, (c) => {
        const report = runCase(c);
        report.results.forEach((r, i) => {
          if (r.verdict !== "possible_violation") return;
          const check = c.pack.checks[i]!;
          expect(r.clauses.length).toBeGreaterThan(0);
          for (const clause of r.clauses) {
            expect(clause.kind).toBe("law");
            expect(check.implements).toContain(clause.id);
            expect(clause).toEqual(c.pack.clauses.find((x) => x.id === clause.id));
          }
        });
      }),
    );
  });

  it("P2: a Possible_Violation backed only by guidance Clauses gives guidance_only", () => {
    fc.assert(
      fc.property(
        arbEngineCase.filter((c) => c.pack.checks.some((ch) => ch.cites.length > 0)).chain((c) => fc.tuple(fc.constant(c), arbSpan(c.doc.text, 1000))),
        ([c, span]) => {
          const index = c.pack.checks.findIndex((ch) => ch.cites.length > 0);
          const check = c.pack.checks[index]!;
          const report = runCase(
            withProposal(c, index, { verdict: "possible_violation", clauseIds: [...check.cites], evidence: [{ type: "passage", span }], reason: "Plain reason.", modelJudgment: false }),
          );
          const r = report.results[index]!;
          expect(r.verdict).toBe("needs_human_review");
          expect(r.reasons).toContainEqual({ code: "guidance_only" });
        },
      ),
    );
  });
});
