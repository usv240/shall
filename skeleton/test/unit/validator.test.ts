import { describe, expect, expectTypeOf, it } from "vitest";
import type { CheckId, FieldDecl, FieldId, IsoDate, RemedyId, RulePack, ValidatedPack } from "../../src/types.ts";
import { validatePack } from "../../src/validator.ts";
import { TODAY, makeClause, makePack } from "../arbitraries.ts";
import { C3, FAQ_LINK, FAQ_REMOTE, M1, caPayScaleTestPack } from "../fixtures/packs/ca-432-3-test/index.ts";

describe("Pack_Validator examples", () => {
  it("R1.2: only validatePack produces a ValidatedPack", () => {
    expectTypeOf<RulePack>().not.toExtend<ValidatedPack>();
    const r = validatePack(caPayScaleTestPack, TODAY);
    expect(r.ok).toBe(true);
    if (r.ok) expectTypeOf(r.pack).toEqualTypeOf<ValidatedPack>();
  });

  it("R2.3: retrieval dates must be real calendar dates no later than today", () => {
    const at = (d: string) => validatePack({ ...caPayScaleTestPack, clauses: caPayScaleTestPack.clauses.map((c, i) => (i === 0 ? { ...c, retrievalDate: d as IsoDate } : c)) }, TODAY);
    expect(at("2026-11-15").ok).toBe(true);
    expect(at("2024-02-29").ok).toBe(true);
    for (const bad of ["2026-02-29", "2026-13-01", "26-11-15", "2026-11-15T00:00:00Z", ""]) {
      const r = at(bad);
      expect(r.ok, bad).toBe(false);
      if (!r.ok) expect(r.failures.map((f) => f.code), bad).toContain("bad_retrieval_date");
    }
    const future = at("2026-11-16");
    expect(!future.ok && future.failures.map((f) => f.code)).toEqual(["future_retrieval_date"]);
  });

  it("R9.4: an accepted pack comes with a clause-to-check and check-to-clause table", () => {
    const r = validatePack(caPayScaleTestPack, TODAY);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.trace.checkToClauses).toEqual({ "pay-scale-in-posting": [C3, M1, FAQ_REMOTE, FAQ_LINK] });
      expect(r.trace.clauseToChecks).toEqual({
        [C3]: ["pay-scale-in-posting"],
        [M1]: ["pay-scale-in-posting"],
        [FAQ_REMOTE]: ["pay-scale-in-posting"],
        [FAQ_LINK]: ["pay-scale-in-posting"],
      });
    }
  });

  it("R2.4: clause ids must match the Clause_Id pattern", () => {
    for (const id of ["A1", "-a", ".a", "a b", "a_b", ""]) {
      const r = validatePack({ ...caPayScaleTestPack, clauses: [...caPayScaleTestPack.clauses, makeClause(id, "law", "x", "docs/sources/x.txt")] }, TODAY);
      expect(!r.ok && r.failures.some((f) => f.code === "bad_clause_id"), JSON.stringify(id)).toBe(true);
    }
  });

  describe("R9.5: forbidden words in pack-written text", () => {
    // A synthetic pack: one law Clause, one confirmable Scope_Field, one Check and one Remedy.
    const law = makeClause("law-a", "law", "law text a", "docs/sources/law-a.txt");
    const base: RulePack = {
      ...makePack({
        id: "words-pack",
        specPath: ".kiro/specs/99-words",
        clauses: [law],
        fields: [
          {
            id: "f0" as FieldId,
            type: "boolean",
            description: "Whether the fact holds",
            absenceSearchTerms: ["fact"],
            confirm: { question: "Is the fact true?", yesStatement: "The fact is true.", noStatement: "The fact is not true." },
          },
        ],
      }),
      checks: [
        {
          id: "check-a" as CheckId,
          implements: [law.id],
          cites: [],
          reads: ["f0" as FieldId],
          scopeFields: ["f0" as FieldId],
          canPropose: ["pass", "possible_violation", "needs_human_review", "not_applicable"],
          run: () => ({ verdict: "needs_human_review", clauseIds: [], evidence: [], reason: "test", modelJudgment: false }),
        },
      ],
      remedies: [{ id: "remedy-a" as RemedyId, kind: "complaint_to_agency", recipient: "The agency", reliesOn: [law.id], prefills: [] }],
    };
    const confirm = base.fields[0]!.confirm!;
    const withF0 = (patch: Partial<FieldDecl>): RulePack => ({ ...base, fields: [{ ...base.fields[0]!, ...patch }] });
    const forbiddenItems = (p: RulePack) => {
      const r = validatePack(p, TODAY);
      return r.ok ? [] : r.failures.filter((f) => f.code === "forbidden_word").map((f) => f.item);
    };

    it("R9.5: the synthetic pack is accepted before any forbidden word is added", () => {
      const r = validatePack(base, TODAY);
      if (!r.ok) expect(r.failures).toEqual([]);
      expect(r.ok).toBe(true);
    });

    it("R9.5: a forbidden word in the pack name is rejected", () => {
      expect(forbiddenItems({ ...base, name: "Illegal fees pack" })).toEqual(["pack.name"]);
    });

    it("R9.5: a forbidden word in a Field description is rejected", () => {
      expect(forbiddenItems(withF0({ description: "Whether the price list is non-compliant" }))).toEqual(["f0.description"]);
    });

    it("R9.5: a forbidden word in a Scope_Question is rejected", () => {
      expect(forbiddenItems(withF0({ confirm: { ...confirm, question: "Does the posting break the law, or is it unlawful?" } }))).toEqual(["f0.confirm.question"]);
    });

    it("R9.5: a forbidden word in a yes statement is rejected", () => {
      expect(forbiddenItems(withF0({ confirm: { ...confirm, yesStatement: "The employer VIOLATES the rule." } }))).toEqual(["f0.confirm.yesStatement"]);
    });

    it("R9.5: a forbidden word in a no statement is rejected", () => {
      expect(forbiddenItems(withF0({ confirm: { ...confirm, noStatement: "The employer never breaks the law." } }))).toEqual(["f0.confirm.noStatement"]);
    });

    it("R9.5: a forbidden word in a Clause Citation is rejected", () => {
      expect(forbiddenItems({ ...base, clauses: [{ ...law, citation: "Unlawful practices, section 1" }] })).toEqual(["law-a.citation"]);
    });

    it("R9.5: a forbidden word in a Remedy recipient is rejected", () => {
      expect(forbiddenItems({ ...base, remedies: [{ ...base.remedies[0]!, recipient: "Office of illegal practices" }] })).toEqual(["remedy-a.recipient"]);
    });

    it("R9.5: a Clause whose Quoted_Text holds \"unlawful\" is accepted", () => {
      const r = validatePack({ ...base, clauses: [{ ...law, quotedText: "It shall be unlawful for an employer to do this." }] }, TODAY);
      if (!r.ok) expect(r.failures).toEqual([]);
      expect(r.ok).toBe(true);
    });
  });

  it("never throws, even on a pack with missing lists", () => {
    const broken = { ...caPayScaleTestPack, clauses: undefined, checks: undefined } as unknown as RulePack;
    expect(() => validatePack(broken, TODAY)).not.toThrow();
    expect(validatePack(broken, TODAY).ok).toBe(false);
  });
});
