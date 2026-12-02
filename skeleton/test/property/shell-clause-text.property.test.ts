// Spec 03 P2: every quoted clause on a card equals the pack text and its saved source.
import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { containsVerbatim } from "../../src/normalize.ts";
import { arbAppText } from "../arbitraries-shell.ts";
import { apps, cardsFor, ROOT } from "../repo/shipped-packs.ts";

const sourceCache = new Map<string, string>();
const source = (p: string) => sourceCache.get(p) ?? (sourceCache.set(p, readFileSync(ROOT + p, "utf8")), sourceCache.get(p)!);

describe("P2", () => {
  it("P2: every quoted clause on a card equals the pack text and its saved source", () => {
    expect(apps.length).toBeGreaterThan(0);
    const clauses = new Map(apps.flatMap((a) => a.packs.flatMap((s) => s.pack.clauses.map((c) => [c.citation, c] as const))));
    fc.assert(
      fc.property(fc.constantFrom(...apps).chain((a) => arbAppText(a).map((text) => ({ a, text }))), ({ a, text }) => {
        if (!/\S/u.test(text)) return;
        for (const card of cardsFor(a, text)) {
          for (const v of [...card.clauses, ...card.guidance]) {
            const c = clauses.get(v.citation)!;
            expect(v.quotedText).toBe(c.quotedText);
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