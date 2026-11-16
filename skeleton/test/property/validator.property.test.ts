import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { validatePack } from "../../src/validator.ts";
import { BREAKAGES, TODAY, arbForbiddenWordBreakage, arbValidPack } from "../arbitraries.ts";

const INDEPENDENT = [
  "forbidden word in field description",
  "forbidden word in remedy recipient",
  "threshold over 100",
  "empty citation",
  "pdf source",
  "check reads unknown field",
  "remedy prefills unknown field",
  "uncited guidance clause",
  "confirmation on a non-scope field",
  "empty name",
];

describe("P10: pack integrity", () => {
  it("P10: every generated valid pack is accepted", () => {
    fc.assert(
      fc.property(arbValidPack, (pack) => {
        const r = validatePack(pack, TODAY);
        if (!r.ok) expect(r.failures).toEqual([]);
        expect(r.ok).toBe(true);
      }),
    );
  });

  it("P10: breaking any one rule rejects the pack with a failure that names the item", () => {
    fc.assert(
      fc.property(arbValidPack, fc.constantFrom(...BREAKAGES), (pack, breakage) => {
        const r = validatePack(breakage.apply(pack), TODAY);
        expect(r.ok, breakage.name).toBe(false);
        if (!r.ok) expect(r.failures, breakage.name).toContainEqual(expect.objectContaining({ code: breakage.code, item: breakage.item }));
      }),
    );
  });

  // **Validates: Requirements 9.5**
  it("P10: a forbidden word in any pack-written text rejects the pack with a forbidden_word failure naming the item", () => {
    fc.assert(
      fc.property(arbValidPack, arbForbiddenWordBreakage, (pack, breakage) => {
        const r = validatePack(breakage.apply(pack), TODAY);
        expect(r.ok, breakage.name).toBe(false);
        if (!r.ok) {
          expect(r.failures, breakage.name).toContainEqual(expect.objectContaining({ code: "forbidden_word", item: breakage.item }));
          // One failure per hit: only the broken text is reported.
          expect(r.failures.filter((f) => f.code === "forbidden_word").map((f) => f.item), breakage.name).toEqual([breakage.item]);
        }
      }),
    );
  });

  it("P10: every failure found is returned, not only the first", () => {
    fc.assert(
      // Breakages that touch different parts of the pack, so applying several keeps each one intact.
      fc.property(arbValidPack, fc.uniqueArray(fc.constantFrom(...BREAKAGES.filter((b) => INDEPENDENT.includes(b.name))), { minLength: 2, maxLength: 6, selector: (b) => b.name }), (pack, breakages) => {
        const broken = breakages.reduce((p, b) => b.apply(p), pack);
        const r = validatePack(broken, TODAY);
        expect(r.ok).toBe(false);
        if (!r.ok) {
          const codes = new Set(r.failures.map((f) => f.code));
          for (const b of breakages) expect(codes.has(b.code as never), b.name).toBe(true);
        }
      }),
    );
  });
});
