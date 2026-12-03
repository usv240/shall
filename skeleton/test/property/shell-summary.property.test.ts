// Spec 03 revision 2, P14: the Summary_Line gives the verdict counts in the order of D5.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { renderResults } from "../../browser/render.ts";
import type { IsoDate } from "../../src/types.ts";
import { arbAppOrLoaded, arbAppText } from "../arbitraries-shell.ts";

const ORDER = [["possible_violation", "possible violation"], ["needs_human_review", "needs human review"], ["pass", "pass"], ["not_applicable", "not applicable"]] as const;

describe("P14", () => {
  it("P14: the Summary_Line counts each verdict's cards, in the order of D5", async () => {
    const arb = await arbAppOrLoaded();
    fc.assert(
      fc.property(arb.chain((c) => arbAppText(c).map((text) => ({ c, text }))), ({ c, text }) => {
        const out = runCheckRun(loadShell(c, "2026-12-02" as IsoDate), text);
        if (out.kind !== "results") return;
        const cards = out.screen.sections.flatMap((s) => s.cards);
        const parts = ORDER.map(([v, name]) => [cards.filter((x) => x.verdict === v).length, name] as const).filter(([n]) => n > 0).map(([n, name]) => `${n} ${name}`);
        const expected = parts.length === 0 ? "No check could run." : parts.join(", ");
        expect(out.screen.summary).toBe(expected);
        // Changed in revision 5 (R52.1): the Summary_Line container follows the Results heading.
        const first = renderResults(out).children.find((c) => typeof c !== "string" && c.attrs.id === "summary")!;
        expect(typeof first !== "string" && first.attrs.id).toBe("summary");
        // Revision 3 (R35): the container shows the Headline and the line under it; P16 checks their text.
      }),
    );
  });
});