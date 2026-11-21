// Property tests for P8, "Found means verified" (requirements.md; design.md revision 10, "Quote location
// (normalize-map.ts, quote.ts)"). Task 11.1 of tasks.md writes the mapping part. Later tasks add the
// Field_Resolver parts of P8 to this file.
//
// | Property | Test | Validates |
// |---|---|---|
// | P8 (mapping part) | "P8 (mapping part): for any string, normalizeMapped is null or its text equals normalize, and every hit maps back to a Verbatim equal Span" | R10.13 |
//
// **Validates: Requirements 10.13**
//
// The hit count oracle is written here from R10.13 and D19: every offset in the normalized text where
// the trimmed, normalized quote starts, stepping by 1, so overlapping hits count separately.

import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { normalizeMapped } from "../../src/normalize-map.ts";
import { findQuotePlaces } from "../../src/intake/quote.ts";
import { normalize, verbatimEqual } from "../../src/normalize.ts";
import type { Document } from "../../src/types.ts";
import { arbMappingCase, type GeneratedMappingCase } from "../arbitraries.ts";

/** Every offset of q in t, overlapping ones included (R10.13, D19). */
function hitsOf(t: string, q: string): number[] {
  const out: number[] = [];
  for (let k = t.indexOf(q); k >= 0; k = t.indexOf(q, k + 1)) out.push(k);
  return out;
}

describe("P8: found means verified", () => {
  it("P8 (mapping part): for any string, normalizeMapped is null or its text equals normalize, and every hit maps back to a Verbatim equal Span", () => {
    fc.assert(
      fc.property(arbMappingCase as fc.Arbitrary<GeneratedMappingCase>, ({ text, quote }) => {
        const map = normalizeMapped(text);
        if (map === null) return;
        expect(map.text).toBe(normalize(text));
        expect(map.from.length).toBe(map.text.length);
        expect(map.to.length).toBe(map.text.length);
        for (let i = 0; i < map.text.length; i++) {
          expect(0 <= map.from[i]! && map.from[i]! < map.to[i]! && map.to[i]! <= text.length).toBe(true);
        }

        const doc: Document = { origin: "pasted_text", text };
        const r = findQuotePlaces(doc, quote, map);
        const q = normalize(quote).trim();
        if (q === "") {
          expect(r).toEqual({ ok: false, cause: "empty_quote" });
          return;
        }
        const hits = hitsOf(map.text, q);
        if (!r.ok) {
          // Only a hit that starts or ends inside one NFKC expansion gives an unsure result.
          expect(r.cause).toBe("split_expansion");
          expect(hits.length).toBeGreaterThan(0);
          return;
        }
        expect(r.spans.length).toBe(hits.length);
        for (const s of r.spans) {
          expect(0 <= s.start && s.start < s.end && s.end <= text.length).toBe(true);
          expect(s.text).toBe(text.slice(s.start, s.end));
          expect(verbatimEqual(s.text, quote)).toBe(true);
        }
      }),
    );
  });
});
