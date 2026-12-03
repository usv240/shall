// Spec 03 revision 5, P20: next steps quote the law (R51).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { AppConfig } from "../../browser/app-config.ts";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { renderResults } from "../../browser/render.ts";
import type { IsoDate } from "../../src/types.ts";
import { loadApps } from "../apps.ts";
import { arbAppOrLoaded, arbAppText } from "../arbitraries-shell.ts";
import { all, textOf } from "../unit/view-helpers.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));

/** Each App's Next_Steps, with a Next_Step for the first Check of each generated config so the card side is not vacuous. */
const withStep = (c: AppConfig): AppConfig => {
  if (c.nextSteps.length > 0) return c;
  const check = c.packs[0].pack.checks![0]!;
  const clause = c.packs[0].pack.clauses.find((x) => x.kind === "law" && check.implements.includes(x.id))!;
  return { ...c, nextSteps: [{ checkId: check.id, text: "You can ask the business for this item.", quote: clause.quotedText.slice(0, 8) }] };
};

describe("P20", () => {
  it("P20: next steps quote the law", async () => {
    // Every App's Next_Steps name a Check and quote, word for word, a law Clause it implements, as saved in docs/sources/.
    const apps = await loadApps(ROOT);
    for (const a of apps) {
      for (const s of a.nextSteps) {
        const pack = a.packs.find(({ pack }) => (pack.checks ?? []).some((k) => k.id === s.checkId))?.pack;
        expect(pack, s.checkId).toBeDefined();
        const check = pack!.checks!.find((k) => k.id === s.checkId)!;
        const clauses = pack!.clauses.filter((x) => x.kind === "law" && check.implements.includes(x.id) && x.quotedText.includes(s.quote));
        expect(clauses.length, s.quote).toBeGreaterThan(0);
        for (const x of clauses) expect(readFileSync(ROOT + x.sourcePath, "utf8").replace(/\s+/g, " ")).toContain(s.quote.replace(/\s+/g, " "));
      }
    }
    const arb = (await arbAppOrLoaded()).map(withStep);
    fc.assert(
      fc.property(arb.chain((c) => arbAppText(c).map((text) => ({ c, text }))), ({ c, text }) => {
        const out = runCheckRun(loadShell(c, "2026-12-03" as IsoDate), text);
        if (out.kind !== "results") return;
        const tree = renderResults(out);
        const byCard = new Map(all(tree, (n) => n.attrs.class === "card").map((n) => [n.attrs.id!, n]));
        for (const s of out.screen.sections) {
          for (const card of s.cards) {
            const step = c.nextSteps.find((x) => x.checkId === card.checkId);
            const shown = all(byCard.get(`card-${card.number}`)!, (n) => n.attrs.class === "next-step");
            const want = card.verdict === "possible_violation" && step !== undefined;
            expect(shown.length, `${card.checkId} ${card.verdict}`).toBe(want ? 1 : 0);
            if (want) {
              const q = all(shown[0]!, (n) => n.tag === "blockquote")[0]!;
              expect(q.attrs["data-quote"]).toBe("law-excerpt");
              expect(textOf(q)).toBe(step.quote);
              expect(card.clauses.some((x) => x.quotedText.includes(step.quote))).toBe(true);
            }
          }
        }
      }),
    );
  });
});
