// Spec 03 P8: the extractor fills only what the text proves.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { absenceSearchFindsIn } from "../../src/absence.ts";
import { runPack } from "../../src/engine.ts";
import { checkPassage } from "../../src/evidence.ts";
import { extractFields } from "../../src/extract/extract.ts";
import { passageNumbers } from "../../src/intake/passage-number.ts";
import { fitsShape } from "../../src/intake/value-shapes.ts";
import { foldForSearch } from "../../src/normalize.ts";
import type { Document } from "../../src/types.ts";
import { arbShippedOrPlanned, arbPackText } from "../arbitraries-shell.ts";
import { mustValidate } from "../arbitraries.ts";

function numbersOf(type: string, v: unknown): number[] {
  if (type === "number") return [v as number];
  if (type === "money") return [(v as { amount: number }).amount];
  if (type === "money_range") return [(v as { min: { amount: number } }).min.amount, (v as { max: { amount: number } }).max.amount];
  return [];
}

describe("P8", () => {
  it("P8: the extractor fills only what the text proves", async () => {
    const arb = await arbShippedOrPlanned();
    fc.assert(
      fc.property(arb.chain((s) => arbPackText(s).map((text) => ({ s, text }))), ({ s, text }) => {
        const doc: Document = { origin: "pasted_text", text };
        const ex = extractFields(doc, s.pack, s.plan);
        const folded = foldForSearch(text);
        for (const f of s.pack.fields) {
          const st = ex[f.id]!;
          if (st.status === "found") {
            expect(fitsShape(f.type, st.value)).toBe(true);
            expect(checkPassage(doc, st.passage, 0).ok).toBe(true);
            const ns = passageNumbers(text, st.passage);
            for (const n of numbersOf(f.type, st.value)) expect(ns).toContain(n);
            expect(s.plan.rules[f.id]!.kind).not.toBe("search_only");
          }
          if (st.status === "absent") expect(absenceSearchFindsIn(folded, f)).toBe(false);
        }
        expect(runPack(mustValidate(s.pack), doc, ex, { mode: "person" }).ok).toBe(true);
      }),
    );
  });
});