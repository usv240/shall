import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { normalize } from "../../src/normalize.ts";
import { arbNormInput, arbStableLetter, isStableLetter } from "../arbitraries.ts";

describe("P13: the normalization is idempotent and keeps letters apart", () => {
  it("P13: normalizing twice equals normalizing once", () => {
    fc.assert(
      fc.property(arbNormInput, (s) => {
        const once = normalize(s);
        expect(normalize(once)).toBe(once);
      }),
    );
  });

  it("P13: two strings that differ by one stable letter never normalize equal", () => {
    const arbSwap = fc
      .tuple(arbNormInput, arbNormInput, arbStableLetter, arbStableLetter)
      .filter(([, , a, b]) => a !== b);
    fc.assert(
      fc.property(arbSwap, ([before, after, a, b]) => {
        expect(isStableLetter(a) && isStableLetter(b)).toBe(true);
        expect(normalize(before + a + after)).not.toBe(normalize(before + b + after));
      }),
    );
  });
});
