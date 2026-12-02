// Spec 03 P1: a Check_Run makes no network or storage call.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { renderPage, renderResults } from "../../browser/render.ts";
import { toHtml } from "../../browser/view.ts";
import type { IsoDate } from "../../src/types.ts";
import { arbAppOrLoaded, arbAppText } from "../arbitraries-shell.ts";
import { installGlobalSpies } from "../setup/global-spies.ts";

describe("P1", () => {
  it("P1: a Check_Run makes no network or storage call", async () => {
    const arb = await arbAppOrLoaded();
    fc.assert(
      fc.property(arb.chain((c) => arbAppText(c).map((text) => ({ c, text }))), ({ c, text }) => {
        const spies = installGlobalSpies();
        try {
          const state = loadShell(c, "2026-12-01" as IsoDate);
          toHtml(renderPage(c, state));
          toHtml(renderResults(runCheckRun(state, text)));
        } finally {
          spies.restore();
        }
        expect(spies.calls).toEqual([]);
      }),
    );
  });
});