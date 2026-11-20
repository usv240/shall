// P5 (policy part), tasks.md sub-task 9.1, and P5 over Redirect chains, sub-task 10.1.
//
// The R3.4 ranges and the embedded IPv6 forms are this file's own copy, written from
// requirements.md, with its own small address reader. Nothing here reads the code's lists.
// arbNonPublicAddress, arbPublicAddress, arbIpLiteral and arbRedirectChain come from the shared
// generators.
//
// The Redirect chain tests (task 10.1) fix this API for task 10.2:
// - fetchWebAddress(webAddress: string, { resolver, transport, clock }): Promise<FetchResult>,
//   from skeleton/src/intake/fetch-loop.ts;
// - the Resolver gets url.hostname, once per connection, and never for an IP literal host;
// - the transport gets the URL and the first address of the answer, or the IP literal host
//   without brackets, as the URL parser writes it.
// The walk in this file is its own copy of R3.3, R3.5 to R3.7 and R3.9 to R3.12, run over the same
// scripted Resolver and transport answers. The skeleton port carries no response headers, so the
// R3.8 test checks that every recorded request is a GET with an empty header map and no body. The
// Set-Cookie half of R3.8 is tested on the real transport in task 29.1.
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
// | "P5: every Redirect chain is fetched as the R3 walk says, with connections only to public addresses" | P5, R3.1, R3.3 to R3.7, R3.9 to R3.12 |
// | "P5: a non-public answer at any step, alone or mixed with public ones, gives blocked_address and no connection to that host" | P5, R3.4, R3.5 |
// | "P5: an https to http Redirect gives blocked_address with no Resolver call or connection for the http URL" | P5, R3.11 |
// | "P5: a Location with no host gives fetch_failed, never bad_address" | P5, R3.6, R3.12 |
// | "P5: an all-public chain longer than MAX_REDIRECTS gives too_many_redirects with no connection to the last Location" | P5, R3.7 |
// | "P5: every recorded request is a GET with an empty header map and no body" | P5, R3.8 |
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { intakeError } from "../../src/intake/intake-errors.ts";
import { MAX_REDIRECTS } from "../../src/intake/limits.ts";
import type { FetchResult } from "../../src/intake/ports.ts";
import { arbIpLiteral, arbNonPublicAddress, arbPublicAddress, arbRedirectChain } from "../arbitraries.ts";
import { FakeClock } from "../fakes/clock.ts";
import { makeFakePorts, NO_PORT_CALLS, portCalls, refusalLogOk } from "../fakes/ports.ts";
import { FakeResolver } from "../fakes/resolver.ts";
import { FakeTransport, type ResponseScript, type TransportRoute } from "../fakes/transport.ts";

const loadPolicy = () => import("../../src/intake/address-policy.ts");
const loadIp = () => import("../../src/intake/ip.ts");
const loadIntake = () => import("../../src/intake/intake.ts");
const loadFetch = () => import("../../src/intake/fetch-loop.ts");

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

// ---------- P5 over Redirect chains (task 10.1) ----------

/** Every host the chain generators can name. arbWebAddress uses the first 6. */
const CHAIN_HOSTS = ["example.com", "www.example.com", "gpl.example.org", "jobs.example.net", "example.test", "a.b.example.co", "other.example.com"] as const;
const REDIRECT_STATUSES = [301, 302, 303, 307, 308] as const;
const PAGE = new TextEncoder().encode("<p>Price list</p>");
const NOW = Date.UTC(2026, 10, 20, 12, 0, 0);

type Dns = Readonly<Record<string, readonly string[]>>;
type FetchCode = Extract<FetchResult, { ok: false }>["code"];

const arbPublicAnswer = fc.array(arbPublicAddress, { minLength: 1, maxLength: 3 });
/** One non-public address, alone or among public ones, at any position. */
const arbBlockedAnswer = fc
  .tuple(fc.array(arbPublicAddress, { maxLength: 2 }), arbNonPublicAddress, fc.nat())
  .map(([pub, g, k]) => {
    const a = [...pub];
    a.splice(k % (a.length + 1), 0, g.address);
    return a;
  });
