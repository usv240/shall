// Spec 03 P2: every quoted clause on a card equals the pack text and its saved source.
import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { containsVerbatim } from "../../src/normalize.ts";
import { arbAppText } from "../arbitraries-shell.ts";
import { apps, cardsFor, ROOT } from "../repo/shipped-packs.ts";
import { caLab4323 } from "../../../apps/pay-range/packs/ca-lab-432-3/index.ts";

const sourceCache = new Map<string, string>();
const source = (p: string) => sourceCache.get(p) ?? (sourceCache.set(p, readFileSync(ROOT + p, "utf8")), sourceCache.get(p)!);

describe("P2", () => {
  it("P2: every quoted clause on a card equals the pack text and its saved source", () => {
    expect(apps.length).toBeGreaterThan(0);
    // Two clauses can share a Citation (the 2 FAQ passages of the California pack do), so a card's
    // clause is matched on its Citation and its text together.
    const clauses = apps.flatMap((a) => a.packs.flatMap((s) => s.pack.clauses));
    const clauseOf = (citation: string, quotedText: string) => clauses.filter((c) => c.citation === citation && c.quotedText === quotedText);
    fc.assert(
      fc.property(fc.constantFrom(...apps).chain((a) => arbAppText(a).map((text) => ({ a, text }))), ({ a, text }) => {
        if (!/\S/u.test(text)) return;
        for (const card of cardsFor(a, text)) {
          for (const v of [...card.clauses, ...card.guidance]) {
            const matches = clauseOf(v.citation, v.quotedText);
            expect(matches.length, v.citation).toBeGreaterThan(0);
            const c = matches[0]!;
            const file = source(c.sourcePath);
            expect(containsVerbatim(file, c.quotedText)).toBe(true);
            const date = v.retrieved.replace("Text retrieved ", "");
            expect(file).toMatch(new RegExp(`^Retrieved: ${date}$`, "m"));
            expect(c.sourcePath).toContain(`_${date}.txt`);
            expect(v.source).toBe(`Source file: ${c.sourcePath}`);
          }
        }
      }),
    );
  });
});
describe("P2, kept counterexample", () => {
  it("P2: kept counterexample (seed -1611653928), two guidance clauses with one Citation each show their own text", () => {
    const app = apps.find((a) => a.packs.some((s) => s.pack.id === "ca-lab-432-3"))!;
    const cards = cardsFor(app, ["Company size: 250 employees", "Location: Sacramento, California", "We pay $25 per hour."].join("\n"));
    const shown = cards.flatMap((c) => c.guidance.map((g) => g.quotedText));
    expect(shown).toEqual(caLab4323.clauses.filter((c) => c.kind === "guidance").map((c) => c.quotedText));
  });
});