// P5 (policy part), tasks.md sub-task 9.1. Task 10.1 adds the Redirect chain part of P5 to this file.
//
// The R3.4 ranges and the embedded IPv6 forms are this file's own copy, written from
// requirements.md, with its own small address reader. Nothing here reads the code's lists.
// arbNonPublicAddress, arbPublicAddress and arbIpLiteral come from the shared generators.
//
// The API these tests fix (see skeleton/test/unit/address-examples.test.ts for the rest):
// - isPublicAddress(s: string): boolean, on an address without brackets;
// - checkAddresses(addresses: readonly string[]):
//     { ok: true; address: CheckedAddress } | { ok: false; code: "fetch_failed" | "blocked_address" };
// - parseWebAddress(webAddress: string):
//     { ok: true; url: URL } | { ok: false; code: "bad_address" | "blocked_address" };
// - parseIp from ip.ts;
// - intakeDocument refuses an IP literal host that is not public with blocked_address, and a
//   disallowed scheme, credentials or port with blocked_address, before any Resolver call.
//
// Modules that do not exist yet are loaded inside each test. Run counts are the fast-check default.
//
// Mapping:
// | Test | Covers |
// |---|---|
// | "P5 (policy part): every address from arbNonPublicAddress is not public" | P5, R3.4 |
// | "P5 (policy part): every address from arbPublicAddress is public" | P5, R3.4 |
// | "P5 (policy part): every literal notation of an address is read as that address, and is public exactly when R3.4 says so" | P5, R3.4, R3.10 |
// | "P5 (policy part): an IP literal host that is not public gives blocked_address with no Resolver call" | P5, R3.10 |
// | "P5 (policy part): checkAddresses blocks a list with any non-public address and gives the first address of an all-public list" | P5, R3.5 |
// | "P5 (policy part): a disallowed scheme, credentials or port gives blocked_address with no Resolver call" | P5, R3.9 |
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { intakeError } from "../../src/intake/intake-errors.ts";
import { arbIpLiteral, arbNonPublicAddress, arbPublicAddress } from "../arbitraries.ts";
import { makeFakePorts, NO_PORT_CALLS, portCalls, refusalLogOk } from "../fakes/ports.ts";

const loadPolicy = () => import("../../src/intake/address-policy.ts");
const loadIp = () => import("../../src/intake/ip.ts");
const loadIntake = () => import("../../src/intake/intake.ts");

// ---------- This file's own copy of R3.4 ----------

const R3_4_V4 = [
  "0.0.0.0/8", "127.0.0.0/8", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "100.64.0.0/10",
  "169.254.0.0/16", "224.0.0.0/4", "255.255.255.255/32", "192.0.2.0/24", "198.51.100.0/24",
  "203.0.113.0/24", "198.18.0.0/15", "240.0.0.0/4", "192.0.0.0/24",
] as const;
const R3_4_V6 = [
  "::/128", "::1/128", "fe80::/10", "fc00::/7", "ff00::/8", "2001:db8::/32", "2001:2::/48",
  "2001::/32", "64:ff9b:1::/48", "100::/64",
] as const;

/** Reads dotted IPv4, or null. */
function readV4(s: string): bigint | null {
  const parts = s.split(".");
  if (parts.length !== 4 || !parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255)) return null;
  return parts.reduce((n, p) => (n << 8n) | BigInt(p), 0n);
}

