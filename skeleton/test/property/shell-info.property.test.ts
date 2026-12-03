// Spec 03 revision 4, P18: Info_Buttons add help and no words (R41.1, R41.2, R41.6, R41.7).
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { infoTextProblem } from "../../browser/app-config.ts";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { renderDocument } from "../../browser/document-view.ts";
import { renderPage, renderResults } from "../../browser/render.ts";
import { INFO, READING_INFO, VERDICT_INFO } from "../../browser/shell-text.ts";
import { el, type ViewNode } from "../../browser/view.ts";
import { VERDICT_LINE } from "../../src/reasons.ts";
import type { IsoDate } from "../../src/types.ts";
import { arbAppOrLoaded, arbAppText } from "../arbitraries-shell.ts";
import { all, byTag, hasInfoAt, infoButtons, textOf, walk, withoutInfo } from "../unit/view-helpers.ts";

const SHELL_TEXTS = new Set([...Object.values(INFO).map((x) => x.text), ...Object.values(VERDICT_INFO), ...Object.values(READING_INFO)]);
const cls = (root: ViewNode, k: string) => all(root, (n) => (n.attrs.class ?? "").split(" ").includes(k));

describe("P18", () => {
  it("P18: info buttons add help and no words", async () => {
    const arb = await arbAppOrLoaded();
    fc.assert(
      fc.property(arb.chain((c) => arbAppText(c).map((text) => ({ c, text }))), ({ c, text }) => {
        const state = loadShell(c, "2026-12-03" as IsoDate);
        const out = runCheckRun(state, text);
        const results = renderResults(out);
        const doc = out.kind === "results" ? renderDocument(out.screen, text) : el("div", {});
        const page = renderPage(c, state);
        // Revision 5 (D37): the Lead's Info_Text is an App text too.
        const own = new Set([...SHELL_TEXTS, ...c.infoTerms.map((t) => t.text), ...(c.feature.kind === "lead" ? [c.feature.info] : [])]);
        for (const tree of [page, results, doc]) {
          walk(tree, (n) => expect(n.attrs.title).toBeUndefined());
          for (const b of infoButtons(tree)) {
            expect(b.attrs).toMatchObject({ type: "button" });
            expect(b.attrs["aria-label"]).toMatch(/^About \S/);
            expect(b.children).toEqual([]);
            expect(own.has(b.attrs["data-info"]!), b.attrs["data-info"]).toBe(true);
            expect(infoTextProblem(b.attrs["data-info"]!)).toBeNull();
          }
          // The buttons add no words: the text is the same with them removed.
          expect(textOf(withoutInfo(tree))).toBe(textOf(tree));
        }
        if (out.kind !== "results") return;
        for (const k of ["headline", "disclaimer", "card-number", "verdict", "required", "label", "citation", "meta", "absent"]) {
          for (const p of cls(results, k)) expect(hasInfoAt(results, p), `${k}: ${textOf(p)}`).toBe(true);
        }
        for (const h of [...byTag(results, "h2"), ...byTag(results, "h3"), ...byTag(results, "h4"), ...byTag(doc, "h2")]) expect(hasInfoAt(results, h) || hasInfoAt(doc, h), textOf(h)).toBe(true);
        for (const v of cls(results, "verdict")) {
          const verdict = (Object.keys(VERDICT_LINE) as (keyof typeof VERDICT_LINE)[]).find((k) => VERDICT_LINE[k] === textOf(v))!;
          expect(infoButtons(v)[0]?.attrs["data-info"]).toBe(VERDICT_INFO[verdict]);
        }
      }),
    );
  });
});
