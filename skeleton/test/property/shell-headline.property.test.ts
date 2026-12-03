// Spec 03 revision 3, P16: the Headline and the line under it follow the cards shown (R35.1 to R35.3).
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { renderResults } from "../../browser/render.ts";
import type { IsoDate } from "../../src/types.ts";
import { arbAppOrLoaded, arbAppText } from "../arbitraries-shell.ts";
import { all, textOf } from "../unit/view-helpers.ts";

const OTHERS = [["needs_human_review", "needs human review"], ["pass", "pass"], ["not_applicable", "not applicable"]] as const;

describe("P16", () => {
  it("P16: the Headline counts the possible violation cards, and the line under it counts the others", async () => {
    const arb = await arbAppOrLoaded();
    fc.assert(
      fc.property(arb.chain((c) => arbAppText(c).map((text) => ({ c, text }))), ({ c, text }) => {
        const out = runCheckRun(loadShell(c, "2026-12-02" as IsoDate), text);
        if (out.kind !== "results") return;
        const cards = out.screen.sections.flatMap((s) => s.cards);
        const pv = cards.filter((x) => x.verdict === "possible_violation").length;
        const expected = pv > 0 ? `${pv} possible violation` : cards.length > 0 ? "No possible violation found" : "No check could run.";
        const parts = OTHERS.map(([v, name]) => [cards.filter((x) => x.verdict === v).length, name] as const).filter(([n]) => n > 0).map(([n, name]) => `${n} ${name}`);
        const rest = parts.length === 0 ? null : parts.join(", ");
        expect(out.screen.headline.text).toBe(expected);
        expect(out.screen.headline.count).toBe(pv > 0 ? pv : null);
        expect(out.screen.rest).toBe(rest);
        expect(out.screen.summary).toBe([...(pv > 0 ? [expected] : []), ...(rest === null ? [] : [rest])].join(", ") || "No check could run.");

        // Changed in revision 5 (R52.1): the Summary_Line container follows the Results heading.
        const first = renderResults(out).children.find((c) => typeof c !== "string" && c.attrs.id === "summary")!;
        expect(typeof first !== "string" && first.attrs.id).toBe("summary");
        const head = all(first, (n) => n.attrs.class === "headline");
        expect(head).toHaveLength(1);
        expect(textOf(head[0]!)).toBe(expected);
        expect(head[0]!.attrs["data-tone"]).toBe(pv > 0 ? "possible_violation" : cards.length > 0 ? "pass" : "none");
        const count = all(first, (n) => n.attrs.class === "headline-count");
        expect(count.map(textOf)).toEqual(pv > 0 ? [String(pv)] : []);
        expect(all(first, (n) => n.attrs.class === "summary-rest").map(textOf)).toEqual(rest === null ? [] : [rest]);
      }),
    );
  });
});
