// Spec 08 properties P1, P2 and P3: the Headline never reassures while a person must look (R5), the Care_Rules and the
// Word_Check change no verdict (R6.2, R13.3), and the Word_Check shows exact words only (R13.2).
//
// | Property | Test |
// |---|---|
// | P1 | "P1 (spec 08): ..." |
// | P2 | "P2 (spec 08): ..." |
// | P3 | "P3 (spec 08): ..." |
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { headlineOf } from "../../browser/cards.ts";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { wordCheck } from "../../browser/word-check.ts";
import type { IsoDate, Verdict } from "../../src/types.ts";
import { loadApps } from "../apps.ts";
import { arbAppText } from "../arbitraries-shell.ts";
import { ROOT } from "../repo/shipped-packs.ts";

const apps = await loadApps(ROOT);
const VERDICTS: Verdict[] = ["possible_violation", "needs_human_review", "pass", "not_applicable"];
const arbCard = fc.record({ verdict: fc.constantFrom(...VERDICTS), care: fc.option(fc.constant("Look at this."), { nil: null }) }).map((c) => ({ verdict: c.verdict, care: c.verdict === "pass" ? c.care : null }));

describe("Spec 08: an honest summary", () => {
  it("P1 (spec 08): the Headline is in the pass tone only when every card is settled, one passes and none asks the person to look", () => {
    fc.assert(
      fc.property(fc.array(arbCard, { maxLength: 8 }), (cards) => {
        const { headline } = headlineOf(cards);
        const settled = cards.every((c) => c.verdict === "pass" || c.verdict === "not_applicable");
        const pass = cards.some((c) => c.verdict === "pass");
        const cared = cards.some((c) => c.care !== null);
        expect(headline.tone === "pass").toBe(settled && pass && !cared);
        expect(headline.tone === "possible_violation").toBe(cards.some((c) => c.verdict === "possible_violation"));
        if (headline.tone === "review") {
          expect(headline.sub).toBe("No possible violation found");
          expect(headline.count).toBe(cards.filter((c) => c.verdict === "needs_human_review" || c.care !== null).length);
        }
      }),
    );
  });

  it("P2 (spec 08): for any text on either App, the verdicts, reasons and evidence are the same with and without the Care_Rules and the Word_Check", () => {
    for (const app of apps) {
      const bare = { ...app, careRules: [] };
      const withCare = loadShell(app, "2026-12-03" as IsoDate);
      const without = loadShell(bare, "2026-12-03" as IsoDate);
      fc.assert(
        fc.property(arbAppText(app), (text) => {
          const a = runCheckRun(withCare, text);
          const b = runCheckRun(without, text);
          if (a.kind !== "results" || b.kind !== "results") {
            expect(a).toEqual(b);
            return;
          }
          const strip = (s: typeof a.screen) => s.sections.map((x) => x.cards.map((c) => ({ id: c.checkId, verdict: c.verdict, reason: c.reason, evidence: c.evidence, reviewLines: c.reviewLines })));
          expect(strip(a.screen)).toEqual(strip(b.screen));
          expect(a.screen.summary).toBe(b.screen.summary);
          // The Word_Check is display only: removing it changes no card either.
          const noWords = a.screen.sections.map((x) => x.cards.map((c) => ({ ...c, wordCheck: null, care: null })));
          expect(noWords).toEqual(b.screen.sections.map((x) => x.cards.map((c) => ({ ...c, wordCheck: null, care: null }))));
        }),
      );
    }
  });

  it("P3 (spec 08): a Word_Check's document words are exactly the text between its offsets, its law words are exactly the statement, and the shared words appear in both in order", () => {
    const word = fc.stringMatching(/^[A-Za-z]{1,7}[.,]?$/);
    const arbCase = fc.record({ law: fc.array(word, { minLength: 2, maxLength: 12 }), edits: fc.array(fc.tuple(fc.nat(), word), { maxLength: 4 }), before: fc.array(word, { maxLength: 6 }), after: fc.array(word, { maxLength: 6 }), sep: fc.constantFrom(" ", "\n", "  ") });
    fc.assert(
      fc.property(arbCase, ({ law, edits, before, after, sep }) => {
        const statement = law.join(" ");
        const changed = [...law];
        for (const [i, w] of edits) changed[i % changed.length] = w;
        const text = [...before, ...changed, ...after].join(sep);
        const w = wordCheck(statement, text);
        if (w === null) return;
        expect(w.doc.map((s) => s.text).join("")).toBe(text.slice(w.start, w.end));
        expect(w.law.map((s) => s.text).join("")).toBe(statement);
        expect(w.shared * 2).toBeGreaterThanOrEqual(w.words);
        const norm = (s: string) => s.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
        const sharedLaw = w.law.filter((s) => !s.mark && /\S/u.test(s.text)).map((s) => norm(s.text)).filter((s) => s !== "");
        const sharedDoc = w.doc.filter((s) => !s.mark && /\S/u.test(s.text)).map((s) => norm(s.text)).filter((s) => s !== "");
        expect(sharedLaw).toEqual(sharedDoc);
        expect(sharedLaw.length).toBe(w.shared);
      }),
    );
  });

  it("R13.1: a statement with one word changed gets a Word_Check that marks that word; unrelated text gets none", () => {
    const law = "Except in certain special cases, embalming is not required by law.";
    const w = wordCheck(law, "Price list\nExcept in some special cases, embalming is not required by law.\nEmbalming: $795")!;
    expect(w.law.filter((s) => s.mark).map((s) => s.text)).toEqual(["certain"]);
    expect(w.doc.filter((s) => s.mark).map((s) => s.text)).toEqual(["some"]);
    expect(w.shared).toBe(10);
    expect(wordCheck(law, "Basic services: $2,195\nTransfer of remains: $395")).toBeNull();
  });
});