const arbAnswer = fc.oneof({ weight: 5, arbitrary: arbPublicAnswer }, { weight: 1, arbitrary: arbBlockedAnswer });
const arbDns: fc.Arbitrary<Dns> = fc.record(Object.fromEntries(CHAIN_HOSTS.map((h) => [h, arbAnswer])) as Record<string, fc.Arbitrary<string[]>>);
const allPublicDns = (hosts: readonly string[], address: string): Dns => Object.fromEntries(hosts.map((h) => [h, [address]]));

/** Locations the shared chain generator does not make: IP literal hosts, and the R3.9 faults. */
const arbExtraLocation = fc.oneof(
  fc.tuple(fc.constantFrom("http", "https"), arbIpLiteral).map(([s, lit]) => `${s}://${lit.host}/lit`),
  fc.constantFrom("ftp://example.com/x", "https://user@example.com/x", "https://user:pw@gpl.example.org/x", "https://example.com:8443/x", "http://example.com:443/x"),
);

interface Chain {
  readonly start: string;
  readonly locations: readonly string[];
  readonly statuses: readonly number[];
}

/** arbRedirectChain, with up to 2 Locations swapped for extra ones, and a Redirect status per step. */
const arbChain: fc.Arbitrary<Chain> = fc
  .tuple(
    arbRedirectChain,
    fc.array(fc.tuple(fc.nat(), arbExtraLocation), { maxLength: 2 }),
    fc.array(fc.constantFrom(...REDIRECT_STATUSES), { minLength: MAX_REDIRECTS + 1, maxLength: MAX_REDIRECTS + 1 }),
  )
  .map(([c, extras, statuses]) => {
    const locations = [...c.locations];
    if (locations.length > 0) for (const [k, loc] of extras) locations[k % locations.length] = loc;
    return { start: c.start, locations, statuses };
  });

/** The address of an IP literal host, without brackets, or null for a name (R3.10). */
function literalOf(url: URL): string | null {
  const h = url.hostname;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return h;
  if (h.startsWith("[")) return h.slice(1, -1);
  return null;
}

/** The address a connection to this URL would use, or null when R3.5 or R3.10 blocks the host. */
function addressFor(url: URL, dns: Dns): string | null {
  const lit = literalOf(url);
  if (lit !== null) return oraclePublic(lit) ? lit : null;
  const answer = dns[url.hostname];
  if (answer === undefined || answer.length === 0 || !answer.every(oraclePublic)) return null;
  return answer[0]!;
}

/** R3.9, written here: http or https, no user name or password, no port or the scheme's one port. */
function passesR3_9(url: URL): boolean {
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.username !== "" || url.password !== "") return false;
  const allowed = url.protocol === "http:" ? "80" : "443";
  return url.port === "" || url.port === allowed;
}

/**
 * The transport script for a chain: each URL the chain names gets a Redirect to its Location, and
 * the URL after the last Location gets a 200 page. A URL named twice keeps its first answer, as
 * the FakeTransport does, so a chain that comes back to a URL loops.
 */
function routesFor(chain: Chain, dns: Dns): TransportRoute[] {
  const routes = new Map<string, TransportRoute>();
  let url = new URL(chain.start);
  for (let i = 0; ; i++) {
    const address = addressFor(url, dns);
    if (address === null) break;
    const loc = chain.locations[i];
    const response: ResponseScript =
      loc === undefined ? { status: 200, contentType: "text/html", chunks: [PAGE] } : { status: chain.statuses[i % chain.statuses.length]!, location: loc };
    if (!routes.has(url.href)) routes.set(url.href, { url: url.href, address, response });
    if (loc === undefined) break;
    let next: URL;
    try {
      next = new URL(loc, url);
    } catch {
      break;
    }
    if (next.hostname === "") break;
    url = next;
  }
  return [...routes.values()];
}

interface Walk {
  readonly code: FetchCode | null;
  readonly finalUrl: string | null;
  readonly resolverCalls: readonly string[];
  readonly requests: readonly (readonly [string, string])[];
}

