// Spec 03 revision 2, P15: the ASCII fast path of normalizeMapped changes nothing (R32.2).
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { normalizeMapped, normalizeMappedFull } from "../../src/normalize-map.ts";
import { arbMixedText } from "../arbitraries-shell.ts";

describe("P15", () => {
  it("P15: normalizeMapped and normalizeMappedFull give the same text and the same offsets", () => {
    fc.assert(
      fc.property(arbMixedText, (s) => {
        const a = normalizeMapped(s);
        const b = normalizeMappedFull(s);
        expect(a === null, JSON.stringify(s)).toBe(b === null);
        if (a === null || b === null) return;
        expect(a.text).toBe(b.text);
        expect([...a.from]).toEqual([...b.from]);
        expect([...a.to]).toEqual([...b.to]);
      }),
    );
  });
});