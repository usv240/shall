// Example tests for the Address_Policy in skeleton/src/intake/address-policy.ts and ip.ts
// (tasks.md sub-task 9.1; design.md, "Address_Policy" and "App-side helpers").
//
// The API these tests fix:
// - whiteSpaceTrim(s: string): string, SCHEME_PREFIX_RE and HTTP_PREFIX_RE, as the design writes
//   them, also exported from @shall/skeleton;
// - parseWebAddress(webAddress: string):
//     { ok: true; url: URL } | { ok: false; code: "bad_address" | "blocked_address" }
//   It applies whiteSpaceTrim, then the SCHEME_PREFIX_RE test, then new URL, then the scheme,
//   credentials and port rules (R3.1, R3.2, R3.9, R3.14). An IP literal host is left to the
//   address check;
// - isPublicAddress(s: string): boolean, on an address without brackets (R3.4);
// - parseIp from ip.ts, for the R3.10 hosts after the URL parser has read them.
// Tests that go through intakeDocument check the result and that no port fake records a call.
// For R3.10 that means intakeDocument checks an IP literal host before any Resolver call.
//
// Modules that do not exist yet are loaded inside each test, so each case counts on its own.
// Task 10.1 adds the fetch half of the R3.14 trim examples, through
// fetchWebAddress(webAddress, { resolver, transport, clock }) from fetch-loop.ts, and a repository
// check that fetch-loop.ts and intake.ts call whiteSpaceTrim and no .trim( on the address.
//
// Every special character is built with an escape.
//
// Mapping:
// | Test | Covers |
// |---|---|
// | "R3.1: ..." | R3.1, one accepted address per scheme |
// | "R3.2: ..." | R3.2, not a URL and an empty host, through parseWebAddress and intakeDocument |
// | "R3.4: ..." | R3.4, the 4 newer ranges, 192.0.0.9 and 192.0.0.10 (D49), each embedded IPv6 form |
// | "R3.9: ..." | R3.9, one per rule, through parseWebAddress and intakeDocument |
// | "R3.10: ..." | R3.10, 5 literal notations of a loopback host, with no Resolver call |
// | "R3.14: whiteSpaceTrim ..." | R3.14 and the Glossary's White_Space_Trim (D57) |
// | "R3.14: ..." (scheme test) | R3.14, the trim, the scheme test and the parse (D57) |
// | "R3.13, R3.14: ..." (exports) | the shared exports from @shall/skeleton |
// | "R3.14: ... is fetched like ..." | R3.14 fetch half (D57): same result, Resolver call and recorded request |
// | "R3.14: fetch-loop.ts and intake.ts ..." | R3.14, the one shared trim, by a repository check |
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { intakeError } from "../../src/intake/intake-errors.ts";
import type { IntakeErrorCode } from "../../src/intake/ports.ts";
import { arbAddressText } from "../arbitraries.ts";
import { FakeClock } from "../fakes/clock.ts";
import { makeFakePorts, NO_PORT_CALLS, portCalls, refusalLogOk } from "../fakes/ports.ts";
import { FakeResolver } from "../fakes/resolver.ts";
import { FakeTransport } from "../fakes/transport.ts";

const loadPolicy = () => import("../../src/intake/address-policy.ts");
const loadIp = () => import("../../src/intake/ip.ts");
const loadIntake = () => import("../../src/intake/intake.ts");
const loadFetch = () => import("../../src/intake/fetch-loop.ts");

const NEL = "\u0085";
const NBSP = "\u00A0";
const LINE_SEPARATOR = "\u2028";
const IDEOGRAPHIC_SPACE = "\u3000";
const BOM = "\uFEFF";

/** Runs intakeDocument on one Web_Address and checks the code and that no port was called. */
async function expectRefusedWithNoCall(webAddress: string, code: IntakeErrorCode): Promise<void> {
  const { intakeDocument } = await loadIntake();
  const { fakes, ports } = makeFakePorts();
  const got = await intakeDocument({ webAddress }, ports);
  expect(got).toStrictEqual({ ok: false, error: intakeError(code) });
  expect(portCalls(fakes)).toEqual(NO_PORT_CALLS);
  expect(refusalLogOk(fakes, code)).toBe(true);
}

