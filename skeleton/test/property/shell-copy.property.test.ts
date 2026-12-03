// Spec 03 P7: no accusing word, dash, emoji or exclamation mark in Shell copy.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { appWords, type AppConfig } from "../../browser/app-config.ts";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { renderPage, renderResults } from "../../browser/render.ts";
import * as TEXT from "../../browser/shell-text.ts";
import { el } from "../../browser/view.ts";
import { containsForbiddenWord } from "../../src/words.ts";
import type { IsoDate } from "../../src/types.ts";
import { arbAppOrLoaded, arbAppText } from "../arbitraries-shell.ts";
import { texts } from "../unit/view-helpers.ts";

const BAD = /[\u2013\u2014\u2212!]|\p{Extended_Pictographic}/u;
function copyProblem(s: string): string | null {
  if (containsForbiddenWord(s)) return "forbidden word";
  if (BAD.test(s)) return "dash, emoji or exclamation mark";
  for (const m of s.matchAll(/violation/gi)) if (s.slice(Math.max(0, m.index - 9), m.index).toLowerCase() !== "possible ") return "violation";
  return null;
}
// Revision 5: every App word of the App_Config (R48.3, R49.1).
const configText = (c: AppConfig) => appWords(c);
const shellText = Object.values(TEXT).flatMap((v) => (typeof v === "string" ? [v] : typeof v === "object" && v !== null ? Object.values(v).filter((x): x is string => typeof x === "string") : []));

describe("P7", () => {
  it("P7: no accusing word, dash, emoji or exclamation mark in Shell copy", async () => {
    for (const s of shellText) expect(copyProblem(s), s).toBeNull();
    const arb = await arbAppOrLoaded();
    fc.assert(
      fc.property(arb.chain((c) => arbAppText(c).map((text) => ({ c, text }))), ({ c, text }) => {
        for (const s of configText(c)) expect(copyProblem(s), s).toBeNull();
        const state = loadShell(c, "2026-12-01" as IsoDate);
        const tree = el("div", {}, renderPage(c, state), renderResults(runCheckRun(state, text)));
        for (const t of texts(tree)) {
          if (t.ancestors.some((a) => a.tag === "blockquote" && a.attrs["data-quote"] !== undefined)) continue;
          expect(copyProblem(t.text), t.text).toBeNull();
        }
      }),
    );
  });
});