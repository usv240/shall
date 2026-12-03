// Spec 03 revision 5, P21: most serious first (R52.2).
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { VERDICT_RANK } from "../../browser/cards.ts";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import type { IsoDate } from "../../src/types.ts";
import { arbAppOrLoaded, arbAppText } from "../arbitraries-shell.ts";

describe("P21", () => {
  it("P21: most serious first", async () => {
    const arb = await arbAppOrLoaded();
    fc.assert(
      fc.property(arb.chain((c) => arbAppText(c).map((text) => ({ c, text }))), ({ c, text }) => {
        const out = runCheckRun(loadShell(c, "2026-12-03" as IsoDate), text);
        if (out.kind !== "results") return;
        const s = out.screen.sections;
        // Error sections rank after every verdict.
        const rank = (x: (typeof s)[number]) => (x.error !== null ? 4 : Math.min(4, ...x.cards.map((k) => VERDICT_RANK[k.verdict])));
        const order = c.packs.map(({ pack }) => pack.id);
        for (let i = 1; i < s.length; i++) {
          expect(rank(s[i]!)).toBeGreaterThanOrEqual(rank(s[i - 1]!));
          if (rank(s[i]!) === rank(s[i - 1]!)) expect(order.indexOf(s[i]!.packId)).toBeGreaterThan(order.indexOf(s[i - 1]!.packId));
        }
        expect(s.map((x) => x.packId).sort()).toEqual([...order].sort());
        const numbers = s.flatMap((x) => x.cards.map((k) => k.number));
        expect(numbers).toEqual(numbers.map((_, i) => i + 1));
      }),
    );
  });
});
