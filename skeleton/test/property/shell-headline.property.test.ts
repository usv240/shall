// Spec 03 revision 3, P16: the Headline and the line under it follow the cards shown (R35.1 to R35.3), as spec 08 R5
// revises them: with no possible violation, the cards a person must look at lead, and the pass tone needs every card settled.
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
        const cared = cards.filter((x) => x.verdict === "pass" && x.care !== null).length;
        const look = cards.filter((x) => x.verdict === "needs_human_review").length + cared;
        const anyPass = cards.some((x) => x.verdict === "pass");
        const expected = pv > 0 ? `${pv} possible violation` : look > 0 ? (look === 1 ? "1 needs a person to look" : `${look} need a person to look`) : cards.length > 0 ? "No possible violation found" : "No check could run.";
        const tone = pv > 0 ? "possible_violation" : look > 0 ? "review" : anyPass ? "pass" : "none";
        const parts = OTHERS.map(([v, name]) => [cards.filter((x) => x.verdict === v).length, name] as const).filter(([n]) => n > 0).map(([n, name]) => `${n} ${name}`);
        const counts = parts.length === 0 ? null : parts.join(", ");
        const careText = cared === 0 ? "" : cared === 1 ? "1 pass card asks you to check one thing yourself." : `${cared} of the pass cards ask you to check one thing yourself.`;
        const rest = cared === 0 ? counts : `${counts}. ${careText}`;
        expect(out.screen.headline.text).toBe(expected);
        expect(out.screen.headline.tone).toBe(tone);
        expect(out.screen.headline.count).toBe(pv > 0 ? pv : look > 0 ? look : null);
        expect(out.screen.rest).toBe(rest);
        const pvLine = pv > 0 ? [`${pv} possible violation`] : [];
        expect(out.screen.summary).toBe([...pvLine, ...(counts === null ? [] : [counts])].join(", ") || "No check could run.");

        // Changed in revision 5 (R52.1): the Summary_Line container follows the Results heading.
        const first = renderResults(out).children.find((c) => typeof c !== "string" && c.attrs.id === "summary")!;
        expect(typeof first !== "string" && first.attrs.id).toBe("summary");
        const head = all(first, (n) => n.attrs.class === "headline");
        expect(head).toHaveLength(1);
        expect(textOf(head[0]!)).toBe(expected);
        expect(head[0]!.attrs["data-tone"]).toBe(tone);
        const count = all(first, (n) => n.attrs.class === "headline-count");
        expect(count.map(textOf)).toEqual(pv > 0 ? [String(pv)] : look > 0 ? [String(look)] : []);
        expect(all(first, (n) => n.attrs.class === "headline-sub").map(textOf)).toEqual(pv === 0 && look > 0 ? ["No possible violation found"] : []);
        expect(all(first, (n) => n.attrs.class === "summary-rest").map(textOf)).toEqual(rest === null ? [] : [rest]);
      }),
    );
  });
});