/** The fetch as R3 says it goes, over the same scripted answers. code null means a 200 page. */
function walk(start: string, routes: readonly TransportRoute[], dns: Dns): Walk {
  const byUrl = new Map(routes.map((r) => [r.url, r]));
  const resolverCalls: string[] = [];
  const requests: (readonly [string, string])[] = [];
  const end = (code: FetchCode | null, finalUrl: string | null = null): Walk => ({ code, finalUrl, resolverCalls, requests });
  let url = new URL(start);
  let followed = 0;
  for (;;) {
    const lit = literalOf(url);
    let address: string;
    if (lit !== null) {
      if (!oraclePublic(lit)) return end("blocked_address");
      address = lit;
    } else {
      resolverCalls.push(url.hostname);
      const answer = dns[url.hostname];
      if (answer === undefined || answer.length === 0) return end("fetch_failed");
      if (!answer.every(oraclePublic)) return end("blocked_address");
      address = answer[0]!;
    }
    requests.push([url.href, address]);
    const route = byUrl.get(url.href);
    if (route === undefined || route.address !== address || route.response === "fail") return end("fetch_failed");
    const r = route.response;
    if ((REDIRECT_STATUSES as readonly number[]).includes(r.status) && r.location !== undefined) {
      if (followed === MAX_REDIRECTS) return end("too_many_redirects");
      let next: URL;
      try {
        next = new URL(r.location, url);
      } catch {
        return end("fetch_failed");
      }
      if (next.hostname === "") return end("fetch_failed");
      if (url.protocol === "https:" && next.protocol === "http:") return end("blocked_address");
      if (!passesR3_9(next)) return end("blocked_address");
      followed += 1;
      url = next;
      continue;
    }
    return end(null, url.href);
  }
}

async function fetchIn(start: string, dns: Dns, routes: readonly TransportRoute[]) {
  const { fetchWebAddress } = await loadFetch();
  const resolver = new FakeResolver(dns);
  const transport = new FakeTransport(routes);
  const clock = new FakeClock(NOW);
  const got = await fetchWebAddress(start, { resolver, transport, clock });
  return { got, resolver, transport, requests: transport.calls.map((c) => [c.url, c.address] as const) };
}

const stepUrl = (scheme: string, host: string, i: number): string => `${scheme}://${host}/s${i}`;

/** A linear chain of distinct URLs: url i redirects to url i + 1, and the last one is a 200 page. */
function linearRoutes(urls: readonly string[], address: string, last: ResponseScript | string): TransportRoute[] {
  return urls.map((url, i) => {
    const next = urls[i + 1];
    const response: ResponseScript =
      next !== undefined ? { status: 302, location: next } : typeof last === "string" ? { status: 302, location: last } : last;
    return { url, address, response };
  });
}

const PUBLIC_ADDRESS = "93.184.216.34";
const OK_PAGE: ResponseScript = { status: 200, contentType: "text/html", chunks: [PAGE] };

