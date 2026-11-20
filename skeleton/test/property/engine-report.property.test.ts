import fc from "fast-check";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadPacksForTests } from "../../repo-check/registry.ts";
import { runPack } from "../../src/engine.ts";
import { inlineRunner } from "../../src/runner.ts";
import { arbEngineCase, arbRealCase, mustValidate, proposalIsValid, runCase } from "../arbitraries.ts";

const VERDICTS = ["pass", "possible_violation", "needs_human_review", "not_applicable"];
const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const realPacks = (await loadPacksForTests(ROOT)).map(mustValidate);

describe("P1: one verdict per check", () => {
  it("P1: a Report has one result per Check, in declared order, each with one of the four verdicts", () => {
    fc.assert(
      fc.property(arbEngineCase, (c) => {
        const report = runCase(c);
        expect(report.packId).toBe(c.pack.id);
        expect(report.packVersion).toBe(c.pack.version);
        expect(report.results.map((r) => r.checkId)).toEqual(c.pack.checks.map((ch) => ch.id));
        for (const r of report.results) expect(VERDICTS).toContain(r.verdict);
      }),
    );
  });

  it("P1: the same holds for the real Checks of every registered pack", () => {
    expect(realPacks.length).toBeGreaterThan(0);
    for (const pack of realPacks) {
      fc.assert(
        fc.property(arbRealCase(pack), ({ doc, extraction }) => {
          const r = runPack(pack, doc, extraction, { mode: "person", runner: inlineRunner() });
          expect(r.ok).toBe(true);
          if (r.ok) {
            expect(r.report.results.map((x) => x.checkId)).toEqual(pack.checks.map((ch) => ch.id));
            for (const x of r.report.results) expect(VERDICTS).toContain(x.verdict);
          }
        }),
      );
    }
  });
});

describe("generator coverage", () => {
  it("generated cases reach every verdict, so P2, P5 and P8 are not vacuous", () => {
    const seen = new Map<string, number>();
    for (const c of fc.sample(arbEngineCase, { numRuns: 2000, seed: 42 })) {
      for (const r of runCase(c).results) seen.set(r.verdict, (seen.get(r.verdict) ?? 0) + 1);
    }
    for (const v of VERDICTS) expect(seen.get(v) ?? 0, v).toBeGreaterThan(5);
    // It draws 2,000 samples synchronously and takes about 5 s in a full run.
  }, 30_000);
});

describe("P12 (Check error part): a failing Check gives check_error and the others still run", () => {
  it("P12: a Check that throws, returns late or proposes badly gets exactly check_error; every other Check still has its result", () => {
    fc.assert(
      fc.property(arbEngineCase, (c) => {
        const report = runCase(c);
        c.pack.checks.forEach((check, i) => {
          const outcome = c.outcomes.get(check.id)!;
          const result = report.results[i]!;
          const shouldError = !outcome.ok || !proposalIsValid(c.pack, check, outcome.proposal);
          if (shouldError) {
            expect(result.verdict).toBe("needs_human_review");
            // check_error, plus only the Document-level OCR reason of R7.9 when it applies.
            expect(result.reasons).toContainEqual({ code: "check_error" });
            for (const r of result.reasons) expect([{ code: "check_error" }, { code: "low_ocr_confidence" }]).toContainEqual(r);
          } else {
            expect(result.reasons.map((x) => x.code)).not.toContain("check_error");
          }
        });
      }),
    );
  });
});