/** The hostname the URL parser gives, without brackets. */
function hostAddress(address: string): string {
  const h = new URL(address).hostname;
  return h.startsWith("[") ? h.slice(1, -1) : h;
}

describe("R3.1: accepted addresses", () => {
  const cases: ReadonlyArray<readonly [string, string]> = [
    ["http://example.com/gpl", "http://example.com/gpl"],
    ["https://example.com/gpl?x=1", "https://example.com/gpl?x=1"],
    ["http://example.com:80/", "http://example.com/"],
    ["https://example.com:443/x", "https://example.com/x"],
  ];
  for (const [text, href] of cases) {
    it(`R3.1: ${JSON.stringify(text)} is accepted`, async () => {
      const { parseWebAddress } = await loadPolicy();
      const got = parseWebAddress(text);
      expect(got.ok).toBe(true);
      if (got.ok) expect(got.url.href).toBe(href);
    });
  }
});

describe("R3.2: not an absolute URL with a non-empty host", () => {
  const cases: ReadonlyArray<readonly [string, string]> = [
    ["a scheme and nothing after it", "https://"],
    ["a space in the host", "http://exa mple.com/"],
    ["an empty host with the file scheme", "file:///etc/hosts"],
    ["an empty host with another scheme", "git+ssh:///repo"],
  ];
  for (const [name, text] of cases) {
    it(`R3.2: ${name} gives bad_address from parseWebAddress`, async () => {
      const { parseWebAddress } = await loadPolicy();
      expect(parseWebAddress(text)).toStrictEqual({ ok: false, code: "bad_address" });
    });
    it(`R3.2: ${name} gives bad_address from intakeDocument with no Resolver call`, async () => {
      await expectRefusedWithNoCall(text, "bad_address");
    });
  }
});

describe("R3.4: non-public ranges", () => {
  const nonPublic: ReadonlyArray<readonly [string, string]> = [
    ["192.0.0.0/24", "192.0.0.1"],
    ["192.0.0.0/24, 192.0.0.9 (D49)", "192.0.0.9"],
    ["192.0.0.0/24, 192.0.0.10 (D49)", "192.0.0.10"],
    ["2001::/32 (Teredo)", "2001:0:4136:e378:8000:63bf:3fff:fdd2"],
    ["64:ff9b:1::/48", "64:ff9b:1::a"],
    ["100::/64", "100::1"],
    ["IPv4-mapped 127.0.0.1, dotted", "::ffff:127.0.0.1"],
    ["IPv4-mapped 10.0.0.1, hexadecimal", "::ffff:a00:1"],
    ["IPv4-compatible 127.0.0.1", "::127.0.0.1"],
    ["NAT64 10.0.0.1", "64:ff9b::a00:1"],
    ["6to4 192.168.1.1", "2002:c0a8:101::1"],
  ];
  for (const [name, address] of nonPublic) {
    it(`R3.4: ${address} in ${name} is not public`, async () => {
      const { isPublicAddress } = await loadPolicy();
      expect(isPublicAddress(address)).toBe(false);
    });
  }

  // Each embedded form with a public IPv4 address inside, so the tests above fail if the code
  // blocks the whole form instead of reading the embedded address.
  const publicEmbedded: ReadonlyArray<readonly [string, string]> = [
    ["IPv4-mapped 8.8.8.8", "::ffff:8.8.8.8"],
    ["IPv4-compatible 8.8.8.8", "::808:808"],
    ["NAT64 8.8.8.8", "64:ff9b::808:808"],
    ["6to4 8.8.8.8", "2002:808:808::1"],
    ["IPv4 next to 192.0.0.0/24", "192.0.1.1"],
  ];
  for (const [name, address] of publicEmbedded) {
    it(`R3.4: ${address} (${name}) is public`, async () => {
      const { isPublicAddress } = await loadPolicy();
      expect(isPublicAddress(address)).toBe(true);
    });
  }
});

