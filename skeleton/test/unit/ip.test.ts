// Tests for parseIp in skeleton/src/intake/ip.ts (tasks.md sub-task 9.1; design.md, "Address_Policy").
//
// parseIp(s) accepts dotted-quad IPv4 and every RFC 4291 IPv6 text form, including "::" and a
// dotted IPv4 tail. It returns { v: 4, n: number } or { v: 6, n: bigint }, or null for anything
// else. n is the address as an unsigned value. Brackets are removed before parseIp is called, so a
// bracketed text gives null here.
//
// ip.ts is loaded inside each test, so each case counts on its own while the file is missing.
//
// Mapping:
// | Test | Covers |
// |---|---|
// | "R3.10: parseIp reads dotted IPv4 <text>" | R3.10, R3.4 (the parse the range checks use) |
// | "R3.10: parseIp reads the IPv6 form <text>" | R3.10, R3.4 |
// | "R3.10: parseIp gives null for <text>" | R3.10 |
import { describe, expect, it } from "vitest";

const loadIp = () => import("../../src/intake/ip.ts");

describe("R3.10: dotted IPv4", () => {
  const cases: ReadonlyArray<readonly [string, number]> = [
    ["0.0.0.0", 0],
    ["127.0.0.1", 0x7f000001],
    ["192.168.1.1", 0xc0a80101],
    ["8.8.8.8", 0x08080808],
    ["255.255.255.255", 0xffffffff],
  ];
  for (const [text, n] of cases) {
    it(`R3.10: parseIp reads dotted IPv4 ${text}`, async () => {
      const { parseIp } = await loadIp();
      expect(parseIp(text)).toStrictEqual({ v: 4, n });
    });
  }
});

describe("R3.10: IPv6 text forms of RFC 4291", () => {
  const cases: ReadonlyArray<readonly [string, string, bigint]> = [
    ["full, with leading zeros", "2001:0db8:0000:0000:0000:ff00:0042:8329", 0x20010db8000000000000ff0000428329n],
    ["full, without leading zeros", "2001:db8:0:0:0:ff00:42:8329", 0x20010db8000000000000ff0000428329n],
    ["compressed in the middle", "2001:db8::ff00:42:8329", 0x20010db8000000000000ff0000428329n],
    ["upper case", "FE80::1", 0xfe800000000000000000000000000001n],
    ["the unspecified address", "::", 0n],
    ["the loopback address", "::1", 1n],
    ["compressed at the end", "1::", 1n << 112n],
    ["compressed at the end after 7 groups", "1:2:3:4:5:6:7::", 0x00010002000300040005000600070000n],
    ["compressed at the start before 7 groups", "::1:2:3:4:5:6:7", 0x00000001000200030004000500060007n],
    ["6 groups and a dotted IPv4 tail", "1:2:3:4:5:6:1.2.3.4", 0x00010002000300040005000601020304n],
    ["IPv4-mapped with a dotted tail", "::ffff:192.0.2.1", 0xffffc0000201n],
    ["IPv4-mapped in hexadecimal", "::ffff:c000:201", 0xffffc0000201n],
    ["IPv4-compatible with a dotted tail", "::192.0.2.1", 0xc0000201n],
    ["NAT64 with a dotted tail", "64:ff9b::192.0.2.33", 0x0064ff9b0000000000000000c0000221n],
  ];
  for (const [name, text, n] of cases) {
    it(`R3.10: parseIp reads the IPv6 form ${JSON.stringify(text)} (${name})`, async () => {
      const { parseIp } = await loadIp();
      expect(parseIp(text)).toStrictEqual({ v: 6, n });
    });
  }
});

describe("R3.10: bad forms give null", () => {
  const cases: readonly string[] = [
    "",
    "1.2.3",
    "1.2.3.4.5",
    "256.1.1.1",
    "1.2.3.-1",
    " 1.2.3.4",
    "1.2.3.4 ",
    "1.2.3.4/8",
    "2130706433",
    "0x7f.0.0.1",
    "example.com",
    "1:2:3:4:5:6:7:8:9",
    "1::2::3",
    ":::",
    ":1:2:3:4:5:6:7",
    "1:2:3:4:5:6:7:",
    "1::2:3:4:5:6:7:8",
    "12345::1",
    "g::1",
    "::ffff:1.2.3",
    "::ffff:256.0.0.1",
    "::1.2.3.4:5",
    "1:2:3:4:5:6:7:1.2.3.4",
    "[::1]",
    "fe80::1%eth0",
  ];
  for (const text of cases) {
    it(`R3.10: parseIp gives null for ${JSON.stringify(text)}`, async () => {
      const { parseIp } = await loadIp();
      expect(parseIp(text)).toBeNull();
    });
  }
});
