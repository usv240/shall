// P17 (server part, trim and no scheme), tasks.md sub-task 9.1, and P17 (server part), sub-task
// 10.1, which sends s and whiteSpaceTrim(s) through the fetch and compares them. Task 24.1 adds the
// App part.
//
// P17 (server part) goes through intakeDocument. Task 10.2 returns fetch errors from it, and task
// 21 routes accepted responses, so the FakeResolver and FakeTransport here are scripted so that
// every address ends in an error: a failed or empty lookup, a non-public answer, a refused
// connection, a 404, a Redirect loop or a refused content type.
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
// | "P17 (server part): s and whiteSpaceTrim(s) sent to intakeDocument give the same result, Resolver calls and recorded requests" | P17, R3.14 |
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { intakeError } from "../../src/intake/intake-errors.ts";
import { arbAddressText, arbNoSchemeText } from "../arbitraries.ts";
import { makeFakePorts, NO_PORT_CALLS, portCalls, refusalLogOk } from "../fakes/ports.ts";
import { FakeResolver, type ResolverScript } from "../fakes/resolver.ts";
import { FakeTransport, type TransportRoute } from "../fakes/transport.ts";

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

// ---------- P17 (server part), task 10.1 ----------

/** Every host arbAddressText names gets an answer that ends in an error somewhere. */
const DNS: ResolverScript = {
  "example.com": ["93.184.216.34"],
  "www.example.com": ["93.184.216.34", "2606:2800:220:1:248:1893:25c8:1946"],
  "gpl.example.org": "fail",
  "jobs.example.net": ["93.184.216.34", "10.0.0.1"],
  "example.test": [],
  "a.b.example.co": ["151.101.1.69"],
};

/** Every other request has no route, so the FakeTransport refuses it. */
const ROUTES: readonly TransportRoute[] = [
  { url: "https://example.com/", address: "93.184.216.34", response: { status: 404, contentType: "text/html" } },
  { url: "http://example.com/", address: "93.184.216.34", response: { status: 301, location: "https://example.com/" } },
  { url: "http://www.example.com/", address: "93.184.216.34", response: { status: 302, location: "/" } },
  { url: "https://www.example.com/", address: "93.184.216.34", response: { status: 303, location: "https://www.example.com/" } },
  { url: "https://a.b.example.co/", address: "151.101.1.69", response: { status: 200, contentType: "text/plain", chunks: [new Uint8Array([0x61])] } },
];

async function sendScripted(webAddress: string) {
  const { intakeDocument } = await loadIntake();
  const { fakes } = makeFakePorts();
  const resolver = new FakeResolver(DNS);
  const transport = new FakeTransport(ROUTES);
  const result = await intakeDocument({ webAddress }, { ...fakes, resolver, transport });
  return { result, resolverCalls: resolver.calls, requests: transport.calls };
}

describe("P17 (server part)", () => {
  it("P17 (server part): s and whiteSpaceTrim(s) sent to intakeDocument give the same result, Resolver calls and recorded requests", async () => {
    const { whiteSpaceTrim } = await loadPolicy();
    await fc.assert(
      fc.asyncProperty(arbAddressText, async (s) => {
        const raw = await sendScripted(s);
        const trimmed = await sendScripted(whiteSpaceTrim(s));
        expect(raw.result.ok).toBe(false);
        expect(raw.result).toStrictEqual(trimmed.result);
        expect(raw.resolverCalls).toEqual(trimmed.resolverCalls);
        expect(raw.requests).toEqual(trimmed.requests);
      }),
    );
  });
});
