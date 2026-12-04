// Spec 03 P10: an unsure Field gives Needs a look with its reason line.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildResultsScreen, reasonLine } from "../../browser/cards.ts";
import { runPack } from "../../src/engine.ts";
import { extractFields } from "../../src/extract/extract.ts";
import type { Document } from "../../src/types.ts";
import { arbPackText, arbShippedOrPlanned } from "../arbitraries-shell.ts";
import { mustValidate } from "../arbitraries.ts";

describe("P10", () => {
  it("P10: an unsure Field gives Needs a look with its reason line", async () => {
    const arb = await arbShippedOrPlanned();
    fc.assert(
      fc.property(arb.chain((s) => arbPackText(s).map((text) => ({ s, text }))), ({ s, text }) => {
        const doc: Document = { origin: "pasted_text", text };
        const ex = extractFields(doc, s.pack, s.plan);
        const screen = buildResultsScreen([{ pack: s.pack, run: runPack(mustValidate(s.pack), doc, ex, { mode: "person" }) }], text);
        const cards = new Map(screen.sections[0]!.cards.map((c) => [c.checkId, c]));
        for (const check of s.pack.checks) {
          const unsure = check.reads.filter((id) => ex[id]?.status === "unsure");
          if (unsure.length === 0) continue;
          const card = cards.get(check.id)!;
          expect(card.reading).toBe("Needs a look");
          expect(card.verdictLabel).toBe("Needs human review");
          for (const id of unsure) expect(card.reviewLines).toContain(reasonLine({ code: "unsure_field", field: id }, s.pack));
        }
      }),
    );
  });
});