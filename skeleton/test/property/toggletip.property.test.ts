// Spec 03 revision 4, P19: the toggletip follows its rules (R41.3, R41.4).
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { CLOSED_TIP, nextTip, type TipEvent, type TipState } from "../../browser/toggletip.ts";

const arbEvent = (tips: number): fc.Arbitrary<TipEvent> =>
  fc.oneof(
    fc.record({ kind: fc.constantFrom("hover", "leave", "focus", "blur", "press" as const), tip: fc.nat(tips - 1) }),
    fc.record({ kind: fc.constantFrom("escape", "outside" as const) }),
  ) as fc.Arbitrary<TipEvent>;

describe("P19", () => {
  it("P19: the toggletip follows its rules", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 5 }).chain((n) => fc.array(arbEvent(n), { maxLength: 40 })), (events) => {
        let s: TipState = CLOSED_TIP;
        for (const e of events) {
          const before = s;
          s = nextTip(s, e);
          // At most one tip is open: the state names one tip or none.
          expect(s.open === null || Number.isInteger(s.open)).toBe(true);
          if (s.open === null) expect(s.pressed).toBe(false);
          switch (e.kind) {
            case "hover":
            case "focus":
              expect(s.open).toBe(e.tip);
              expect(s.pressed).toBe(before.open === e.tip && before.pressed);
              break;
            case "press":
              // A press opens its tip and never closes it.
              expect(s).toEqual({ open: e.tip, pressed: true });
              break;
            case "blur":
              expect(s).toEqual(before.open === e.tip ? CLOSED_TIP : before);
              break;
            case "leave":
              expect(s).toEqual(before.open === e.tip && !before.pressed ? CLOSED_TIP : before);
              break;
            case "escape":
            case "outside":
              expect(s).toEqual(CLOSED_TIP);
              break;
          }
        }
      }),
    );
  });
  it("P19 (example): focus then Enter keeps the tip open, and Escape closes it", () => {
    let s = nextTip(CLOSED_TIP, { kind: "focus", tip: 2 });
    s = nextTip(s, { kind: "press", tip: 2 });
    expect(s).toEqual({ open: 2, pressed: true });
    expect(nextTip(nextTip(s, { kind: "leave", tip: 2 }), { kind: "escape" })).toEqual(CLOSED_TIP);
  });
});
