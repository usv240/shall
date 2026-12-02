// Spec 03 P3: unrelated text around the paste changes no verdict or reading.
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun, type CheckOutcome } from "../../browser/check-run.ts";
import { checkExtractionPlan } from "../../src/extract/plan.ts";
import { PERIOD_PHRASES } from "../../src/extract/period.ts";
import { MAX_DOCUMENT_CHARS, type IsoDate } from "../../src/types.ts";
import { loadShippedPacks } from "../apps.ts";
import { arbAppOrLoaded, arbAppText, arbUnrelatedText } from "../arbitraries-shell.ts";

const TODAY = "2026-12-01" as IsoDate;
const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const verdicts = (o: CheckOutcome) => (o.kind === "results" ? o.screen.sections.map((s) => s.cards.map((c) => [c.checkId, c.verdict, c.reading])) : o.text);

describe("P3", () => {
  it("P3: unrelated text around the paste changes no verdict or reading", async () => {
    const arb = await arbAppOrLoaded();
    fc.assert(
      fc.property(
        arb.chain((c) => fc.tuple(fc.constant(c), arbAppText(c), arbUnrelatedText, arbUnrelatedText)),
        ([c, d, u, v]) => {
          fc.pre(/\S/u.test(d));
          const padded = `${u}\n${d}\n${v}`;
          fc.pre(padded.length <= MAX_DOCUMENT_CHARS);
          const state = loadShell(c, TODAY);
          expect(verdicts(runCheckRun(state, padded))).toEqual(verdicts(runCheckRun(state, d)));
        },
      ),
    );
  });
  it("P3: no Quote_Form, Label, Period_Phrase or Absence_Search_Term holds an unrelated character", async () => {
    for (const s of await loadShippedPacks(ROOT)) expect(checkExtractionPlan(s.pack, s.plan).filter((p) => p.code === "unrelated_character")).toEqual([]);
    for (const [phrase] of PERIOD_PHRASES) expect(/[#*~^|=_]/.test(phrase), phrase).toBe(false);
  });
});