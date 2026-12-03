// Spec 03 P5 as a fast-check property (gap found by spec 07 R9.1). The example test in
// skeleton/test/repo/apps-packs.test.ts checks today only; the page validates with the person's own
// local date, so this checks every Shipped_Pack on every date from its latest retrieval date onward.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { IsoDate } from "../../src/types.ts";
import { validatePack } from "../../src/validator.ts";
import { shipped } from "../repo/shipped-packs.ts";

const iso = (d: Date) => d.toISOString().slice(0, 10) as IsoDate;

describe("P5, every date", () => {
  it("P5 (every date): every Shipped_Pack passes validatePack on every date from its latest retrieval date to 2036", () => {
    expect(shipped.length).toBeGreaterThan(0);
    fc.assert(
      fc.property(fc.constantFrom(...shipped), fc.integer({ min: 0, max: 3650 }), ({ pack }, days) => {
        const latest = pack.clauses.map((c) => c.retrievalDate).sort().at(-1)!;
        const today = iso(new Date(Date.parse(`${latest}T00:00:00Z`) + days * 86_400_000));
        const v = validatePack(pack, today);
        expect(v.ok ? [] : v.failures, `${pack.id} on ${today}`).toEqual([]);
      }),
    );
  });
});
