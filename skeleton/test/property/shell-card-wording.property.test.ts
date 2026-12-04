// Spec 03 P6: every Card_Reading and Verdict_Label follows D2.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import type { VerdictCardView } from "../../browser/cards.ts";
import { VERDICT_LINE } from "../../src/reasons.ts";
import type { IsoDate } from "../../src/types.ts";
import { arbAppOrLoaded, arbAppText } from "../arbitraries-shell.ts";

/** D2, written from the table in requirements.md. */
function oracle(c: VerdictCardView): string {
  const passage = c.evidence.some((e) => e.kind === "passage");
  const absent = c.evidence.some((e) => e.kind === "absent");
  if (c.verdict === "pass") return passage ? "Found" : "See the clause";
  if (c.verdict === "possible_violation") return absent ? "Missing" : "See the clause";
  if (c.verdict === "needs_human_review") return "Needs a look";
  return "Does not apply";
}

describe("P6", () => {
  it("P6: every Card_Reading and Verdict_Label follows D2", async () => {
    const arb = await arbAppOrLoaded();
    fc.assert(
      fc.property(arb.chain((c) => arbAppText(c).map((text) => ({ c, text }))), ({ c, text }) => {
        const out = runCheckRun(loadShell(c, "2026-12-01" as IsoDate), text);
        if (out.kind !== "results") return;
        for (const card of out.screen.sections.flatMap((s) => s.cards)) {
          expect(card.reading).toBe(oracle(card));
          expect(card.verdictLabel).toBe(VERDICT_LINE[card.verdict]);
          if (card.reading === "Missing") expect(card.verdict).toBe("possible_violation");
          if (card.verdict === "possible_violation") {
            expect(card.clauses.length).toBeGreaterThan(0);
            for (const cl of card.clauses) expect(cl.quotedText !== "" && cl.citation !== "").toBe(true);
            expect(card.evidence.length).toBeGreaterThan(0);
          }
        }
      }),
    );
  });
});