/** Reads IPv6 text with "::" and a dotted IPv4 tail, as the generators write it, or null. */
function readV6(s: string): bigint | null {
  let text = s.toLowerCase();
  // A dotted IPv4 tail becomes 2 hexadecimal groups.
  const lastColon = text.lastIndexOf(":");
  const last = text.slice(lastColon + 1);
  if (last.includes(".")) {
    const v4 = readV4(last);
    if (v4 === null) return null;
    text = `${text.slice(0, lastColon + 1)}${(v4 >> 16n).toString(16)}:${(v4 & 0xffffn).toString(16)}`;
  }
  const halves = text.split("::");
  if (halves.length > 2) return null;
  const groups = (h: string): string[] => (h === "" ? [] : h.split(":"));
  const head = groups(halves[0]!);
  const rest = halves.length === 2 ? groups(halves[1]!) : [];
  if (![...head, ...rest].every((g) => /^[0-9a-f]{1,4}$/.test(g))) return null;
  const fill = 8 - head.length - rest.length;
  if (halves.length === 1 ? fill !== 0 : fill < 1) return null;
  const all = [...head, ...Array<string>(halves.length === 2 ? fill : 0).fill("0"), ...rest];
  return all.reduce((n, g) => (n << 16n) | BigInt(parseInt(g, 16)), 0n);
}

function inCidr(n: bigint, cidr: string, bits: 32 | 128): boolean {
  const [base, len] = cidr.split("/") as [string, string];
  const b = bits === 32 ? readV4(base)! : readV6(base)!;
  const shift = BigInt(bits - Number(len));
  return n >> shift === b >> shift;
}

const v4NonPublic = (n: bigint): boolean => R3_4_V4.some((c) => inCidr(n, c, 32));

/** R3.4, written here: true when the address is outside every range and every embedded form. */
function oraclePublic(address: string): boolean {
  const v4 = readV4(address);
  if (v4 !== null) return !v4NonPublic(v4);
  const v6 = readV6(address);
  if (v6 === null) throw new Error(`the test cannot read ${address}`);
  if (R3_4_V6.some((c) => inCidr(v6, c, 128))) return false;
  const low32 = v6 & 0xffffffffn;
  if (v6 >> 32n === 0xffffn || v6 >> 32n === 0n || v6 >> 32n === (0x64ff9bn << 64n)) return !v4NonPublic(low32);
  if (v6 >> 112n === 0x2002n) return !v4NonPublic((v6 >> 80n) & 0xffffffffn);
  return true;
}

const unbracket = (h: string): string => (h.startsWith("[") ? h.slice(1, -1) : h);