describe("P5", () => {
  it("P5: every Redirect chain is fetched as the R3 walk says, with connections only to public addresses", async () => {
    await fc.assert(
      fc.asyncProperty(arbChain, arbDns, async (chain, dns) => {
        const routes = routesFor(chain, dns);
        const want = walk(chain.start, routes, dns);
        const { got, resolver, requests } = await fetchIn(chain.start, dns, routes);
        if (want.code === null) {
          expect(got.ok).toBe(true);
          if (got.ok) expect(got.record.finalUrl).toBe(want.finalUrl);
        } else {
          expect(got).toStrictEqual({ ok: false, code: want.code });
        }
        expect(got.ok || got.code !== "bad_address").toBe(true);
        expect(resolver.calls).toEqual(want.resolverCalls);
        expect(requests).toEqual(want.requests);
        expect(requests.every(([, address]) => oraclePublic(address))).toBe(true);
      }),
    );
  });

  it("P5: a non-public answer at any step, alone or mixed with public ones, gives blocked_address and no connection to that host", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.constantFrom(...CHAIN_HOSTS), { minLength: 1, maxLength: MAX_REDIRECTS + 1 }),
        fc.nat(),
        arbBlockedAnswer,
        async (hosts, k, blocked) => {
          const poisoned = hosts[k % hosts.length]!;
          const dns: Dns = { ...allPublicDns(CHAIN_HOSTS, PUBLIC_ADDRESS), [poisoned]: blocked };
          const urls = hosts.map((h, i) => stepUrl("https", h, i));
          const { got, resolver, requests } = await fetchIn(urls[0]!, dns, linearRoutes(urls, PUBLIC_ADDRESS, OK_PAGE));
          const first = hosts.indexOf(poisoned);
          expect(got).toStrictEqual({ ok: false, code: "blocked_address" });
          expect(resolver.calls).toEqual(hosts.slice(0, first + 1));
          expect(requests).toEqual(urls.slice(0, first).map((u) => [u, PUBLIC_ADDRESS]));
          expect(requests.some(([u]) => new URL(u).hostname === poisoned)).toBe(false);
        },
      ),
    );
  });

  it("P5: an https to http Redirect gives blocked_address with no Resolver call or connection for the http URL", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.constantFrom(...CHAIN_HOSTS), { minLength: 1, maxLength: MAX_REDIRECTS }),
        fc.constantFrom(...CHAIN_HOSTS),
        async (hosts, httpHost) => {
          const urls = hosts.map((h, i) => stepUrl("https", h, i));
          const httpUrl = `http://${httpHost}/plain`;
          const dns = allPublicDns(CHAIN_HOSTS, PUBLIC_ADDRESS);
          const routes = [...linearRoutes(urls, PUBLIC_ADDRESS, httpUrl), { url: httpUrl, address: PUBLIC_ADDRESS, response: OK_PAGE }];
          const { got, resolver, requests } = await fetchIn(urls[0]!, dns, routes);
          expect(got).toStrictEqual({ ok: false, code: "blocked_address" });
          expect(resolver.calls).toEqual(hosts);
          expect(requests).toEqual(urls.map((u) => [u, PUBLIC_ADDRESS]));
        },
      ),
    );
  });

  it("P5: a Location with no host gives fetch_failed, never bad_address", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.constantFrom(...CHAIN_HOSTS), { minLength: 1, maxLength: MAX_REDIRECTS }),
        fc.constantFrom("http", "https"),
        fc.constantFrom("http://", "https://", "http:///", "file:///etc/hosts"),
        async (hosts, scheme, location) => {
          const urls = hosts.map((h, i) => stepUrl(scheme, h, i));
          const { got, resolver, requests } = await fetchIn(urls[0]!, allPublicDns(CHAIN_HOSTS, PUBLIC_ADDRESS), linearRoutes(urls, PUBLIC_ADDRESS, location));
          expect(got).toStrictEqual({ ok: false, code: "fetch_failed" });
          expect(resolver.calls).toEqual(hosts);
          expect(requests).toEqual(urls.map((u) => [u, PUBLIC_ADDRESS]));
        },
      ),
    );
  });

  it("P5: an all-public chain longer than MAX_REDIRECTS gives too_many_redirects with no connection to the last Location", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(...CHAIN_HOSTS),
        fc.array(fc.option(fc.constantFrom(...CHAIN_HOSTS), { nil: null }), { minLength: MAX_REDIRECTS + 1, maxLength: MAX_REDIRECTS + 1 }),
        arbPublicAnswer,
        async (firstHost, steps, answer) => {
          // A null step is a relative Location on the same host. Every URL is distinct.
          const hosts = [firstHost];
          const urls = [stepUrl("https", firstHost, 0)];
          const routes: TransportRoute[] = [];
          for (const [i, h] of steps.entries()) {
            const host = h ?? hosts[i]!;
            const location = h === null ? `/s${i + 1}` : stepUrl("https", host, i + 1);
            routes.push({ url: urls[i]!, address: answer[0]!, response: { status: 307, location } });
            hosts.push(host);
            urls.push(stepUrl("https", host, i + 1));
          }
          routes.push({ url: urls[urls.length - 1]!, address: answer[0]!, response: OK_PAGE });
          const dns: Dns = Object.fromEntries(CHAIN_HOSTS.map((h) => [h, answer]));
          const { got, resolver, requests } = await fetchIn(urls[0]!, dns, routes);
          expect(got).toStrictEqual({ ok: false, code: "too_many_redirects" });
          expect(resolver.calls).toEqual(hosts.slice(0, MAX_REDIRECTS + 1));
          expect(requests).toEqual(urls.slice(0, MAX_REDIRECTS + 1).map((u) => [u, answer[0]!]));
        },
      ),
    );
  });

  it("P5: every recorded request is a GET with an empty header map and no body", async () => {
    await fc.assert(
      fc.asyncProperty(arbChain, arbDns, async (chain, dns) => {
        const { transport } = await fetchIn(chain.start, dns, routesFor(chain, dns));
        for (const call of transport.calls) {
          expect(call.method).toBe("GET");
          expect(call.headers).toStrictEqual({});
          expect(call.body).toBeNull();
        }
      }),
    );
  });
});
