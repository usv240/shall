// Reads an IP address written as text (design.md, "Address_Policy (address-policy.ts, ip.ts)").
// Pure code with no imports. The Address_Policy uses it for the range checks of R3.4 and for
// IP literal hosts (R3.10).
//
// parseIp accepts:
// - dotted-quad IPv4: 4 decimal parts from 0 to 255;
// - every IPv6 text form of RFC 4291 section 2.2: 8 groups of 1 to 4 hexadecimal digits in any
//   letter case, one "::" for a run of zero groups, and a dotted IPv4 tail in place of the last
//   2 groups.
// Anything else gives null: brackets, zone ids such as "%eth0", a prefix length, white space,
// and the decimal, octal and hexadecimal IPv4 forms the URL parser reads before this runs.
// A decimal part with a leading zero, such as "010", also gives null, because some readers take
// it as octal. A null address is never public, so this choice only ever blocks.

export type ParsedIp = { readonly v: 4; readonly n: number } | { readonly v: 6; readonly n: bigint };

const DEC_OCTET_RE = /^(?:0|[1-9][0-9]{0,2})$/;
const HEX_GROUP_RE = /^[0-9a-fA-F]{1,4}$/;

/** Reads an address, or gives null. n is the address as an unsigned value. */
export function parseIp(s: string): ParsedIp | null {
  if (s.includes(":")) {
    const n = parseV6(s);
    return n === null ? null : { v: 6, n };
  }
  const n = parseV4(s);
  return n === null ? null : { v: 4, n };
}

/** Dotted-quad IPv4 as an unsigned 32-bit value, or null. */
function parseV4(s: string): number | null {
  const parts = s.split(".");
  if (parts.length !== 4) return null;
  let n = 0;
  for (const p of parts) {
    if (!DEC_OCTET_RE.test(p)) return null;
    const octet = Number(p);
    if (octet > 255) return null;
    n = n * 256 + octet;
  }
  return n;
}

/** IPv6 text as an unsigned 128-bit value, or null. */
function parseV6(s: string): bigint | null {
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const compressed = halves.length === 2;
  const head = groupsOf(halves[0]!);
  const tail = compressed ? groupsOf(halves[1]!) : [];
  if (head === null || tail === null) return null;

  // A dotted IPv4 tail may only be the last part of the text, and stands for 2 groups.
  // So "1.2.3.4::" gives null: its dotted part comes before the "::".
  const all = [...head, ...tail];
  const lastOfText = compressed && tail.length === 0 ? -1 : all.length - 1;
  const values: number[] = [];
  for (let i = 0; i < all.length; i++) {
    const g = all[i]!;
    if (g.includes(".")) {
      if (i !== lastOfText) return null;
      const v4 = parseV4(g);
      if (v4 === null) return null;
      values.push(Math.floor(v4 / 0x10000), v4 % 0x10000);
    } else {
      if (!HEX_GROUP_RE.test(g)) return null;
      values.push(parseInt(g, 16));
    }
  }

  // The head's values come first, then the zero run, then the tail's values.
  const headCount = valueCount(head);
  const missing = 8 - values.length;
  if (compressed ? missing < 1 : missing !== 0) return null;
  const full = [...values.slice(0, headCount), ...Array<number>(missing).fill(0), ...values.slice(headCount)];

  let n = 0n;
  for (const v of full) n = (n << 16n) | BigInt(v);
  return n;
}

/** The parts between single colons. An empty text has no parts. An empty part gives null. */
function groupsOf(text: string): string[] | null {
  if (text === "") return [];
  const parts = text.split(":");
  return parts.some((p) => p === "") ? null : parts;
}

/** How many 16-bit values a list of parts stands for. */
function valueCount(parts: readonly string[]): number {
  return parts.reduce((c, p) => c + (p.includes(".") ? 2 : 1), 0);
}
