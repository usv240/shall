import { describe, expect, expectTypeOf, it } from "vitest";
import type { IsoDate, RulePack, ValidatedPack } from "../../src/types.ts";
import { validatePack } from "../../src/validator.ts";
import { TODAY, makeClause } from "../arbitraries.ts";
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

  it("never throws, even on a pack with missing lists", () => {
    const broken = { ...caPayScaleTestPack, clauses: undefined, checks: undefined } as unknown as RulePack;
    expect(() => validatePack(broken, TODAY)).not.toThrow();
    expect(validatePack(broken, TODAY).ok).toBe(false);
  });
});
