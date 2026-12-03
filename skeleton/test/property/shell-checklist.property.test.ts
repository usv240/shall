// Spec 03 revision 5, P22: the Checklist becomes the results (R50.1).
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { renderChecklist } from "../../browser/render.ts";
import type { IsoDate } from "../../src/types.ts";
import { arbAppOrLoaded, arbAppText } from "../arbitraries-shell.ts";
import { all, byTag, textOf } from "../unit/view-helpers.ts";

describe("P22", () => {
  it("P22: the checklist becomes the results", async () => {
    const arb = await arbAppOrLoaded();
    fc.assert(
      fc.property(arb.chain((c) => arbAppText(c).map((text) => ({ c, text }))), ({ c, text }) => {
        const list = renderChecklist(c);
        const items = byTag(list, "li");
        // One item per Check, in pack order and then Check order.
        expect(items.map((li) => li.attrs["data-check"])).toEqual(c.packs.flatMap(({ pack }) => (pack.checks ?? []).map((k) => k.id)));
        const item = new Map(all(list, (n) => n.tag === "ol").flatMap((ol) => byTag(ol, "li").map((li) => [`${ol.attrs["data-pack"]} ${li.attrs["data-check"]}`, textOf(all(li, (n) => n.attrs.class === "law-words")[0]!)] as const)));
        const out = runCheckRun(loadShell(c, "2026-12-03" as IsoDate), text);
        if (out.kind !== "results") return;
        for (const s of out.screen.sections) for (const card of s.cards) expect(card.required, card.checkId).toBe(item.get(`${s.packId} ${card.checkId}`));
      }),
    );
  });
});
