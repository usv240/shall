// The Address_Policy (design.md, "Address_Policy (address-policy.ts, ip.ts)").
// Pure code: it reads the person's address and decides which IP addresses Shall may connect to.
// The App's withDefaultScheme and the server use the same whiteSpaceTrim, SCHEME_PREFIX_RE and
// HTTP_PREFIX_RE, so they never trim or test in 2 different ways (R3.13, R3.14, D57).
// This file imports only ./ip.ts, ./limits.ts and ./ports.ts.

import { parseIp } from "./ip.ts";
import { ALLOWED_PORTS } from "./limits.ts";
import type { CheckedAddress } from "./ports.ts";

/** One White_Space character. Every White_Space code point is in the BMP, so one UTF-16 unit is enough. */
const WHITE_SPACE_CHAR_RE = /^\p{White_Space}$/u;

/**
 * White_Space_Trim (Glossary, R3.13, R3.14, D57). Removes every White_Space character at the
 * start and at the end, and keeps every other character. U+FEFF is not White_Space, so it is
 * kept, unlike String.prototype.trim. U+0085 is White_Space, so it is removed, also unlike
 * String.prototype.trim. A loop, not one regex with 2 branches, so a long run of White_Space
 * inside the text costs linear time.
 */
export function whiteSpaceTrim(s: string): string {
  let start = 0;
  let end = s.length;
  while (start < end && WHITE_SPACE_CHAR_RE.test(s[start]!)) start++;
  while (end > start && WHITE_SPACE_CHAR_RE.test(s[end - 1]!)) end--;
  return s.slice(start, end);
}

/** A scheme followed by "://", at the very start of the text (R3.13, R3.14). */
export const SCHEME_PREFIX_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//;
/** "http://" or "https://" in any letter case (R3.13). Every match is also a match of SCHEME_PREFIX_RE. */
export const HTTP_PREFIX_RE = /^https?:\/\//i;

/** The IPv4 ranges of R3.4, exactly as it names them. */
export const NON_PUBLIC_V4: readonly string[] = [
  "0.0.0.0/8",
  "127.0.0.0/8",
  "10.0.0.0/8",
  "172.16.0.0/12",
  "192.168.0.0/16",
  "100.64.0.0/10",
  "169.254.0.0/16",
  "224.0.0.0/4",
  "255.255.255.255/32",
  "192.0.2.0/24",
  "198.51.100.0/24",
  "203.0.113.0/24",
  "198.18.0.0/15",
  "240.0.0.0/4",
  "192.0.0.0/24", // the whole block, 192.0.0.9 and 192.0.0.10 included (D49)
];

/** The IPv6 ranges of R3.4, exactly as it names them. 2001::/32 (Teredo) is blocked whole. */
export const NON_PUBLIC_V6: readonly string[] = [
  "::/128",
  "::1/128",
  "fe80::/10",
  "fc00::/7",
  "ff00::/8",
  "2001:db8::/32",
  "2001:2::/48",
  "2001::/32",
  "64:ff9b:1::/48",
  "100::/64",
];

interface Range {
  readonly base: bigint;
  readonly shift: bigint;
}

/** Reads each CIDR text once. A range that does not parse is a fault in this file. */
function ranges(list: readonly string[], v: 4 | 6): readonly Range[] {
  const bits = v === 4 ? 32 : 128;
  return list.map((cidr) => {
    const [text, len] = cidr.split("/");
    const ip = parseIp(text ?? "");
    const prefix = Number(len);
    if (ip === null || ip.v !== v || !Number.isInteger(prefix) || prefix < 0 || prefix > bits) {
      throw new Error("address-policy.ts holds a range it cannot read");
    }
    const shift = BigInt(bits - prefix);
    return { base: BigInt(ip.n) >> shift, shift };
  });
}

const V4_RANGES = ranges(NON_PUBLIC_V4, 4);
const V6_RANGES = ranges(NON_PUBLIC_V6, 6);

