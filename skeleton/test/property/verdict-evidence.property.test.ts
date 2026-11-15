import fc from "fast-check";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadPacksForTests } from "../../repo-check/registry.ts";
import { runPack } from "../../src/engine.ts";
import { inlineRunner } from "../../src/runner.ts";
import type { CheckResult } from "../../src/types.ts";
import { arbEngineCase, arbRealCase, mustValidate, runCase } from "../arbitraries.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const realPacks = (await loadPacksForTests(ROOT)).map(mustValidate);

function expectEvidence(r: CheckResult): void {
  const passages = r.evidence.filter((e) => e.type === "passage").length;
  const absences = r.evidence.filter((e) => e.type === "absence").length;
  if (r.verdict === "pass" || r.verdict === "possible_violation") expect(passages + absences).toBeGreaterThan(0);
  if (r.verdict === "not_applicable") expect(passages + r.confirmations.filter((x) => x.answer === "no").length).toBeGreaterThan(0);
}

describe("P5: no verdict without evidence", () => {
  it("P5: Pass and Possible_Violation carry an accepted passage or absence; Not_Applicable carries a passage or a no", () => {
    fc.assert(fc.property(arbEngineCase, (c) => runCase(c).results.forEach(expectEvidence)));
  });

  it("P5: the same holds for the real Checks of every registered pack", () => {
    for (const pack of realPacks) {
      fc.assert(
        fc.property(arbRealCase(pack), ({ doc, extraction }) => {
          const r = runPack(pack, doc, extraction, { mode: "person", runner: inlineRunner() });
          expect(r.ok).toBe(true);
          if (r.ok) r.report.results.forEach(expectEvidence);
        }),
      );
    }
  });
});
