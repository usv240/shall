// Spec 03 P11: the results screen holds the disclaimer once, before the first pack.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { renderResults } from "../../browser/render.ts";
import { DISCLAIMER } from "../../browser/shell-text.ts";
import { toHtml } from "../../browser/view.ts";
import type { IsoDate } from "../../src/types.ts";
import { arbAppOrLoaded, arbAppText } from "../arbitraries-shell.ts";

describe("P11", () => {
  it("P11: the results screen holds the disclaimer once, before the first pack", async () => {
    const arb = await arbAppOrLoaded();
    fc.assert(
      fc.property(arb.chain((c) => arbAppText(c).map((text) => ({ c, text }))), ({ c, text }) => {
        const out = runCheckRun(loadShell(c, "2026-12-01" as IsoDate), text);
        if (out.kind !== "results") return;
        const html = toHtml(renderResults(out));
        const at = html.indexOf(DISCLAIMER);
        expect(at).toBeGreaterThanOrEqual(0);
        expect(html.indexOf(DISCLAIMER, at + 1)).toBe(-1);
        expect(at).toBeLessThan(html.indexOf("<h3"));
      }),
    );
  });
});