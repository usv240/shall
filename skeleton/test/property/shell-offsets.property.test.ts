// Spec 03 P4: found words sit at their offsets. Task 4 adds the Field part; task 6 adds the card part.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { extractFields } from "../../src/extract/extract.ts";
import { arbPackText, arbShippedOrPlanned } from "../arbitraries-shell.ts";

describe("P4", () => {
  it("P4 (Field part): every found Field's passage text equals the text sliced at its offsets", async () => {
    const arb = await arbShippedOrPlanned();
    fc.assert(
      fc.property(arb.chain((s) => arbPackText(s).map((text) => ({ s, text }))), ({ s, text }) => {
        const ex = extractFields({ origin: "pasted_text", text }, s.pack, s.plan);
        for (const st of Object.values(ex)) {
          if (st.status !== "found") continue;
          expect(st.passage.start).toBeLessThan(st.passage.end);
          expect(st.passage.text).toBe(text.slice(st.passage.start, st.passage.end));
        }
      }),
    );
  });
});
// Task 6: the card part.
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { arbAppOrLoaded, arbAppText } from "../arbitraries-shell.ts";

describe("P4, cards", () => {
  it("P4 (card part): every passage on a card equals the paste sliced at its offsets", async () => {
    const arb = await arbAppOrLoaded();
    fc.assert(
      fc.property(arb.chain((c) => arbAppText(c).map((text) => ({ c, text }))), ({ c, text }) => {
        const out = runCheckRun(loadShell(c, "2026-12-01" as import("../../src/types.ts").IsoDate), text);
        if (out.kind !== "results") return;
        for (const s of out.screen.sections) for (const card of s.cards) for (const e of card.evidence) if (e.kind === "passage") expect(e.text).toBe(text.slice(e.start, e.end));
      }),
    );
  });
});