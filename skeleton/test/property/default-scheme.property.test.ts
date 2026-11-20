// P17 (server part, trim and no scheme), tasks.md sub-task 9.1. Task 10.1 adds the part of P17 that
// sends s and whiteSpaceTrim(s) through the fetch and compares them. Task 24.1 adds the App part.
//
// The White_Space_Trim oracle is written here from the Glossary of requirements.md: it removes
// every character that matches /\p{White_Space}/u at the start and at the end, and keeps every
// other character. U+FEFF is not White_Space, so it is kept. The scheme regex is written here as a
// literal, not imported as SCHEME_PREFIX_RE.
//
// Modules that do not exist yet are loaded inside each test. Run counts are the fast-check default.
//
// Mapping:
// | Test | Covers |
// |---|---|
// | "P17 (server part, trim and no scheme): whiteSpaceTrim equals the White_Space_Trim oracle and removes exactly the White_Space at each end" | P17, R3.14 |
// | "P17 (server part, trim and no scheme): a text with no scheme after the trim gives bad_address with no Resolver or transport call" | P17, R3.14 |
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { intakeError } from "../../src/intake/intake-errors.ts";
import { arbAddressText, arbNoSchemeText } from "../arbitraries.ts";
import { makeFakePorts, NO_PORT_CALLS, portCalls, refusalLogOk } from "../fakes/ports.ts";

const loadPolicy = () => import("../../src/intake/address-policy.ts");
const loadIntake = () => import("../../src/intake/intake.ts");

/** White_Space_Trim from the Glossary, written here. */
function oracleTrim(s: string): string {
  return s.replace(/^\p{White_Space}+/u, "").replace(/\p{White_Space}+$/u, "");
}

/** The regex of R3.13 and R3.14, written here. */
const SCHEME_AND_SLASHES = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//;

const onlyWhiteSpace = (s: string): boolean => /^\p{White_Space}*$/u.test(s);

describe("P17 (server part, trim and no scheme)", () => {
  it("P17 (server part, trim and no scheme): whiteSpaceTrim equals the White_Space_Trim oracle and removes exactly the White_Space at each end", async () => {
    const { whiteSpaceTrim } = await loadPolicy();
    fc.assert(
      fc.property(arbAddressText, (s) => {
        const t = whiteSpaceTrim(s);
        expect(t).toBe(oracleTrim(s));
        // t is a slice of s, with only White_Space cut off before and after it.
        const at = t === "" ? s.length : s.indexOf(t);
        expect(at).toBeGreaterThanOrEqual(0);
        expect(onlyWhiteSpace(s.slice(0, at))).toBe(true);
        expect(onlyWhiteSpace(s.slice(at + t.length))).toBe(true);
        // Nothing that is White_Space is left at either end.
        expect(/^\p{White_Space}|\p{White_Space}$/u.test(t)).toBe(false);
      }),
    );
  });

  it("P17 (server part, trim and no scheme): a text with no scheme after the trim gives bad_address with no Resolver or transport call", async () => {
    const { intakeDocument } = await loadIntake();
    await fc.assert(
      fc.asyncProperty(arbNoSchemeText, async (webAddress) => {
        expect(SCHEME_AND_SLASHES.test(oracleTrim(webAddress))).toBe(false);
        const { fakes, ports } = makeFakePorts();
        const got = await intakeDocument({ webAddress }, ports);
        expect(got).toStrictEqual({ ok: false, error: intakeError("bad_address") });
        expect(fakes.resolver.calls).toEqual([]);
        expect(fakes.transport.calls).toEqual([]);
        expect(portCalls(fakes)).toEqual(NO_PORT_CALLS);
        expect(refusalLogOk(fakes, "bad_address")).toBe(true);
      }),
    );
  });
});