const inAny = (n: bigint, list: readonly Range[]): boolean => list.some((r) => n >> r.shift === r.base);

const LOW_32 = 0xffffffffn;
const V4_MAPPED_HIGH = 0xffffn; // ::ffff:0:0/96, the bits above the low 32
const V4_COMPATIBLE_HIGH = 0n; // ::/96
const NAT64_HIGH = 0x64ff9bn << 64n; // 64:ff9b::/96
const SIX_TO_FOUR_TOP = 0x2002n; // 2002::/16, the top 16 bits

/**
 * True when the address is outside every range of R3.4 (R3.4, D35). The address has no brackets.
 * Text that is not an address is not public. For an IPv6 address, the IPv4 address inside the
 * IPv4-mapped, IPv4-compatible and NAT64 forms (the low 32 bits) and the 6to4 form (bits 16 to 47)
 * is checked against the IPv4 ranges too.
 */
export function isPublicAddress(s: string): boolean {
  const ip = parseIp(s);
  if (ip === null) return false;
  if (ip.v === 4) return !inAny(BigInt(ip.n), V4_RANGES);
  const n = ip.n;
  if (inAny(n, V6_RANGES)) return false;
  const high = n >> 32n;
  if (high === V4_MAPPED_HIGH || high === V4_COMPATIBLE_HIGH || high === NAT64_HIGH) {
    return !inAny(n & LOW_32, V4_RANGES);
  }
  if (n >> 112n === SIX_TO_FOUR_TOP) return !inAny((n >> 80n) & LOW_32, V4_RANGES);
  return true;
}

/**
 * Checks every address a host gave (R3.5, R4.4). An empty list gives fetch_failed. Any address
 * that is not public gives blocked_address. Otherwise the first address is the one to connect to.
 * This is the only function that makes a CheckedAddress.
 */
export function checkAddresses(
  addresses: readonly string[],
): { readonly ok: true; readonly address: CheckedAddress } | { readonly ok: false; readonly code: "fetch_failed" | "blocked_address" } {
  if (addresses.length === 0) return { ok: false, code: "fetch_failed" };
  if (!addresses.every(isPublicAddress)) return { ok: false, code: "blocked_address" };
  return { ok: true, address: addresses[0]! as CheckedAddress };
}

/**
 * Reads the person's address (R3.1, R3.2, R3.9, R3.14). In this order:
 * 1. whiteSpaceTrim, then SCHEME_PREFIX_RE on the trimmed text: no match gives bad_address. This
 *    runs before new URL, because the URL parser removes tabs and newlines anywhere in the text;
 * 2. new URL on the trimmed text: a throw or an empty host gives bad_address;
 * 3. a scheme other than http or https, a user name or password, or a port other than the
 *    scheme's one allowed port gives blocked_address.
 * An IP literal host is not refused here. The caller checks it with checkAddresses (R3.10).
 */
export function parseWebAddress(
  webAddress: string,
): { readonly ok: true; readonly url: URL } | { readonly ok: false; readonly code: "bad_address" | "blocked_address" } {
  const t = whiteSpaceTrim(webAddress);
  if (!SCHEME_PREFIX_RE.test(t)) return { ok: false, code: "bad_address" };
  let url: URL;
  try {
    url = new URL(t);
  } catch {
    return { ok: false, code: "bad_address" };
  }
  if (url.hostname === "") return { ok: false, code: "bad_address" };
  if (!passesUrlRules(url)) return { ok: false, code: "blocked_address" };
  return { ok: true, url };
}

/**
 * The scheme, credentials and port rules of R3.9. The URL parser already writes a default port as "".
 * The Web_Fetcher loop applies the same rules to each Redirect target (R3.6).
 */
export function passesUrlRules(url: URL): boolean {
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.username !== "" || url.password !== "") return false;
  return url.port === "" || url.port === String(ALLOWED_PORTS[url.protocol]);
}