describe("R3.9: scheme, credentials and port", () => {
  const cases: ReadonlyArray<readonly [string, string]> = [
    ["the ftp scheme", "ftp://example.com/gpl"],
    ["a user name", "https://user@example.com/gpl"],
    ["a password", "https://:secret@example.com/gpl"],
    ["port 8080 on http", "http://example.com:8080/gpl"],
    ["port 80 on https", "https://example.com:80/gpl"],
  ];
  for (const [name, text] of cases) {
    it(`R3.9: ${name} gives blocked_address from parseWebAddress`, async () => {
      const { parseWebAddress } = await loadPolicy();
      expect(parseWebAddress(text)).toStrictEqual({ ok: false, code: "blocked_address" });
    });
    it(`R3.9: ${name} gives blocked_address from intakeDocument with no Resolver call`, async () => {
      await expectRefusedWithNoCall(text, "blocked_address");
    });
  }
});

describe("R3.10: IP literal hosts", () => {
  const cases: ReadonlyArray<readonly [string, string]> = [
    ["decimal", "http://2130706433/"],
    ["octal", "http://0177.0.0.1/"],
    ["hexadecimal and short", "http://0x7f.1/"],
    ["short", "http://127.1/"],
    ["IPv6 in brackets", "http://[::1]/"],
  ];
  for (const [name, text] of cases) {
    it(`R3.10: the ${name} host of ${text} is read as an address that is not public`, async () => {
      const { parseIp } = await loadIp();
      const { isPublicAddress } = await loadPolicy();
      const address = hostAddress(text);
      expect(parseIp(address)).not.toBeNull();
      expect(isPublicAddress(address)).toBe(false);
    });
    it(`R3.10: ${text} gives blocked_address from intakeDocument with no Resolver call`, async () => {
      await expectRefusedWithNoCall(text, "blocked_address");
    });
  }
});

