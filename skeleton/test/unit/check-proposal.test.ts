// R4.2, R4.3: a Check proposes one Verdict with evidence and a plain reason, and marks Model_Judgment.
// Proposals that break the rules in design.md step 1 become check_error.
import { describe, expect, it } from "vitest";
import { evaluateCheck } from "../../src/engine.ts";
import type { CheckProposal, Document, ExtractionResult, ValidatedPack } from "../../src/types.ts";
import { mustValidate, scriptedRunner } from "../arbitraries.ts";
import { C3, FAQ_REMOTE, LOCATION, PAY, SIZE, caPayScaleTestPack } from "../fixtures/packs/ca-432-3-test/index.ts";

const pack: ValidatedPack = mustValidate(caPayScaleTestPack);
const check = pack.checks[0]!;
const doc: Document = { origin: "pasted_text", text: "Engineer in Oakland, California. Staff of 40 employees. Pay: $90,000 to $120,000 per year." };
const at = (s: string) => ({ start: doc.text.indexOf(s), end: doc.text.indexOf(s) + s.length, text: s });
const extraction: ExtractionResult = {
  [PAY]: { status: "found", value: "$90,000 to $120,000", passage: at("$90,000 to $120,000 per year") },
  [SIZE]: { status: "found", value: 40, passage: at("Staff of 40 employees") },
  [LOCATION]: { status: "found", value: "Oakland, California", passage: at("Oakland, California") },
};
const base: CheckProposal = { verdict: "pass", clauseIds: [C3], evidence: [{ type: "passage", span: at("$90,000 to $120,000 per year") }], reason: "The posting states a pay scale.", modelJudgment: false };
const run = (p: CheckProposal) => evaluateCheck(pack, check, doc, extraction, {}, scriptedRunner(new Map([[check.id as string, { ok: true, proposal: p, ms: 1 }]])));

describe("R4.2, R4.3: proposals", () => {
  it("R4.2: a well-formed proposal keeps its Verdict, evidence and reason", () => {
    const r = run(base);
    expect(r.verdict).toBe("pass");
    expect(r.proposed).toBe("pass");
    expect(r.reasons).toEqual([]);
    expect(r.reason).toBe("The posting states a pay scale.");
    expect(r.evidence).toHaveLength(1);
    expect(r.verdictLine).toBe("Pass");
  });

  it("R4.3: a proposal marked as Model_Judgment is downgraded", () => {
    const r = run({ ...base, modelJudgment: true });
    expect(r.verdict).toBe("needs_human_review");
    expect(r.reasons).toEqual([{ code: "model_judgment_only" }]);
  });

  it("R4.2: proposals that break the rules become check_error", () => {
    const bad: CheckProposal[] = [
      { ...base, verdict: "unknown" as never },
      { ...base, clauseIds: ["not-declared" as never] },
      { ...base, evidence: [{ type: "confirmation", field: SIZE }] },
      { ...base, verdict: "possible_violation", evidence: [{ type: "absence", field: SIZE }] },
      { ...base, reason: "This posting is illegal." },
      { ...base, reason: "The employer VIOLATES the rule." },
      { ...base, modelJudgment: "no" as never },
      { ...base, evidence: "x" as never },
    ];
    for (const p of bad) {
      const r = run(p);
      expect(r.verdict, JSON.stringify(p)).toBe("needs_human_review");
      expect(r.reasons, JSON.stringify(p)).toEqual([{ code: "check_error" }]);
      expect(r.reason).not.toMatch(/illegal|violates/i);
    }
  });

  it("R6.5: a Check that proposes Needs_Human_Review always gets a reason, and may quote the guidance it cites", () => {
    const r = run({ verdict: "needs_human_review", clauseIds: [C3, FAQ_REMOTE], evidence: [], reason: "Could not tell.", modelJudgment: false });
    expect(r.verdict).toBe("needs_human_review");
    expect(r.reasons).toEqual([{ code: "missing_or_invalid_evidence" }]);
    expect(r.guidance.map((g) => g.id)).toEqual([FAQ_REMOTE]);
    expect(r.clauses.map((c) => c.id)).toEqual([C3]);
  });

  it("R10.3: a Check that throws or returns late gets check_error and keeps the Clauses it implements", () => {
    for (const failure of ["throw", "late"] as const) {
      const r = evaluateCheck(pack, check, doc, extraction, {}, scriptedRunner(new Map([[check.id as string, { ok: false, failure, ms: 1 }]])));
      expect(r.verdict).toBe("needs_human_review");
      expect(r.proposed).toBeNull();
      expect(r.reasons).toEqual([{ code: "check_error" }]);
      expect(r.clauses.map((c) => c.id)).toEqual(check.implements);
    }
  });
});