describe("P5 (policy part)", () => {
  it("P5 (policy part): every address from arbNonPublicAddress is not public", async () => {
    const { isPublicAddress } = await loadPolicy();
    fc.assert(
      fc.property(arbNonPublicAddress, (g) => {
        expect(oraclePublic(g.address)).toBe(false);
        expect(isPublicAddress(g.address)).toBe(false);
      }),
    );
  });

  it("P5 (policy part): every address from arbPublicAddress is public", async () => {
    const { isPublicAddress } = await loadPolicy();
    fc.assert(
      fc.property(arbPublicAddress, (address) => {
        expect(oraclePublic(address)).toBe(true);
        expect(isPublicAddress(address)).toBe(true);
      }),
    );
  });

  it("P5 (policy part): every literal notation of an address is read as that address, and is public exactly when R3.4 says so", async () => {
    const { isPublicAddress } = await loadPolicy();
    const { parseIp } = await loadIp();
    fc.assert(
      fc.property(arbIpLiteral, (lit) => {
        const host = unbracket(new URL(`http://${lit.host}/`).hostname);
        const got = parseIp(host);
        expect(got).not.toBeNull();
        expect(got).toStrictEqual(parseIp(lit.address));
        expect(isPublicAddress(host)).toBe(oraclePublic(lit.address));
      }),
    );
  });

  it("P5 (policy part): an IP literal host that is not public gives blocked_address with no Resolver call", async () => {
    const { intakeDocument } = await loadIntake();
    await fc.assert(
      fc.asyncProperty(
        arbIpLiteral.filter((lit) => !oraclePublic(lit.address)),
        fc.constantFrom("http", "https"),
        async (lit, scheme) => {
          const { fakes, ports } = makeFakePorts();
          const got = await intakeDocument({ webAddress: `${scheme}://${lit.host}/gpl` }, ports);
          expect(got).toStrictEqual({ ok: false, error: intakeError("blocked_address") });
          expect(portCalls(fakes)).toEqual(NO_PORT_CALLS);
          expect(refusalLogOk(fakes, "blocked_address")).toBe(true);
        },
      ),
    );
  });

  it("P5 (policy part): checkAddresses blocks a list with any non-public address and gives the first address of an all-public list", async () => {
    const { checkAddresses } = await loadPolicy();
    expect(checkAddresses([])).toStrictEqual({ ok: false, code: "fetch_failed" });
    fc.assert(
      fc.property(
        fc.array(arbPublicAddress, { maxLength: 4 }),
        fc.array(arbNonPublicAddress.map((g) => g.address), { minLength: 1, maxLength: 3 }),
        fc.nat(),
        (pub, nonPub, seed) => {
          const mixed = [...pub];
          for (const [i, a] of nonPub.entries()) mixed.splice((seed + i) % (mixed.length + 1), 0, a);
          expect(checkAddresses(mixed)).toStrictEqual({ ok: false, code: "blocked_address" });
          if (pub.length > 0) expect(checkAddresses(pub)).toStrictEqual({ ok: true, address: pub[0] });
        },
      ),
    );
  });

  // Each case has at least one fault of R3.9 and a name host, so a Resolver call would show.
  const HOSTS = ["example.com", "gpl.example.org", "jobs.example.net"] as const;
  const DEFAULT_PORT: Readonly<Record<string, number>> = { http: 80, https: 443 };
  const arbHttp = fc.constantFrom("http", "https", "HTTP", "Https");
  const arbOtherScheme = fc.constantFrom("ftp", "ws", "wss", "gopher", "git+ssh", "javascript", "ftps", "x-y.z");
  const arbCredentials = fc.constantFrom("user@", "user:secret@", ":secret@", "a%20b:c@");
  const arbBadPort = (scheme: string): fc.Arbitrary<string> =>
    fc.integer({ min: 0, max: 65535 }).filter((p) => p !== DEFAULT_PORT[scheme.toLowerCase()]).map((p) => `:${p}`);
  const arbBlocked: fc.Arbitrary<string> = fc.oneof(
    fc.tuple(arbOtherScheme, fc.constantFrom(...HOSTS)).map(([s, h]) => `${s}://${h}/x`),
    fc.tuple(arbHttp, arbCredentials, fc.constantFrom(...HOSTS)).map(([s, c, h]) => `${s}://${c}${h}/x`),
    arbHttp.chain((s) => fc.tuple(arbBadPort(s), fc.constantFrom(...HOSTS)).map(([p, h]) => `${s}://${h}${p}/x`)),
    fc
      .tuple(arbOtherScheme, fc.option(arbCredentials, { nil: "" }), fc.option(fc.integer({ min: 1, max: 65535 }).map((p) => `:${p}`), { nil: "" }), fc.constantFrom(...HOSTS))
      .map(([s, c, p, h]) => `${s}://${c}${h}${p}/x`),
  );

  it("P5 (policy part): a disallowed scheme, credentials or port gives blocked_address with no Resolver call", async () => {
    const { parseWebAddress } = await loadPolicy();
    const { intakeDocument } = await loadIntake();
    await fc.assert(
      fc.asyncProperty(arbBlocked, async (webAddress) => {
        expect(parseWebAddress(webAddress)).toStrictEqual({ ok: false, code: "blocked_address" });
        const { fakes, ports } = makeFakePorts();
        const got = await intakeDocument({ webAddress }, ports);
        expect(got).toStrictEqual({ ok: false, error: intakeError("blocked_address") });
        expect(portCalls(fakes)).toEqual(NO_PORT_CALLS);
        expect(refusalLogOk(fakes, "blocked_address")).toBe(true);
      }),
    );
  });
});