describe("R3.14: whiteSpaceTrim (White_Space_Trim, D57)", () => {
  const named: ReadonlyArray<readonly [string, string]> = [
    ["U+0020", " "],
    ["tab", "\t"],
    ["line feed", "\n"],
    ["U+0085", NEL],
    ["U+00A0", NBSP],
    ["U+2028", LINE_SEPARATOR],
    ["U+3000", IDEOGRAPHIC_SPACE],
  ];
  for (const [name, c] of named) {
    it(`R3.14: whiteSpaceTrim removes ${name} at the start and at the end`, async () => {
      const { whiteSpaceTrim } = await loadPolicy();
      expect(whiteSpaceTrim(`${c}https://example.com`)).toBe("https://example.com");
      expect(whiteSpaceTrim(`https://example.com${c}`)).toBe("https://example.com");
      expect(whiteSpaceTrim(`${c}${c}a${c}${c}`)).toBe("a");
    });
  }

  it("R3.14: whiteSpaceTrim removes U+0085, which String.prototype.trim keeps", async () => {
    const { whiteSpaceTrim } = await loadPolicy();
    expect(`${NEL}a`.trim()).toBe(`${NEL}a`);
    expect(whiteSpaceTrim(`${NEL}a${NEL}`)).toBe("a");
  });

  it("R3.14: whiteSpaceTrim keeps U+FEFF at either end, unlike String.prototype.trim", async () => {
    const { whiteSpaceTrim } = await loadPolicy();
    expect(`${BOM}a${BOM}`.trim()).toBe("a");
    expect(whiteSpaceTrim(`${BOM}https://example.com`)).toBe(`${BOM}https://example.com`);
    expect(whiteSpaceTrim(`https://example.com${BOM}`)).toBe(`https://example.com${BOM}`);
    expect(whiteSpaceTrim(` ${BOM} a ${BOM} `)).toBe(`${BOM} a ${BOM}`);
  });

  it("R3.14: whiteSpaceTrim keeps White_Space inside the text", async () => {
    const { whiteSpaceTrim } = await loadPolicy();
    const inside = `a \t\n${NEL}${NBSP}${LINE_SEPARATOR}${IDEOGRAPHIC_SPACE}b`;
    expect(whiteSpaceTrim(` ${inside} `)).toBe(inside);
  });

  it("R3.14: whiteSpaceTrim gives an empty string for empty text and for only White_Space", async () => {
    const { whiteSpaceTrim } = await loadPolicy();
    expect(whiteSpaceTrim("")).toBe("");
    expect(whiteSpaceTrim(` \t${NEL}${IDEOGRAPHIC_SPACE}`)).toBe("");
  });

  it("R3.14: whiteSpaceTrim removes a UTF-16 unit at an end exactly when it matches /\\p{White_Space}/u", async () => {
    const { whiteSpaceTrim } = await loadPolicy();
    const wrong: string[] = [];
    for (let u = 0; u <= 0xffff; u++) {
      const c = String.fromCharCode(u);
      const expected = /^\p{White_Space}$/u.test(c) ? "x" : `${c}x${c}`;
      if (whiteSpaceTrim(`${c}x${c}`) !== expected) wrong.push(u.toString(16));
    }
    expect(wrong).toEqual([]);
  });

  it("R3.14: whiteSpaceTrim is one function, defined only in address-policy.ts", () => {
    const root = fileURLToPath(new URL("../../../", import.meta.url));
    const policy = readFileSync(join(root, "skeleton/src/intake/address-policy.ts"), "utf8");
    expect(policy).toMatch(/export function whiteSpaceTrim\(/);
    expect(policy).toContain("\\p{White_Space}");
    const definers: string[] = [];
    for (const dir of ["skeleton/src", "skeleton/browser", "skeleton/html", "server/src"]) {
      for (const rel of readdirSync(join(root, dir), { recursive: true, encoding: "utf8" })) {
        if (!rel.endsWith(".ts")) continue;
        const file = `${dir}/${rel.replaceAll("\\", "/")}`;
        const src = readFileSync(join(root, file), "utf8");
        if (/function\s+whiteSpaceTrim\b|\bwhiteSpaceTrim\s*=/.test(src)) definers.push(file);
      }
    }
    expect(definers).toEqual(["skeleton/src/intake/address-policy.ts"]);
  });
});

describe("R3.14: the scheme test runs after the trim and before new URL (D57)", () => {
  for (const text of ["https://example.com ", " https://example.com"]) {
    it(`R3.14: ${JSON.stringify(text)} passes the scheme test after the trim and parses like "https://example.com"`, async () => {
      const { parseWebAddress, SCHEME_PREFIX_RE, whiteSpaceTrim } = await loadPolicy();
      expect(SCHEME_PREFIX_RE.test(text)).toBe(text.startsWith("h"));
      expect(SCHEME_PREFIX_RE.test(whiteSpaceTrim(text))).toBe(true);
      const plain = parseWebAddress("https://example.com");
      const got = parseWebAddress(text);
      expect(plain.ok).toBe(true);
      expect(got.ok).toBe(true);
      if (plain.ok && got.ok) expect(got.url.href).toBe(plain.url.href);
    });
  }

  // "localhost:8080" has no "://", so the scheme test refuses it before new URL could read
  // "localhost:" as a scheme. "ht\ttps://x" would parse, because new URL removes tabs.
  // U+FEFF is kept by the trim, so the text does not start with a scheme.
  const noScheme: readonly string[] = ["example.com", "ht\ttps://x", "https:example.com", "localhost:8080", `${BOM}https://example.com`];
  for (const text of noScheme) {
    it(`R3.14: ${JSON.stringify(text)} has no scheme and gives bad_address from parseWebAddress`, async () => {
      const { parseWebAddress, SCHEME_PREFIX_RE, whiteSpaceTrim } = await loadPolicy();
      expect(SCHEME_PREFIX_RE.test(whiteSpaceTrim(text))).toBe(false);
      expect(parseWebAddress(text)).toStrictEqual({ ok: false, code: "bad_address" });
    });
    it(`R3.14: ${JSON.stringify(text)} gives bad_address from intakeDocument with no Resolver call`, async () => {
      await expectRefusedWithNoCall(text, "bad_address");
    });
  }
});

describe("R3.13, R3.14: shared exports", () => {
  it("R3.13, R3.14: whiteSpaceTrim, SCHEME_PREFIX_RE and HTTP_PREFIX_RE are exported from @shall/skeleton", async () => {
    const policy = await loadPolicy();
    const skeleton: Record<string, unknown> = await import("@shall/skeleton");
    expect(skeleton["whiteSpaceTrim"]).toBe(policy.whiteSpaceTrim);
    expect(skeleton["SCHEME_PREFIX_RE"]).toBe(policy.SCHEME_PREFIX_RE);
    expect(skeleton["HTTP_PREFIX_RE"]).toBe(policy.HTTP_PREFIX_RE);
    expect(policy.SCHEME_PREFIX_RE.source).toBe("^[a-zA-Z][a-zA-Z0-9+.-]*:\\/\\/");
    expect(policy.SCHEME_PREFIX_RE.flags).toBe("");
  });

  it("R3.13, R3.14: every string HTTP_PREFIX_RE matches is also matched by SCHEME_PREFIX_RE", async () => {
    const { HTTP_PREFIX_RE, SCHEME_PREFIX_RE } = await loadPolicy();
    for (const s of ["http://x", "HTTPS://x", "hTtP://", "https://example.com/gpl"]) {
      expect(HTTP_PREFIX_RE.test(s)).toBe(true);
      expect(SCHEME_PREFIX_RE.test(s)).toBe(true);
    }
    fc.assert(
      fc.property(fc.oneof(arbAddressText, fc.string()), (s) => {
        if (HTTP_PREFIX_RE.test(s)) expect(SCHEME_PREFIX_RE.test(s)).toBe(true);
      }),
    );
  });
});

describe("R3.14: the fetch half of the trim examples (D57)", () => {
  const ADDRESS = "93.184.216.34";
  const fetchPorts = () => ({
    resolver: new FakeResolver({ "example.com": [ADDRESS] }),
    transport: new FakeTransport([
      { url: "https://example.com/", address: ADDRESS, response: { status: 200, contentType: "text/html", chunks: [new TextEncoder().encode("<p>Price list</p>")] } },
    ]),
    clock: new FakeClock(Date.UTC(2026, 10, 20, 12, 0, 0)),
  });

  for (const text of ["https://example.com ", " https://example.com"]) {
    it(`R3.14: ${JSON.stringify(text)} is fetched like "https://example.com", with the same Resolver call and the same recorded request`, async () => {
      const { fetchWebAddress } = await loadFetch();
      const plainPorts = fetchPorts();
      const textPorts = fetchPorts();
      const plain = await fetchWebAddress("https://example.com", plainPorts);
      const got = await fetchWebAddress(text, textPorts);
      expect(plain.ok).toBe(true);
      expect(got).toStrictEqual(plain);
      expect(textPorts.resolver.calls).toEqual(["example.com"]);
      expect(textPorts.resolver.calls).toEqual(plainPorts.resolver.calls);
      expect(textPorts.transport.calls).toEqual([{ address: ADDRESS, url: "https://example.com/", method: "GET", headers: {}, body: null }]);
      expect(textPorts.transport.calls).toEqual(plainPorts.transport.calls);
    });
  }

  it("R3.14: fetch-loop.ts and intake.ts call whiteSpaceTrim from address-policy.ts and call no .trim( on the address", () => {
    const root = fileURLToPath(new URL("../../../", import.meta.url));
    const problems: string[] = [];
    for (const file of ["skeleton/src/intake/fetch-loop.ts", "skeleton/src/intake/intake.ts"]) {
      const src = readFileSync(join(root, file), "utf8");
      if (!/import\s*\{[^}]*\bwhiteSpaceTrim\b[^}]*\}\s*from\s*"\.\/address-policy\.ts"/.test(src)) problems.push(`${file} does not import whiteSpaceTrim from ./address-policy.ts`);
      if (!/\bwhiteSpaceTrim\(/.test(src)) problems.push(`${file} does not call whiteSpaceTrim`);
      // A .trim(), .trimStart() or .trimEnd() on anything named like an address. The media type
      // in fetch-loop.ts may still be trimmed.
      for (const m of src.matchAll(/([\w$.\]]+)\s*\.trim(?:Start|End|Left|Right)?\(/g)) {
        if (/address|url|location|href|host/i.test(m[1]!)) problems.push(`${file} calls ${m[0]}`);
      }
    }
    expect(problems).toEqual([]);
  });
});
