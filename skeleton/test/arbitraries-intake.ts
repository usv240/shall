// Shared fast-check generators for spec 02-intake-and-extraction. See design.md, "Testing Strategy",
// "Generators". skeleton/test/arbitraries.ts re-exports this file, so tests import one shared module.
//
// Rules for this file:
// - It imports no code under test. Each rule a generator needs (the R3.4 ranges, the scheme prefix,
//   White_Space_Trim, the OCR box tolerance check) is its own copy, written from requirements.md.
//   Limit constants come from limits.ts, because they are fixed values.
// - It holds no literal U+2013, U+2014 or U+2212 character (D52). Every dash, minus sign and special
//   space is built with an escape.
// - Large values stay cheap. A file is described by its head and its size, and fileBytes builds its
//   bytes only when a test asks. Bodies and pages above a limit are views of one shared buffer, so a
//   sample above 10 MB costs no new memory. Callers must not write to those bytes.
// - It does not import skeleton/test/arbitraries.ts. That file re-exports this one, and the cycle
//   would read spec 01 generators before they exist.

import fc from "fast-check";
import {
  MAX_DOCUMENT_CHARS,
  MAX_FETCH_BYTES,
  MAX_IMAGE_BYTES,
  MAX_OCR_PAGES,
  MAX_PDF_PAGES,
  MAX_REDIRECTS,
  OCR_BOX_TOLERANCE,
  OCR_PAGE_TIMEOUT_MS,
  TEXTRACT_SYNC_MAX_BYTES,
} from "../src/intake/limits.ts";
import type { ModelOutput, RawIntakeRequest, RawOcrWord, SourceKind } from "../src/intake/ports.ts";
import type { Document, FieldDecl, FieldType, OcrBox, RulePack } from "../src/types.ts";
import type { OcrPageScript } from "./fakes/ocr.ts";
import type { PdfReadScript, SplitScript } from "./fakes/pdf.ts";
import type { ResponseScript } from "./fakes/transport.ts";
import { STATE_CODES } from "./state-codes.ts";

// ---------- Characters, built with escapes (D52) ----------

const EN_DASH = "\u2013";
const MINUS_SIGN = "\u2212";
const NBSP = "\u00A0";
const NEL = "\u0085";
const LINE_SEPARATOR = "\u2028";
const IDEOGRAPHIC_SPACE = "\u3000";
const BOM = "\uFEFF";
const SOFT_HYPHEN = "\u00AD";

// ---------- Bytes ----------

const encoder = new TextEncoder();
const utf8 = (s: string): Uint8Array<ArrayBuffer> => encoder.encode(s);
const ascii = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));

let sharedBuffer: Uint8Array<ArrayBuffer> | null = null;

/** A read-only view of n zero bytes. Every caller shares one buffer, made once. */
function sharedBytes(n: number): Uint8Array<ArrayBuffer> {
  const need = Math.max(n, TEXTRACT_SYNC_MAX_BYTES + 1, MAX_FETCH_BYTES + 1);
  if (sharedBuffer === null || sharedBuffer.length < need) sharedBuffer = new Uint8Array(need);
  return sharedBuffer.subarray(0, n);
}

/** Splits bytes into chunks at the given cut points. The chunks are views, not copies. */
function chunksOf(b: Uint8Array<ArrayBuffer>, cuts: readonly number[]): Uint8Array<ArrayBuffer>[] {
  const at = [...new Set(cuts.map((c) => c % (b.length + 1)))].sort((x, y) => x - y);
  const out: Uint8Array<ArrayBuffer>[] = [];
  let from = 0;
  for (const c of [...at, b.length]) {
    if (c > from) out.push(b.subarray(from, c));
    from = Math.max(from, c);
  }
  return out;
}

// ---------- White_Space and address text (R3.13, R3.14, R10.9) ----------

/** The White_Space characters that tests name. */
const NAMED_WHITE_SPACE = [" ", "\t", "\n", NEL, NBSP, LINE_SEPARATOR, IDEOGRAPHIC_SPACE] as const;
/** The other White_Space characters. U+FEFF is not White_Space and is never here. */
const OTHER_WHITE_SPACE = [
  "\u000B", "\u000C", "\r", "\u1680", "\u2029", "\u202F", "\u205F",
  ...Array.from({ length: 11 }, (_, i) => String.fromCharCode(0x2000 + i)),
];

/** Runs of 1 to 4 White_Space characters, mostly the named ones. */
export const arbWhiteSpaceRun: fc.Arbitrary<string> = fc
  .array(
    fc.oneof(
      { weight: 4, arbitrary: fc.constantFrom(...NAMED_WHITE_SPACE) },
      { weight: 1, arbitrary: fc.constantFrom(...OTHER_WHITE_SPACE) },
    ),
    { minLength: 1, maxLength: 4 },
  )
  .map((cs) => cs.join(""));

const WHITE_SPACE_CHAR = /^\p{White_Space}$/u;

/** White_Space_Trim from the Glossary, this file's own copy. */
function whiteSpaceTrimCopy(s: string): string {
  let a = 0;
  let b = s.length;
  while (a < b && WHITE_SPACE_CHAR.test(s[a]!)) a++;
  while (b > a && WHITE_SPACE_CHAR.test(s[b - 1]!)) b--;
  return s.slice(a, b);
}

/** A scheme and "://" at the start (R3.13, R3.14), this file's own copy. */
const SCHEME_PREFIX = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//;

const HOSTS = ["example.com", "www.example.com", "gpl.example.org", "jobs.example.net", "example.test", "a.b.example.co"] as const;
const arbPath = fc.array(fc.stringMatching(/^[a-z0-9]{1,8}$/), { maxLength: 3 }).map((ps) => `/${ps.join("/")}`);
const arbQuery = fc.option(fc.stringMatching(/^[a-z]{1,5}=[a-z0-9]{1,5}$/), { nil: undefined });

/** Absolute http and https addresses with a host, no credentials and the default port. */
export const arbWebAddress: fc.Arbitrary<string> = fc
  .tuple(fc.constantFrom("http", "https"), fc.constantFrom(...HOSTS), arbPath, arbQuery)
  .map(([scheme, host, path, q]) => `${scheme}://${host}${path}${q === undefined ? "" : `?${q}`}`);

const arbHostAndPath = fc.tuple(fc.constantFrom(...HOSTS), arbPath).map(([h, p]) => `${h}${p}`);
const arbEdgeOrNothing = fc.oneof(fc.constant(""), arbWhiteSpaceRun);

/** Texts with no scheme and "://" after White_Space_Trim, so the server gives bad_address (R3.14). */
export const arbNoSchemeText: fc.Arbitrary<string> = fc
  .tuple(
    arbEdgeOrNothing,
    fc.oneof(
      // A tab inside the scheme.
      fc.tuple(fc.constantFrom("https", "http", "ftp", "wss"), fc.nat(), arbHostAndPath).map(([scheme, k, rest]) => {
        const i = 1 + (k % (scheme.length - 1));
        return `${scheme.slice(0, i)}\t${scheme.slice(i)}://${rest}`;
      }),
      // A U+FEFF before the scheme. White_Space_Trim keeps it.
      fc.tuple(fc.constantFrom("https", "http"), arbHostAndPath).map(([scheme, rest]) => `${BOM}${scheme}://${rest}`),
      // "scheme:" with no "//".
      fc.constantFrom("https:example.com", "http:/example.com/gpl", "mailto:info@example.com", "HTTPS:example.com", "ftp:x"),
      // No scheme at all.
      fc.constantFrom("example.com", "example.com/gpl", "localhost:8080", "//example.com/x", "", "www.example.com:443/x", "ht tps://example.com", "3https://x"),
      fc.string({ unit: "binary", maxLength: 30 }),
    ),
    arbEdgeOrNothing,
  )
  .map(([a, core, b]) => `${a}${core}${b}`)
  .filter((s) => !SCHEME_PREFIX.test(whiteSpaceTrimCopy(s)));

/** Any address text a person might type, for P17. */
export const arbAddressText: fc.Arbitrary<string> = fc
  .tuple(
    fc.oneof(fc.constant(""), arbWhiteSpaceRun, fc.constant(BOM), arbWhiteSpaceRun.map((w) => `${BOM}${w}`)),
    fc.oneof(
      // "http" or "https" in a random letter case.
      fc
        .tuple(fc.constantFrom("http", "https"), fc.array(fc.boolean(), { minLength: 5, maxLength: 5 }), arbHostAndPath)
        .map(([scheme, upper, rest]) => `${[...scheme].map((c, i) => (upper[i] === true ? c.toUpperCase() : c)).join("")}://${rest}`),
      fc.constantFrom("ftp://example.com/x", "file:///etc/hosts", "ws://example.com", "git+ssh://example.com/r", "javascript://x"),
      fc.constantFrom("localhost:8080", "example.com:443/x", "example.com:80", "127.0.0.1:22/"),
      fc.constantFrom("https:example.com", "mailto:info@example.com", "javascript:alert(1)", "http:/example.com"),
      arbHostAndPath,
      fc.string({ unit: "binary", maxLength: 30 }),
      fc.string({ unit: "grapheme", maxLength: 10 }),
    ),
    fc.oneof(fc.constant(""), arbWhiteSpaceRun, fc.constant(BOM)),
  )
  .map(([a, core, b]) => `${a}${core}${b}`);

// ---------- IP addresses (R3.4, R3.10) ----------

/** The non-public ranges of R3.4, this file's own copy. */
const NON_PUBLIC_V4 = [
  "0.0.0.0/8", "127.0.0.0/8", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "100.64.0.0/10",
  "169.254.0.0/16", "224.0.0.0/4", "255.255.255.255/32", "192.0.2.0/24", "198.51.100.0/24",
  "203.0.113.0/24", "198.18.0.0/15", "240.0.0.0/4", "192.0.0.0/24",
] as const;
const NON_PUBLIC_V6 = [
  "::/128", "::1/128", "fe80::/10", "fc00::/7", "ff00::/8", "2001:db8::/32", "2001:2::/48",
  "2001::/32", "64:ff9b:1::/48", "100::/64",
] as const;

export type AddressForm = "ipv4" | "ipv6" | "mapped" | "compatible" | "nat64" | "6to4";
/** `range` is the R3.4 range the address lies in. For an embedded form it is the IPv4 range of the embedded address. */
export interface GeneratedNonPublicAddress {
  readonly address: string;
  readonly range: string;
  readonly form: AddressForm;
}

function v4Value(s: string): number {
  const p = s.split(".").map(Number);
  return ((p[0]! << 24) >>> 0) + (p[1]! << 16) + (p[2]! << 8) + p[3]!;
}

/** Reads the "::" forms used in the range list. */
function v6Value(s: string): bigint {
  const halves = s.split("::");
  const groups = (h: string | undefined) => (h === undefined || h === "" ? [] : h.split(":"));
  const head = groups(halves[0]);
  const tail = groups(halves[1]);
  const all = halves.length === 1 ? head : [...head, ...Array<string>(8 - head.length - tail.length).fill("0"), ...tail];
  return all.reduce((n, g) => (n << 16n) | BigInt(parseInt(g, 16)), 0n);
}

const v4Text = (n: number): string => `${n >>> 24}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;

type V6Style = "full" | "compressed" | "dotted";

/** IPv6 text in full form, with the longest run of zero groups as "::", or with a dotted IPv4 tail. */
function v6Text(n: bigint, style: V6Style): string {
  const groups = Array.from({ length: 8 }, (_, i) => Number((n >> BigInt(112 - 16 * i)) & 0xffffn));
  if (style === "dotted") return `${groups.slice(0, 6).map((g) => g.toString(16)).join(":")}:${v4Text(Number(n & 0xffffffffn))}`;
  const hex = groups.map((g) => g.toString(16));
  if (style === "full") return hex.join(":");
  let best = -1;
  let bestLen = 0;
  for (let i = 0; i < 8; ) {
    if (groups[i] !== 0) {
      i++;
      continue;
    }
    let j = i;
    while (j < 8 && groups[j] === 0) j++;
    if (j - i > bestLen) [best, bestLen] = [i, j - i];
    i = j;
  }
  if (bestLen < 2) return hex.join(":");
  return `${hex.slice(0, best).join(":")}::${hex.slice(best + bestLen).join(":")}`;
}

function arbV4In(cidr: string): fc.Arbitrary<number> {
  const [base, len] = cidr.split("/") as [string, string];
  const hostBits = 32 - Number(len);
  return fc.integer({ min: 0, max: 2 ** hostBits - 1 }).map((off) => v4Value(base) + off);
}

function arbV6In(cidr: string): fc.Arbitrary<bigint> {
  const [base, len] = cidr.split("/") as [string, string];
  const hostBits = BigInt(128 - Number(len));
  return fc.bigInt({ min: 0n, max: (1n << hostBits) - 1n }).map((off) => v6Value(base) + off);
}

const arbV4NonPublic = fc.constantFrom(...NON_PUBLIC_V4).chain((range) => arbV4In(range).map((n) => ({ range, n })));

const EMBED_FORMS = ["mapped", "compatible", "nat64", "6to4"] as const;

function embed(form: (typeof EMBED_FORMS)[number], v4: number, low80: bigint): bigint {
  const v = BigInt(v4);
  switch (form) {
    case "mapped":
      return (0xffffn << 32n) | v;
    case "compatible":
      return v;
    case "nat64":
      return (0x64n << 112n) | (0xff9bn << 96n) | v;
    case "6to4":
      return (0x2002n << 112n) | (v << 80n) | low80;
  }
}

/** Addresses in every non-public range of R3.4, and IPv6 forms that embed a non-public IPv4 address. */
export const arbNonPublicAddress: fc.Arbitrary<GeneratedNonPublicAddress> = fc.oneof(
  { weight: 3, arbitrary: arbV4NonPublic.map(({ range, n }) => ({ address: v4Text(n), range, form: "ipv4" as const })) },
  {
    weight: 2,
    arbitrary: fc
      .constantFrom(...NON_PUBLIC_V6)
      .chain((range) => fc.tuple(arbV6In(range), fc.constantFrom<V6Style>("full", "compressed")).map(([n, st]) => ({ address: v6Text(n, st), range, form: "ipv6" as const }))),
  },
  {
    weight: 2,
    arbitrary: fc
      .tuple(fc.constantFrom(...EMBED_FORMS), arbV4NonPublic, fc.bigInt({ min: 0n, max: (1n << 80n) - 1n }), fc.constantFrom<V6Style>("full", "compressed", "dotted"))
      .map(([form, { range, n }, low, st]) => ({ address: v6Text(embed(form, n, low), st), range, form })),
  },
);

/** First octets that put an IPv4 address outside every R3.4 range, whatever the other 3 octets are. */
const PUBLIC_FIRST_OCTETS = [1, 8, 9, 23, 31, 45, 52, 64, 77, 93, 104, 128, 151, 185, 199, 212, 223] as const;

const arbPublicV4 = fc
  .tuple(fc.constantFrom(...PUBLIC_FIRST_OCTETS), fc.integer({ min: 0, max: 0xffffff }))
  .map(([a, rest]) => ((a << 24) >>> 0) + rest);

/** 2600::/8 holds no R3.4 range and no embedded form. */
const arbPublicV6 = fc.tuple(fc.integer({ min: 0x2600, max: 0x26ff }), fc.bigInt({ min: 0n, max: (1n << 112n) - 1n })).map(([g, rest]) => (BigInt(g) << 112n) | rest);

/** Addresses outside every R3.4 range, IPv4 and IPv6. */
export const arbPublicAddress: fc.Arbitrary<string> = fc.oneof(
  arbPublicV4.map(v4Text),
  fc.tuple(arbPublicV6, fc.constantFrom<V6Style>("full", "compressed")).map(([n, st]) => v6Text(n, st)),
);

export type LiteralNotation = "dotted" | "decimal" | "octal" | "hex" | "short" | "bracketed";
/** `host` is the URL host text. `address` is the address it stands for: dotted IPv4, or IPv6 text without brackets. */
export interface GeneratedIpLiteral {
  readonly host: string;
  readonly address: string;
  readonly notation: LiteralNotation;
}

const octets = (n: number): number[] => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const arbAnyV4 = fc.oneof(arbV4NonPublic.map((x) => x.n), arbPublicV4);

/** IP literal hosts in every notation the WHATWG URL parser accepts (R3.10). */
export const arbIpLiteral: fc.Arbitrary<GeneratedIpLiteral> = fc.oneof(
  fc
    .tuple(arbAnyV4, fc.constantFrom<Exclude<LiteralNotation, "bracketed">>("dotted", "decimal", "octal", "hex", "short"), fc.boolean())
    .map(([n, notation, alt]) => {
      const o = octets(n);
      let host: string;
      switch (notation) {
        case "dotted":
          host = v4Text(n);
          break;
        case "decimal":
          host = String(n);
          break;
        case "octal":
          host = o.map((p) => `0${p.toString(8)}`).join(".");
          break;
        case "hex":
          host = alt ? `0x${n.toString(16)}` : o.map((p) => `0X${p.toString(16)}`).join(".");
          break;
        case "short":
          host = alt ? `${o[0]}.${n & 0xffffff}` : `${o[0]}.${o[1]}.${n & 0xffff}`;
          break;
      }
      return { host, address: v4Text(n), notation };
    }),
  fc
    .tuple(fc.oneof(arbNonPublicAddress.filter((g) => g.form !== "ipv4").map((g) => g.address), arbPublicV6.map((n) => v6Text(n, "compressed"))))
    .map(([address]) => ({ host: `[${address}]`, address, notation: "bracketed" as const })),
);

// ---------- Redirects and fetch responses (R3.6, R3.7, R3.11, R3.12, R4) ----------

export interface GeneratedRedirectChain {
  readonly start: string;
  readonly locations: readonly string[];
}

const arbLocation = fc.oneof(
  { weight: 3, arbitrary: arbWebAddress },
  { weight: 3, arbitrary: fc.constantFrom("/next", "/a/b?c=1", "next.html", "../up", "?page=2", "//other.example.com/x") },
  // Locations with no host: the first 2 do not parse, the third parses with an empty host.
  { weight: 1, arbitrary: fc.constantFrom("http://", "https://", "file:///etc/hosts") },
);

/** A start address and 0 to MAX_REDIRECTS + 1 Locations, each length equally likely. */
export const arbRedirectChain: fc.Arbitrary<GeneratedRedirectChain> = fc
  .tuple(arbWebAddress, fc.integer({ min: 0, max: MAX_REDIRECTS + 1 }))
  .chain(([start, n]) => fc.array(arbLocation, { minLength: n, maxLength: n }).map((locations) => ({ start, locations })));

const ACCEPTED_CONTENT_TYPES = [
  "text/html", "Text/HTML", "TEXT/HTML", "text/html; charset=utf-8", "text/html;charset=ISO-8859-1",
  "application/xhtml+xml", "Application/XHTML+XML; charset=utf-8", "application/pdf", "APPLICATION/PDF",
  "application/pdf; name=gpl.pdf",
] as const;
const OTHER_CONTENT_TYPES = ["text/plain", "application/json", "image/png", "application/octet-stream", "text/csv; charset=utf-8", "text/htmlx"] as const;

const arbBody: fc.Arbitrary<Uint8Array<ArrayBuffer>> = fc.oneof(
  { weight: 2, arbitrary: fc.constant(MAX_FETCH_BYTES).map(sharedBytes) },
  { weight: 2, arbitrary: fc.constant(MAX_FETCH_BYTES + 1).map(sharedBytes) },
  { weight: 3, arbitrary: fc.uint8Array({ maxLength: 1024 }).map((b) => new Uint8Array(b)) },
  { weight: 1, arbitrary: fc.integer({ min: 1025, max: 65_536 }).map(sharedBytes) },
);

/** 200 responses with bodies around MAX_FETCH_BYTES, in 1 or more chunks, and accepted and other content types. */
export const arbFetchResponse: fc.Arbitrary<ResponseScript> = fc
  .tuple(
    arbBody,
    fc.array(fc.nat(), { maxLength: 3 }),
    fc.oneof(
      { weight: 6, arbitrary: fc.constantFrom<string | undefined>(...ACCEPTED_CONTENT_TYPES) },
      { weight: 3, arbitrary: fc.constantFrom<string | undefined>(...OTHER_CONTENT_TYPES) },
      { weight: 1, arbitrary: fc.constant<string | undefined>(undefined) },
    ),
  )
  .map(([body, cuts, contentType]) => {
    const chunks = chunksOf(body, cuts);
    return contentType === undefined ? { status: 200, chunks } : { status: 200, contentType, chunks };
  });

// ---------- Files and photos (R1.7, R1.8, R7) ----------

export type FileKind = "jpeg" | "png" | "heic" | "other" | "pdf";
/** A file described by its first bytes and its size, so a 4 MB photo costs nothing until fileBytes builds it. */
export interface GeneratedFile {
  readonly kind: FileKind;
  readonly head: Uint8Array<ArrayBuffer>;
  readonly size: number;
}

/** Exactly `size` bytes that start with the head. The rest are zeros. */
export function fileBytes(f: GeneratedFile): Uint8Array<ArrayBuffer> {
  const b = new Uint8Array(f.size);
  b.set(f.head.subarray(0, f.size));
  return b;
}

const JPEG_HEADS = [
  [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46],
  [0xff, 0xd8, 0xff, 0xe1, 0x00, 0x20, 0x45, 0x78],
];
const PNG_HEAD = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const HEIC_HEADS = [
  [0x00, 0x00, 0x00, 0x18, ...ascii("ftypheic")],
  [0x00, 0x00, 0x00, 0x1c, ...ascii("ftypmif1")],
];
const OTHER_HEADS = [
  ascii("GIF89a\x01\x00"),
  [0x42, 0x4d, 0x36, 0x00, 0x00, 0x00, 0x00, 0x00],
  ascii("RIFF\x10\x00\x00\x00WEBP"),
  ascii("II*\x00\x08\x00\x00\x00"),
  ascii("<html>  "),
];
const PDF_HEAD = ascii("%PDF-1.7\n");

const startsWithBytes = (b: Uint8Array, head: readonly number[]) => head.every((x, i) => b[i] === x);

/** This file's own reading of a head, for the random "other" heads. */
function headKind(b: Uint8Array): FileKind {
  if (startsWithBytes(b, ascii("%PDF-"))) return "pdf";
  if (startsWithBytes(b, [0xff, 0xd8, 0xff])) return "jpeg";
  if (startsWithBytes(b, PNG_HEAD)) return "png";
  if (startsWithBytes(b.subarray(4), ascii("ftyp"))) return "heic";
  return "other";
}

type PhotoKind = Exclude<FileKind, "pdf">;

const arbPhotoHead: fc.Arbitrary<{ kind: PhotoKind; head: Uint8Array<ArrayBuffer> }> = fc.oneof(
  fc.constantFrom(...JPEG_HEADS).map((h) => ({ kind: "jpeg" as const, head: new Uint8Array(h) })),
  fc.constant(PNG_HEAD).map((h) => ({ kind: "png" as const, head: new Uint8Array(h) })),
  fc.constantFrom(...HEIC_HEADS).map((h) => ({ kind: "heic" as const, head: new Uint8Array(h) })),
  fc.oneof(
    fc.constantFrom(...OTHER_HEADS).map((h) => new Uint8Array(h)),
    fc.uint8Array({ minLength: 8, maxLength: 8 }).map((b) => new Uint8Array(b)).filter((b) => headKind(b) === "other"),
  ).map((head) => ({ kind: "other" as const, head })),
);

const arbFileSize = (minSize: number): fc.Arbitrary<number> =>
  fc.oneof(
    { weight: 4, arbitrary: fc.integer({ min: minSize, max: 4096 }) },
    { weight: 1, arbitrary: fc.constant(MAX_IMAGE_BYTES) },
    { weight: 1, arbitrary: fc.constant(MAX_IMAGE_BYTES + 1) },
    { weight: 1, arbitrary: fc.integer({ min: MAX_IMAGE_BYTES + 2, max: 2 * MAX_IMAGE_BYTES }) },
  );

const arbPhotoFile: fc.Arbitrary<GeneratedFile> = arbPhotoHead.chain(({ kind, head }) => arbFileSize(head.length).map((size) => ({ kind, head, size })));
const arbPdfFile: fc.Arbitrary<GeneratedFile> = arbFileSize(PDF_HEAD.length).map((size) => ({ kind: "pdf" as const, head: new Uint8Array(PDF_HEAD), size }));

/** Small photo bytes: a head of the kind, then 0 to 32 random bytes. Never a PDF. */
export const arbPhotoBytes: fc.Arbitrary<{ readonly kind: PhotoKind; readonly bytes: Uint8Array<ArrayBuffer> }> = fc
  .tuple(arbPhotoHead, fc.uint8Array({ maxLength: 32 }))
  .map(([{ kind, head }, tail]) => {
    const bytes = new Uint8Array(head.length + tail.length);
    bytes.set(head);
    bytes.set(tail, head.length);
    return { kind, bytes };
  });

export interface GeneratedPhotoList {
  /** The photos alone, in order. None has a %PDF- head. */
  readonly photos: readonly GeneratedFile[];
  /** The PDFs alone, in order. */
  readonly pdfs: readonly GeneratedFile[];
  /** The index in `files` of each PDF, in order. */
  readonly pdfPositions: readonly number[];
  /** Photos and PDFs together, in the order the person gave them. */
  readonly files: readonly GeneratedFile[];
}

/** 1 to 2 times MAX_OCR_PAGES photos, with 0 to 3 PDFs mixed in at any position (D63, for P20). */
export const arbPhotoList: fc.Arbitrary<GeneratedPhotoList> = fc
  .tuple(
    fc.integer({ min: 1, max: 2 * MAX_OCR_PAGES }),
    fc.oneof({ weight: 2, arbitrary: fc.constant(0) }, { weight: 3, arbitrary: fc.integer({ min: 1, max: 3 }) }),
  )
  .chain(([n, k]) =>
    fc.tuple(
      fc.array(arbPhotoFile, { minLength: n, maxLength: n }),
      fc.array(arbPdfFile, { minLength: k, maxLength: k }),
      fc.uniqueArray(fc.integer({ min: 0, max: n + k - 1 }), { minLength: k, maxLength: k }),
    ),
  )
  .map(([photos, pdfs, positions]) => {
    const pdfPositions = [...positions].sort((a, b) => a - b);
    const at = new Set(pdfPositions);
    const files: GeneratedFile[] = [];
    let p = 0;
    let d = 0;
    for (let i = 0; i < photos.length + pdfs.length; i++) files.push(at.has(i) ? pdfs[d++]! : photos[p++]!);
    return { photos, pdfs, pdfPositions, files };
  });

/** Positive integer image sizes: landscape, portrait, square, a side of 1, and above MAX_PHOTO_LONG_SIDE_PX. */
export const arbImageSize: fc.Arbitrary<{ readonly width: number; readonly height: number }> = fc.oneof(
  fc.record({ width: fc.integer({ min: 1, max: 12_000 }), height: fc.integer({ min: 1, max: 12_000 }) }),
  fc.integer({ min: 1, max: 9_000 }).map((s) => ({ width: s, height: s })),
  fc.tuple(fc.integer({ min: 1, max: 12_000 }), fc.boolean()).map(([s, wide]) => (wide ? { width: s, height: 1 } : { width: 1, height: s })),
);

const arbPdfBytes = fc.integer({ min: 0, max: 999 }).map((i) => utf8(`%PDF-1.7\n% fake ${i}\n`));

// ---------- Pasted text (R2) ----------

const FILLER_UNIT = "Casket $1,200.00. Burial vault $950.00.\n";
let fillerText: string | null = null;

/** A non-blank text of exactly n units, n at most MAX_DOCUMENT_CHARS + 1. Every call slices one shared string. */
function filler(n: number): string {
  if (fillerText === null) fillerText = FILLER_UNIT.repeat(Math.ceil((MAX_DOCUMENT_CHARS + 1) / FILLER_UNIT.length)).slice(0, MAX_DOCUMENT_CHARS + 1);
  return fillerText.slice(0, n);
}

const BLANK_TEXT_CHARS = [" ", "\t", "\n", "\r\n", NBSP, IDEOGRAPHIC_SPACE, LINE_SEPARATOR] as const;
const arbLineWord = fc.stringMatching(/^[A-Za-z0-9$,. ]{0,19}[A-Za-z0-9$,.]$/);

/** Pasted texts: short, blank, exactly MAX_DOCUMENT_CHARS, one unit more, and mixed line endings. */
export const arbPastedText: fc.Arbitrary<string> = fc.oneof(
  { weight: 3, arbitrary: fc.oneof(fc.string({ maxLength: 100 }), fc.string({ unit: "binary", maxLength: 100 })) },
  { weight: 2, arbitrary: fc.array(fc.constantFrom(...BLANK_TEXT_CHARS), { minLength: 1, maxLength: 10 }).map((cs) => cs.join("")) },
  {
    weight: 2,
    arbitrary: fc.tuple(fc.string({ maxLength: 20 }), fc.constantFrom(MAX_DOCUMENT_CHARS, MAX_DOCUMENT_CHARS + 1)).map(([p, n]) => `${p}${filler(n - p.length)}`),
  },
  { weight: 2, arbitrary: fc.tuple(arbLineWord, arbLineWord, arbLineWord).map(([a, b, c]) => `${a}\r\n${b}\n${c}`) },
);

// ---------- Requests (R1.7, R1.8) ----------

const arbPhotoFileBytes = arbPhotoBytes.map((p) => p.bytes);
const arbRequestText = fc.oneof(fc.string({ minLength: 1, maxLength: 40 }), fc.constantFrom("Casket $1,200.00", "  ", "\n"));
const arbRequestAddress = fc.oneof(arbWebAddress, arbAddressText);

/** Raw requests of every shape, including ones R1.7 and R1.8 refuse. */
export const arbRawIntakeRequest: fc.Arbitrary<RawIntakeRequest> = fc.oneof(
  fc.constant<RawIntakeRequest>({}),
  fc.constant<RawIntakeRequest>({ files: [] }),
  fc.constant<RawIntakeRequest>({ text: "" }),
  arbRequestText.map((text): RawIntakeRequest => ({ text })),
  arbRequestAddress.map((webAddress): RawIntakeRequest => ({ webAddress })),
  arbPdfBytes.map((b): RawIntakeRequest => ({ files: [b] })),
  fc.array(arbPhotoFileBytes, { minLength: 1, maxLength: MAX_OCR_PAGES + 2 }).map((files): RawIntakeRequest => ({ files })),
  fc.array(arbPdfBytes, { minLength: 2, maxLength: 3 }).map((files): RawIntakeRequest => ({ files })),
  fc.tuple(arbPdfBytes, fc.array(arbPhotoFileBytes, { minLength: 1, maxLength: 3 }), fc.nat()).map(([pdf, photos, k]): RawIntakeRequest => {
    const i = k % (photos.length + 1);
    return { files: [...photos.slice(0, i), pdf, ...photos.slice(i)] };
  }),
  fc
    .record(
      {
        text: fc.oneof(fc.constant(""), arbRequestText),
        webAddress: arbRequestAddress,
        files: fc.oneof(fc.constant([] as Uint8Array[]), fc.array(fc.oneof(arbPhotoFileBytes, arbPdfBytes), { minLength: 1, maxLength: 3 })),
      },
      { requiredKeys: [] },
    )
    .filter((r) => Object.keys(r).length >= 2)
    .map((r) => r as RawIntakeRequest),
);

// ---------- Configuration (R1.11, R9.11 to R9.13) ----------

export type IntakeEnv = Readonly<Record<string, string | undefined>>;

const GOOD_MODEL_IDS = ["us.anthropic.claude-haiku-5-5", "us.fake-model"] as const;
const TEXTRACT_REGIONS = ["us-east-1", "us-east-2", "us-west-2"] as const;
const GOOD_TOOL_CHOICES = [undefined, "", "tool", "any"] as const;

/** An environment map with every undefined value left out, so "unset" means the key is absent. */
function envOf(parts: Readonly<Record<string, string | undefined>>): IntakeEnv {
  return Object.fromEntries(Object.entries(parts).filter(([, v]) => v !== undefined));
}

/** Valid maps for readConfig, with the tool choice unset, empty, "tool" or "any". */
export const arbGoodConfig: fc.Arbitrary<IntakeEnv> = fc
  .record({
    model: fc.constantFrom(...GOOD_MODEL_IDS),
    textract: fc.constantFrom(...TEXTRACT_REGIONS),
    tool: fc.constantFrom<string | undefined>(...GOOD_TOOL_CHOICES),
  })
  .map(({ model, textract, tool }) =>
    envOf({ SHALL_BEDROCK_MODEL_ID: model, SHALL_BEDROCK_REGION: "us-east-1", SHALL_TEXTRACT_REGION: textract, SHALL_BEDROCK_TOOL_CHOICE: tool }),
  );

const slot = (good: readonly (string | undefined)[], bad: readonly (string | undefined)[]) =>
  fc.oneof(
    fc.constantFrom(...good).map((v) => ({ v, bad: false })),
    fc.constantFrom(...bad).map((v) => ({ v, bad: true })),
  );

/** Maps with at least one fault of R1.11 or R9.11 to R9.13, alone or with others. */
export const arbBadConfig: fc.Arbitrary<IntakeEnv> = fc
  .record({
    model: slot(GOOD_MODEL_IDS, [undefined, "", "US.anthropic.claude-haiku-5-5", "global.anthropic.claude-haiku-5-5", "anthropic.claude-haiku-5-5", "eu.anthropic.claude-haiku-5-5"]),
    region: slot(["us-east-1"], [undefined, "", "us-west-2", "us-east-1 ", "eu-west-1", "US-EAST-1"]),
    textract: slot(TEXTRACT_REGIONS, [undefined, ""]),
    tool: slot(GOOD_TOOL_CHOICES, ["Tool", "none", " tool", "auto", "TOOL"]),
  })
  .filter((r) => r.model.bad || r.region.bad || r.textract.bad || r.tool.bad)
  .map((r) =>
    envOf({ SHALL_BEDROCK_MODEL_ID: r.model.v, SHALL_BEDROCK_REGION: r.region.v, SHALL_TEXTRACT_REGION: r.textract.v, SHALL_BEDROCK_TOOL_CHOICE: r.tool.v }),
  );

// ---------- App drafts (R1.10) ----------

export interface GeneratedIntakeDraft {
  readonly chosen: SourceKind;
  readonly text: string;
  readonly webAddress: string;
  readonly pdf: Blob | null;
  readonly photos: readonly Blob[];
}

/** Drafts with every part filled, so a test can check that only the chosen kind is sent. */
export const arbIntakeDraft: fc.Arbitrary<GeneratedIntakeDraft> = fc.record({
  chosen: fc.constantFrom<SourceKind>("pasted_text", "web_address", "pdf", "photos"),
  text: fc.string({ minLength: 1, maxLength: 40 }),
  webAddress: fc.oneof(arbWebAddress, fc.constantFrom("example.com/gpl", "  HTTPS://example.com  ")),
  pdf: arbPdfBytes.map((b) => new Blob([b])),
  photos: fc.array(
    arbPhotoBytes.filter((p) => p.kind === "jpeg" || p.kind === "png").map((p) => new Blob([p.bytes])),
    { minLength: 1, maxLength: 3 },
  ),
});

// ---------- HTML pages (R5) ----------

export interface GeneratedHtmlPage {
  readonly html: string;
  /** Markers placed in visible text. A marker may be split across inline elements. */
  readonly visible: readonly string[];
  /** Markers placed inside an Excluded_Element or an element with a hidden attribute. */
  readonly excluded: readonly string[];
  /** Pairs of markers placed in adjacent block elements. */
  readonly blockPairs: readonly (readonly [string, string])[];
  readonly malformed: boolean;
}

type ExcludedHow = "script" | "style" | "noscript" | "template" | "svg" | "iframe" | "object" | "hidden_div" | "hidden_p";
type BlockSpec =
  | { readonly t: "visible"; readonly tag: "p" | "div" | "h2" | "li" | "section"; readonly letters: string; readonly dropClose: boolean }
  | { readonly t: "split"; readonly tag: "p" | "div"; readonly inline: "b" | "i" | "em" | "span" | "a"; readonly cut: number; readonly letters: string }
  | { readonly t: "excluded"; readonly how: ExcludedHow; readonly letters: string }
  | { readonly t: "pair"; readonly form: "p" | "div" | "h2_p" | "li" | "td"; readonly letters: readonly [string, string]; readonly dropClose: boolean }
  | { readonly t: "filler"; readonly text: string };

/**
 * A marker is "zq", a 3-digit index, letters a to p, then "q". "zq" occurs only at the start and the
 * index is unique, so no marker is part of another.
 */
const markerAt = (i: number, letters: string): string => `zq${String(i).padStart(3, "0")}${letters}q`;

const arbLetters = fc.stringMatching(/^[a-p]{1,6}$/);

const arbBlock: fc.Arbitrary<BlockSpec> = fc.oneof(
  { weight: 3, arbitrary: fc.record({ t: fc.constant("visible" as const), tag: fc.constantFrom("p" as const, "div" as const, "h2" as const, "li" as const, "section" as const), letters: arbLetters, dropClose: fc.boolean() }) },
  { weight: 2, arbitrary: fc.record({ t: fc.constant("split" as const), tag: fc.constantFrom("p" as const, "div" as const), inline: fc.constantFrom("b" as const, "i" as const, "em" as const, "span" as const, "a" as const), cut: fc.nat(), letters: arbLetters }) },
  {
    weight: 3,
    arbitrary: fc.record({
      t: fc.constant("excluded" as const),
      how: fc.constantFrom<ExcludedHow>("script", "style", "noscript", "template", "svg", "iframe", "object", "hidden_div", "hidden_p"),
      letters: arbLetters,
    }),
  },
  { weight: 2, arbitrary: fc.record({ t: fc.constant("pair" as const), form: fc.constantFrom("p" as const, "div" as const, "h2_p" as const, "li" as const, "td" as const), letters: fc.tuple(arbLetters, arbLetters), dropClose: fc.boolean() }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant("filler" as const), text: fc.constantFrom("Prices are subject to change.", "a &lt; b &amp; c", "Call us &nbsp; today.") }) },
);

/**
 * Junk placed between blocks of a malformed page. None of it is left open across an Excluded_Element:
 * every block that follows starts with an element that closes an open p, or is itself excluded.
 */
const JUNK = ["</span>", "</div>", "</b>", "</p>", "<b><i>Note</b></i>", "<p>Note: <b>bold", "<p>Unclosed <i>text"] as const;

function excludedHtml(how: ExcludedHow, m: string): string {
  switch (how) {
    case "script":
      return `<script>var x = "${m}";</script>`;
    case "style":
      return `<style>/* ${m} */ p { color: red }</style>`;
    case "noscript":
      return `<noscript>${m}</noscript>`;
    case "template":
      return `<template><p>${m}</p></template>`;
    case "svg":
      return `<svg><text>${m}</text></svg>`;
    case "iframe":
      return `<iframe>${m}</iframe>`;
    case "object":
      return `<object>${m}</object>`;
    case "hidden_div":
      return `<div hidden>${m}</div>`;
    case "hidden_p":
      return `<p hidden="">${m}</p>`;
  }
}

/** Pages with markers in visible, excluded, inline-split and adjacent block positions, some malformed. */
export const arbHtmlPage: fc.Arbitrary<GeneratedHtmlPage> = fc
  .record({
    blocks: fc.array(arbBlock, { maxLength: 8 }),
    malformed: fc.boolean(),
    junk: fc.array(fc.option(fc.constantFrom(...JUNK), { nil: undefined }), { minLength: 9, maxLength: 9 }),
    trailingComment: fc.boolean(),
  })
  .map(({ blocks, malformed, junk, trailingComment }) => {
    let n = 0;
    const visible: string[] = [];
    const excluded: string[] = [];
    const blockPairs: (readonly [string, string])[] = [];
    const parts: string[] = [];
    blocks.forEach((b, i) => {
      if (malformed) parts.push(junk[i] ?? "");
      switch (b.t) {
        case "visible": {
          const m = markerAt(n++, b.letters);
          visible.push(m);
          const drop = malformed && b.dropClose && (b.tag === "p" || b.tag === "li");
          parts.push(`<${b.tag}>${m}${drop ? "" : `</${b.tag}>`}`);
          break;
        }
        case "split": {
          const m = markerAt(n++, b.letters);
          visible.push(m);
          const c = 1 + (b.cut % (m.length - 1));
          const open = b.inline === "a" ? `<a href="https://example.com/x">` : `<${b.inline}>`;
          parts.push(`<${b.tag}>${m.slice(0, c)}${open}${m.slice(c)}</${b.inline}></${b.tag}>`);
          break;
        }
        case "excluded": {
          const m = markerAt(n++, b.letters);
          excluded.push(m);
          parts.push(excludedHtml(b.how, m));
          break;
        }
        case "pair": {
          const x = markerAt(n++, b.letters[0]);
          const y = markerAt(n++, b.letters[1]);
          blockPairs.push([x, y]);
          const drop = malformed && b.dropClose;
          switch (b.form) {
            case "p":
              parts.push(drop ? `<p>${x}<p>${y}</p>` : `<p>${x}</p><p>${y}</p>`);
              break;
            case "li":
              parts.push(drop ? `<ul><li>${x}<li>${y}</ul>` : `<ul><li>${x}</li><li>${y}</li></ul>`);
              break;
            case "div":
              parts.push(`<div>${x}</div><div>${y}</div>`);
              break;
            case "h2_p":
              parts.push(`<h2>${x}</h2><p>${y}</p>`);
              break;
            case "td":
              parts.push(`<table><tr><td>${x}</td><td>${y}</td></tr></table>`);
              break;
          }
          break;
        }
        case "filler":
          parts.push(`<p>${b.text}</p>`);
          break;
      }
    });
    // A malformed page always holds at least one stray end tag, so the flag never lies.
    if (malformed) parts.push("</span>");
    const head = "<!DOCTYPE html><html><head><title>Price list</title></head><body>";
    const tail = malformed ? (trailingComment ? "<!-- the rest" : "") : "</body></html>";
    return { html: `${head}${parts.join("")}${tail}`, visible, excluded, blockPairs, malformed };
  });

// ---------- PDF scripts (R6) ----------

export interface GeneratedFakePdf {
  readonly read: PdfReadScript;
  readonly split: SplitScript;
}
export interface GeneratedPdfSpec {
  readonly pages: readonly string[];
}

const textLayerPage = (i: number) => `Price list page ${i}. Casket $1,200.00. Burial vault $950.00.`;
const pageBytes = (i: number) => utf8(`%PDF-1.7\n% page ${i}\n`);

const arbPageCount = fc.oneof(
  fc.integer({ min: 1, max: MAX_OCR_PAGES }),
  fc.integer({ min: MAX_OCR_PAGES + 1, max: MAX_PDF_PAGES }),
  fc.integer({ min: MAX_PDF_PAGES + 1, max: MAX_PDF_PAGES + 10 }),
);

const arbReadScript: fc.Arbitrary<PdfReadScript> = fc.oneof(
  { weight: 1, arbitrary: fc.constant<PdfReadScript>({ ok: false, failure: "protected" }) },
  { weight: 1, arbitrary: fc.constant<PdfReadScript>({ ok: false, failure: "unreadable" }) },
  {
    weight: 6,
    arbitrary: fc
      .tuple(arbPageCount, fc.boolean())
      .chain(([n, allText]) =>
        fc.array(fc.oneof(fc.constant<string | null>(null), fc.constantFrom("", "  ", "p. 3")), { minLength: n, maxLength: n }).map((blanks) => ({ n, allText, blanks })),
      )
      .map(({ n, allText, blanks }): PdfReadScript => ({
        ok: true,
        pageCount: n,
        pageTexts: blanks.map((b, i) => (allText || b === null ? textLayerPage(i + 1) : b)),
      })),
  },
);

function arbSplitScript(pageCount: number): fc.Arbitrary<SplitScript> {
  const pages = (count: number) => Array.from({ length: count }, (_, i) => pageBytes(i + 1));
  return fc.oneof(
    { weight: 4, arbitrary: fc.constant<SplitScript>({ kind: "pages", pages: pages(pageCount) }) },
    { weight: 1, arbitrary: fc.constant<SplitScript>({ kind: "fail" }) },
    { weight: 1, arbitrary: fc.constant<SplitScript>({ kind: "throw" }) },
    { weight: 1, arbitrary: fc.constantFrom(-1, 1).map((d): SplitScript => ({ kind: "pages", pages: pages(Math.max(0, pageCount + d)) })) },
    {
      weight: 1,
      arbitrary: fc.nat().map((k): SplitScript => {
        const ps: Uint8Array[] = pages(pageCount);
        ps[k % pageCount] = sharedBytes(TEXTRACT_SYNC_MAX_BYTES + 1);
        return { kind: "pages", pages: ps };
      }),
    },
  );
}

/** Read and split scripts for every case of the PDF path. Oversized split pages share one buffer. */
export const arbFakePdf: fc.Arbitrary<GeneratedFakePdf> = arbReadScript.chain((read) =>
  arbSplitScript(read.ok ? read.pageCount : 2).map((split) => ({ read, split })),
);

const PDF_WORDS = ["Casket", "Burial", "vault", "price", "list", "service", "chapel", "cremation", "$1,200.00", "$950.00", "Embalming", "viewing"] as const;

/** Page texts only, in printable ASCII. Task 30 builds a PDF from them. */
export const arbPdfSpec: fc.Arbitrary<GeneratedPdfSpec> = fc
  .array(
    fc.oneof(
      { weight: 3, arbitrary: fc.tuple(fc.array(fc.constantFrom(...PDF_WORDS), { minLength: 5, maxLength: 20 }), fc.constantFrom(" ", "\n")).map(([ws, sep]) => ws.join(sep)) },
      { weight: 1, arbitrary: fc.constantFrom("", "   ", "\n") },
    ),
    { minLength: 1, maxLength: 5 },
  )
  .map((pages) => ({ pages }));

// ---------- OCR words and boxes (R8) ----------

const BOX_LOW = 0 - OCR_BOX_TOLERANCE;
const BOX_HIGH = 1 + OCR_BOX_TOLERANCE;

/** The next double above x. */
function nextUp(x: number): number {
  if (x === 0) return Number.MIN_VALUE;
  const f = new Float64Array([x]);
  const bits = new BigInt64Array(f.buffer);
  bits[0] = bits[0]! + (x > 0 ? 1n : -1n);
  return f[0]!;
}
const nextDown = (x: number): number => -nextUp(-x);

const BOX_EDGES = [0, 1, BOX_LOW, BOX_HIGH].flatMap((x) => [x, nextUp(x), nextDown(x)]);
const arbBoxValue = fc.oneof({ weight: 2, arbitrary: fc.constantFrom(...BOX_EDGES) }, { weight: 3, arbitrary: fc.double({ min: -1, max: 2, noNaN: true }) });
const arbUnit = fc.double({ min: 0, max: 1, noNaN: true });

/** A start and a length whose sum is exactly `target`, or [0, target] when no nearby double gives it. */
function sumTo(a: number, target: number): [number, number] {
  const b = target - a;
  for (const x of [b, nextUp(b), nextDown(b)]) if (a + x === target) return [a, x];
  return [0, target];
}

const arbBoxPair: fc.Arbitrary<[number, number]> = fc.oneof(
  { weight: 3, arbitrary: fc.tuple(arbBoxValue, arbBoxValue) },
  // For a in [0, 1], a + (1 - a) is exactly 1 (design.md, "OCR box clamp").
  { weight: 1, arbitrary: arbUnit.map((a): [number, number] => [a, 1 - a]) },
  { weight: 1, arbitrary: arbUnit.map((a) => sumTo(a, BOX_HIGH)) },
);

/** Box values from -1 to 2, weighted towards 0, 1, the tolerance bounds and their neighbouring doubles. */
export const arbOcrBox: fc.Arbitrary<OcrBox> = fc
  .tuple(arbBoxPair, arbBoxPair)
  .map(([[left, width], [top, height]]) => ({ left, top, width, height }));

/** A box inside the page: every value from 0 to 1, and both sums at most 1. */
const arbInPageBox: fc.Arbitrary<OcrBox> = fc.tuple(arbUnit, arbUnit, arbUnit, arbUnit).map(([left, top, fw, fh]) => {
  let width = (1 - left) * fw;
  let height = (1 - top) * fh;
  if (left + width > 1) width = 1 - left;
  if (top + height > 1) height = 1 - top;
  return { left, top, width, height };
});

const arbConfidence = fc.oneof(fc.integer({ min: 0, max: 100 }), fc.double({ min: 0, max: 100, noNaN: true }));

const OCR_WORDS = ["Casket", "$1,200.00", "Vault", "$950", "Embalming", "Service", "Chapel", "Total", "Fee", "Urn"] as const;
const BLANK_WORDS = ["", " ", "\t", "  "] as const;
const arbNonBlankWordText = fc.oneof(
  { weight: 6, arbitrary: fc.constantFrom(...OCR_WORDS) },
  { weight: 1, arbitrary: fc.constantFrom("Casket price", "a  b", "$1,200 00") },
  { weight: 1, arbitrary: fc.constantFrom(" Vault ", "\tUrn") },
);
const arbBlankWordText = fc.constantFrom(...BLANK_WORDS);

interface WordSpec {
  readonly text: string;
  readonly confidence: number;
  readonly box: OcrBox;
  readonly line: number;
}

const wordSpec = (text: fc.Arbitrary<string>, box: fc.Arbitrary<OcrBox> = arbInPageBox, confidence: fc.Arbitrary<number> = arbConfidence): fc.Arbitrary<WordSpec> =>
  fc.record({ text, confidence, box, line: fc.nat(4) });

const arbGoodWordSpec = wordSpec(fc.oneof({ weight: 5, arbitrary: arbNonBlankWordText }, { weight: 1, arbitrary: arbBlankWordText }));

/** Gives the words unique reading orders, in a random order. */
function withOrders(specs: readonly WordSpec[]): fc.Arbitrary<RawOcrWord[]> {
  return fc
    .uniqueArray(fc.nat(10_000), { minLength: specs.length, maxLength: specs.length })
    .map((orders) => specs.map((s, i) => ({ ...s, order: orders[i]! })));
}

const arbPageWords: fc.Arbitrary<RawOcrWord[]> = fc.array(arbGoodWordSpec, { maxLength: 8 }).chain(withOrders);

/** Pages of valid words: confidence 0 to 100, boxes inside the page, unique orders per page. */
export const arbOcrPages: fc.Arbitrary<readonly (readonly RawOcrWord[])[]> = fc.array(arbPageWords, { minLength: 1, maxLength: 3 });

/** A page that reads with no error: valid words, unique orders, and at least one word that is not blank. */
const arbGoodPage: fc.Arbitrary<RawOcrWord[]> = fc
  .tuple(fc.array(arbGoodWordSpec, { maxLength: 6 }), wordSpec(arbNonBlankWordText), fc.nat())
  .chain(([rest, one, k]) => {
    const i = k % (rest.length + 1);
    return withOrders([...rest.slice(0, i), one, ...rest.slice(i)]);
  });

/** Boxes that fail the R8.6 check even after the R8.11 clamp. */
const BAD_BOXES: readonly OcrBox[] = [
  { left: -0.02, top: 0.1, width: 0.1, height: 0.1 },
  { left: 0, top: 0, width: 1.02, height: 0.1 },
  { left: 0.5, top: 0.2, width: 0.52, height: 0.1 },
  { left: Number.NaN, top: 0.1, width: 0.1, height: 0.1 },
  { left: 0.1, top: 0.1, width: -0.5, height: 0.1 },
  { left: 1.5, top: 0.1, width: 0, height: 0.1 },
  { left: 0.1, top: 1.011, width: 0.1, height: 0 },
];
const BAD_CONFIDENCES = [Number.NaN, -1, 100.5, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -0.001] as const;

export type OcrFailureKind =
  | "no_words"
  | "only_blank_words"
  | "bad_confidence"
  | "bad_box"
  | "shared_order"
  | "blank_words_and_bad_box"
  | "throttled"
  | "timeout"
  | "error";
export interface GeneratedOcrFailurePlan {
  readonly origin: "photo" | "pdf";
  /** The first failing page, from 1. */
  readonly failAt: number;
  readonly failure: OcrFailureKind;
  /** One FakeOcrService script entry per Page_Image, at least failAt and at most MAX_OCR_PAGES. */
  readonly pages: readonly OcrPageScript[];
}

const insertAt = <T>(xs: readonly T[], x: T, k: number): T[] => {
  const i = k % (xs.length + 1);
  return [...xs.slice(0, i), x, ...xs.slice(i)];
};

function arbFailingPage(kind: OcrFailureKind): fc.Arbitrary<OcrPageScript> {
  const words = (w: fc.Arbitrary<RawOcrWord[]>): fc.Arbitrary<OcrPageScript> => w.map((ws) => ({ result: "words", words: ws }));
  switch (kind) {
    case "no_words":
      return fc.constant({ result: "words", words: [] });
    case "only_blank_words":
      return words(fc.array(wordSpec(arbBlankWordText), { minLength: 1, maxLength: 4 }).chain(withOrders));
    case "bad_confidence":
      return words(
        fc
          .tuple(fc.array(arbGoodWordSpec, { maxLength: 4 }), wordSpec(arbNonBlankWordText, arbInPageBox, fc.constantFrom(...BAD_CONFIDENCES)), fc.nat())
          .chain(([rest, bad, k]) => withOrders(insertAt(rest, bad, k))),
      );
    case "bad_box":
      return words(
        fc
          .tuple(
            fc.array(wordSpec(arbNonBlankWordText), { minLength: 1, maxLength: 3 }),
            fc.array(wordSpec(arbBlankWordText), { maxLength: 2 }),
            wordSpec(fc.oneof(arbNonBlankWordText, arbBlankWordText), fc.constantFrom(...BAD_BOXES)),
            fc.nat(),
          )
          .chain(([good, blank, bad, k]) => withOrders(insertAt([...good, ...blank], bad, k))),
      );
    case "shared_order":
      return words(
        fc
          .tuple(fc.array(arbGoodWordSpec, { minLength: 1, maxLength: 4 }), wordSpec(arbNonBlankWordText))
          .chain(([rest, one]) => withOrders([one, ...rest]))
          .map((ws) => ws.map((w, i) => (i === 1 ? { ...w, order: ws[0]!.order } : w))),
      );
    case "blank_words_and_bad_box":
      return words(
        fc
          .tuple(fc.array(wordSpec(arbBlankWordText), { minLength: 1, maxLength: 3 }), wordSpec(arbBlankWordText, fc.constantFrom(...BAD_BOXES)), fc.nat())
          .chain(([blank, bad, k]) => withOrders(insertAt(blank, bad, k))),
      );
    case "throttled":
      return fc.constantFrom<OcrPageScript>({ result: "throttled" }, { result: "throttled", awsCode: "ThrottlingException" }, { result: "throttled", awsCode: "ProvisionedThroughputExceededException" });
    case "error":
      return fc.constantFrom<OcrPageScript>({ result: "error" }, { result: "error", awsCode: "BadDocumentException" }, { result: "error", awsCode: "InternalServerError" });
    case "timeout":
      return fc.tuple(arbGoodPage, fc.integer({ min: 1, max: 5_000 })).map(([ws, extra]) => ({ result: "words", words: ws, delayMs: OCR_PAGE_TIMEOUT_MS + extra }));
  }
}

const OCR_FAILURE_KINDS: readonly OcrFailureKind[] = ["no_words", "only_blank_words", "bad_confidence", "bad_box", "shared_order", "blank_words_and_bad_box", "throttled", "timeout", "error"];

/** Up to MAX_OCR_PAGES pages in which page failAt is the first to fail, as `failure` says. */
export const arbOcrFailurePlan: fc.Arbitrary<GeneratedOcrFailurePlan> = fc
  .record({
    origin: fc.constantFrom("photo" as const, "pdf" as const),
    failAt: fc.integer({ min: 1, max: MAX_OCR_PAGES }),
    failure: fc.constantFrom(...OCR_FAILURE_KINDS),
  })
  .chain(({ origin, failAt, failure }) =>
    fc
      .integer({ min: failAt, max: MAX_OCR_PAGES })
      .chain((len) =>
        fc.tuple(
          fc.array(arbGoodPage.map((ws): OcrPageScript => ({ result: "words", words: ws })), { minLength: len - 1, maxLength: len - 1 }),
          arbFailingPage(failure),
        ),
      )
      .map(([good, failing]) => ({ origin, failAt, failure, pages: [...good.slice(0, failAt - 1), failing, ...good.slice(failAt - 1)] })),
  );

// ---------- Value shapes (R11) ----------

// The state codes are read from requirements.md, "State codes" (D68), by ./state-codes.ts.
const PERIODS = ["hour", "day", "week", "month", "year", "once"] as const;

const arbTextValue = fc
  .oneof(fc.string({ minLength: 1, maxLength: 30 }), fc.constantFrom("Casket", "Seattle, WA", "Direct cremation"))
  .filter((s) => /[^\p{White_Space}]/u.test(s));
const arbAmount = fc
  .oneof(fc.integer({ min: 0, max: 500_000 }), fc.double({ min: 0, max: 1_000_000, noNaN: true, noDefaultInfinity: true }))
  .filter((n) => !Object.is(n, -0));
const money = (amount: number) => ({ amount, currency: "USD" });

/** Values that fit their type under R11. */
export function arbValueFor(type: FieldType): fc.Arbitrary<unknown> {
  switch (type) {
    case "text":
      return arbTextValue;
    case "money":
      return arbAmount.map(money);
    case "money_range":
      return fc.tuple(arbAmount, arbAmount, fc.option(fc.constantFrom(...PERIODS), { nil: undefined })).map(([a, b, period]) => {
        const r = { min: money(Math.min(a, b)), max: money(Math.max(a, b)) };
        return period === undefined ? r : { ...r, period };
      });
    case "number":
      return fc
        .oneof(fc.integer({ min: -1_000_000, max: 1_000_000 }), fc.double({ noNaN: true, noDefaultInfinity: true }))
        .filter((n) => Number.isFinite(n) && !Object.is(n, -0));
    case "boolean":
      return fc.boolean();
    case "list":
      return fc.array(arbTextValue, { minLength: 1, maxLength: 4 });
    case "location":
      return fc.tuple(arbTextValue, fc.option(fc.constantFrom(...STATE_CODES), { nil: undefined })).map(([text, state]) => (state === undefined ? { text } : { text, state }));
  }
}

/** Values close to their type that do not fit it, including the near misses of R11.7. */
export function arbNearValue(type: FieldType): fc.Arbitrary<unknown> {
  switch (type) {
    case "text":
      return fc.oneof(arbWhiteSpaceRun, fc.constantFrom<unknown>("", 5, null, true, ["Casket"], { text: "Casket" }), fc.constant(MAX_DOCUMENT_CHARS + 1).map(filler));
    case "money":
      return fc.constantFrom<unknown>(
        1200, "1200", null, { amount: 1200 }, { amount: 1200, currency: "USD", period: "year" }, { amount: -1, currency: "USD" },
        { amount: -0, currency: "USD" }, { amount: 1200, currency: "usd" }, { amount: "1200", currency: "USD" },
        { amount: Number.NaN, currency: "USD" }, { amount: Number.POSITIVE_INFINITY, currency: "USD" }, [1200, "USD"],
      );
    case "money_range":
      return fc.constantFrom<unknown>(
        { min: money(5), max: money(6), period: null }, { min: money(6), max: money(5) }, { min: 5, max: 6 },
        { min: money(5), max: money(6), period: "yearly" }, { min: money(5), max: money(6), extra: 1 }, { min: money(5) },
        "50000-60000", { min: money(5), max: { amount: 6, currency: "EUR" } },
      );
    case "number":
      return fc.constantFrom<unknown>("85000", -0, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, "1,200", true, null, { amount: 1 });
    case "boolean":
      return fc.constantFrom<unknown>("true", "false", 1, 0, null, "yes");
    case "list":
      return fc.constantFrom<unknown>([], [""], ["  "], "Casket", [5], [null], ["Casket", 3]);
    case "location":
      return fc.constantFrom<unknown>(
        "Seattle, WA", { text: "Seattle", state: null }, { text: "Seattle", state: "wa" }, { text: "Seattle", state: "XX" },
        { text: "   " }, { text: "Seattle", zip: "98101" }, { state: "WA" }, null,
      );
  }
}

/** Strings that Number() reads as a finite number, such as "85000", "-12.5" and "1e3" (R11.7). */
export const arbNumericString: fc.Arbitrary<string> = fc.oneof(
  fc.integer({ min: -1_000_000, max: 1_000_000 }).map(String),
  fc.double({ noNaN: true, noDefaultInfinity: true }).map(String),
  fc.constantFrom("85000", "0", "-0", "12.50", "1e3", " 42 "),
);

/** The value types whose shape is an object (R11.2, R11.3, R11.5), with the keys each shape allows. */
const SHAPE_KEYS = { money: ["amount", "currency"], money_range: ["min", "max", "period"], location: ["text", "state"] } as const;
export type ObjectFieldType = keyof typeof SHAPE_KEYS;
const KEY_NAMES = ["amount", "currency", "min", "max", "period", "text", "state", "zip", "extra", "value"];

/**
 * A value that fits its type under R11, with one more key that the type's shape does not allow. The
 * extra key is often a key of another shape, and its value is often null.
 */
export function arbWithExtraKey(type: ObjectFieldType): fc.Arbitrary<Record<string, unknown>> {
  const allowed: readonly string[] = SHAPE_KEYS[type];
  const key = fc.oneof(
    fc.constantFrom(...KEY_NAMES.filter((k) => !allowed.includes(k))),
    fc.string({ maxLength: 10 }).filter((k) => !allowed.includes(k) && k !== "__proto__"),
  );
  const extra = fc.oneof(fc.constant(null), fc.jsonValue({ maxDepth: 1 }));
  return fc.tuple(arbValueFor(type), key, extra).map(([v, k, x]) => ({ ...(v as Record<string, unknown>), [k]: x }));
}

// ---------- Model outputs (R10.2 to R10.4, R10.14) ----------

const TOOL_NAME = "record_fields";

/** Quotes: slices of the Document text, and other short strings. */
function arbQuoteFrom(text: string): fc.Arbitrary<string> {
  const slice = fc.tuple(fc.nat(), fc.integer({ min: 1, max: 40 })).map(([s, l]) => {
    const start = s % (text.length + 1);
    return text.slice(start, start + l);
  });
  return fc.oneof({ weight: 3, arbitrary: slice }, { weight: 1, arbitrary: fc.string({ maxLength: 20 }) });
}

/** Claims that are not plain objects, have no string field name, or name an undeclared Field. */
const JUNK_CLAIMS: readonly unknown[] = [
  5, null, "claim", [], { status: "found" }, { field: 3, status: "absent" }, { field: null, status: "unsure" },
  { field: "undeclared-field", status: "found", value: "x", quote: "x" }, { field: "zz", status: "absent" },
];

function arbClaimsFor(f: FieldDecl, quote: fc.Arbitrary<string>): fc.Arbitrary<unknown[]> {
  const field = f.id as string;
  const found = fc
    .tuple(fc.oneof({ weight: 3, arbitrary: arbValueFor(f.type) }, { weight: 1, arbitrary: arbNearValue(f.type) }), quote)
    .map(([value, q]) => ({ field, status: "found", value, quote: q }));
  return fc.oneof(
    { weight: 4, arbitrary: found.map((c): unknown[] => [c]) },
    { weight: 2, arbitrary: fc.constant<unknown[]>([{ field, status: "absent" }]) },
    { weight: 2, arbitrary: fc.constant<unknown[]>([{ field, status: "unsure" }]) },
    { weight: 1, arbitrary: fc.constant<unknown[]>([]) },
    { weight: 1, arbitrary: fc.tuple(found, fc.constantFrom<unknown>({ field, status: "absent" }, { field, status: "unsure" })).map(([a, b]): unknown[] => [a, b]) },
    { weight: 1, arbitrary: fc.constantFrom<unknown>("maybe", 1, null, "FOUND").map((status): unknown[] => [{ field, status }]) },
    { weight: 1, arbitrary: quote.map((q): unknown[] => [{ field, status: "found", quote: q }]) },
    { weight: 1, arbitrary: found.map((c): unknown[] => [{ ...c, confidence: 0.42, offset: 7 }]) },
  );
}

/** Model outputs of every top-level shape, with claims of every kind for the pack's Fields. */
export function arbModelOutputFor(pack: RulePack, doc: Document): fc.Arbitrary<ModelOutput> {
  const quote = arbQuoteFrom(doc.text);
  const claims = fc
    .tuple(fc.tuple(...pack.fields.map((f) => arbClaimsFor(f, quote))), fc.array(fc.constantFrom(...JUNK_CLAIMS), { maxLength: 3 }))
    .chain(([per, extra]) => {
      const all = [...per.flat(), ...extra];
      return fc.shuffledSubarray(all, { minLength: all.length, maxLength: all.length });
    });
  const call = (c: unknown[]) => ({ name: TOOL_NAME, input: { claims: c } });
  return fc.oneof(
    { weight: 8, arbitrary: claims.map((c): ModelOutput => ({ toolCalls: [call(c)] })) },
    { weight: 1, arbitrary: fc.constant<ModelOutput>({ toolCalls: [] }) },
    { weight: 1, arbitrary: claims.map((c): ModelOutput => ({ toolCalls: [call(c), call(c)] })) },
    { weight: 1, arbitrary: claims.map((c): ModelOutput => ({ toolCalls: [{ name: "other_tool", input: { claims: c } }] })) },
    {
      weight: 1,
      arbitrary: fc.constantFrom<unknown>(null, "claims", [], {}, { claims: "not a list" }, { claims: {} }).map((input): ModelOutput => ({ toolCalls: [{ name: TOOL_NAME, input }] })),
    },
  );
}

// ---------- Quote placements (R10.7, R10.13) ----------

export type QuotePlacementKind = "once" | "twice" | "overlapping_twice" | "one_letter_changed" | "blank" | "cut_digit_run";
export interface GeneratedQuotePlacement {
  readonly kind: QuotePlacementKind;
  readonly text: string;
  readonly quote: string;
}

/** Tokens of which none is part of another. */
const QUOTE_TOKENS = ["Casket", "Vault", "Urn", "Burial", "Embalming", "Viewing", "$1,200.00", "$950", "Hearse", "Flowers", "Service", "Chapel", "Price", "List", "Total", "Cremation", "Basic", "Staff"] as const;
const LETTER_TOKENS = QUOTE_TOKENS.filter((t) => /^[A-Za-z]+$/.test(t));

const placesOf = (text: string, q: string): number[] => {
  const out: number[] = [];
  for (let i = text.indexOf(q); i >= 0; i = text.indexOf(q, i + 1)) out.push(i);
  return out;
};

const arbTokens = (min: number) => fc.shuffledSubarray([...QUOTE_TOKENS], { minLength: min, maxLength: 8 });
const BLANK_QUOTE_CHARS = [" ", "\t", "\n", NBSP, LINE_SEPARATOR, IDEOGRAPHIC_SPACE, SOFT_HYPHEN] as const;

/** Quotes placed once, twice, twice with overlap, with one letter changed, blank, and cutting a digit run. */
export const arbQuotePlacement: fc.Arbitrary<GeneratedQuotePlacement> = fc.oneof(
  fc
    .tuple(arbTokens(2), fc.nat(), fc.integer({ min: 1, max: 3 }))
    .map(([toks, s, l]) => {
      const i = s % toks.length;
      return { kind: "once" as const, text: toks.join(" "), quote: toks.slice(i, i + l).join(" ") };
    })
    .filter((g) => placesOf(g.text, g.quote).length === 1),
  arbTokens(3)
    .map(([q, a, ...rest]) => ({ kind: "twice" as const, text: [a!, q!, ...rest, q!].join(" "), quote: q! }))
    .filter((g) => {
      const p = placesOf(g.text, g.quote);
      return p.length === 2 && p[1]! >= p[0]! + g.quote.length;
    }),
  fc
    .tuple(fc.stringMatching(/^[A-Za-z0-9]{1,3}$/), arbTokens(1))
    .map(([u, toks]) => ({ kind: "overlapping_twice" as const, text: [...toks, u + u + u].join(" "), quote: u + u })),
  fc
    .tuple(arbTokens(2), fc.nat(), fc.integer({ min: 1, max: 3 }), fc.nat(), fc.constantFrom(..."abcdefghijklmnopqrstuvwxyz"))
    .map(([toks, s, l, k, letter]): GeneratedQuotePlacement | null => {
      const i = s % toks.length;
      const orig = toks.slice(i, i + l).join(" ");
      const letters = [...orig].map((c, j) => (/[A-Za-z]/.test(c) ? j : -1)).filter((j) => j >= 0);
      if (letters.length === 0) return null;
      const at = letters[k % letters.length]!;
      const swap = orig[at] === letter ? (letter === "a" ? "b" : "a") : letter;
      return { kind: "one_letter_changed" as const, text: toks.join(" "), quote: `${orig.slice(0, at)}${swap}${orig.slice(at + 1)}` };
    })
    .filter((g): g is GeneratedQuotePlacement => g !== null && placesOf(g.text, g.quote).length === 0),
  fc
    .tuple(arbTokens(1), fc.array(fc.constantFrom(...BLANK_QUOTE_CHARS), { minLength: 1, maxLength: 4 }))
    .map(([toks, cs]) => ({ kind: "blank" as const, text: toks.join(" "), quote: cs.join("") })),
  fc
    .tuple(fc.constantFrom(...LETTER_TOKENS), fc.constantFrom(...LETTER_TOKENS), fc.integer({ min: 10, max: 999_999 }), fc.nat(), fc.boolean())
    .map(([w1, w2, n, k, atEnd]) => {
      const d = String(n);
      const cut = 1 + (k % (d.length - 1));
      const text = `${w1} $${d} ${w2}`;
      const quote = atEnd ? `${w1} $${d.slice(0, cut)}` : `${d.slice(cut)} ${w2}`;
      return { kind: "cut_digit_run" as const, text, quote };
    })
    .filter((g) => placesOf(g.text, g.quote).length === 1),
);

// ---------- Number contexts (R10.9) ----------

export type NumberContextKind =
  | "range"
  | "joined"
  | "minus_at_start"
  | "minus_outside"
  | "minus_after_other"
  | "minus_after_feff"
  | "minus_after_white_space"
  | "minus_sign_between"
  | "minus_sign_then_white_space";
export type Dash = "-" | "\u2013" | "\u2212";
export interface GeneratedNumberContext {
  readonly kind: NumberContextKind;
  /** The whole Document text. */
  readonly text: string;
  /** The Span the Quote covers, as offsets into `text`. */
  readonly span: { readonly start: number; readonly end: number };
  /** The dash or minus character the case is about. */
  readonly dash: Dash;
  /**
   * For "range": none ("a-b"), both ("a - b") or before ("a -b"). For "minus_sign_between": none
   * ("a[U+2212]b") or before ("a [U+2212]b"), so the sign is always directly before the second run
   * (D67). Otherwise null.
   */
  readonly spacing: "none" | "both" | "before" | null;
}

const HYPHEN_MINUS: Dash = "-";
const ALL_DASHES: readonly Dash[] = [HYPHEN_MINUS, EN_DASH as Dash, MINUS_SIGN as Dash];
const RANGE_DASHES: readonly Dash[] = [HYPHEN_MINUS, EN_DASH as Dash];

/** Digits with optional comma groups and optional decimals. */
function formatNumber(n: number, commas: boolean, cents: number | undefined): string {
  const digits = String(n);
  const grouped = commas ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : digits;
  return cents === undefined ? grouped : `${grouped}.${String(cents).padStart(2, "0")}`;
}

const arbNumberText = fc
  .tuple(fc.integer({ min: 0, max: 9_999_999 }), fc.boolean(), fc.option(fc.integer({ min: 0, max: 99 }), { nil: undefined }))
  .map(([n, c, cents]) => formatNumber(n, c, cents));
const arbSpaceRun = fc.oneof(fc.constant(" "), arbWhiteSpaceRun);
const arbGap = fc.oneof(fc.constant(""), fc.constant(" "), arbWhiteSpaceRun);

function context(kind: NumberContextKind, prefix: string, spanText: string, suffix: string, dash: Dash, spacing: GeneratedNumberContext["spacing"]): GeneratedNumberContext {
  return { kind, text: `${prefix}${spanText}${suffix}`, span: { start: prefix.length, end: prefix.length + spanText.length }, dash, spacing };
}

const arbRange = fc
  .tuple(
    fc.integer({ min: 0, max: 9_999_999 }),
    fc.integer({ min: 0, max: 9_999_999 }),
    fc.boolean(),
    fc.boolean(),
    fc.constantFrom(...RANGE_DASHES),
    fc.constantFrom("none" as const, "both" as const, "before" as const),
    arbSpaceRun,
    arbSpaceRun,
  )
  .map(([x, y, commas, dollarB, dash, spacing, w1, w2]) => {
    const a = formatNumber(Math.min(x, y), commas, undefined);
    const b = formatNumber(Math.max(x, y), commas, undefined);
    const pre = spacing === "none" ? "" : w1;
    const post = spacing === "both" ? w2 : "";
    return context("range", "Pay range: ", `$${a}${pre}${dash}${post}${dollarB ? "$" : ""}${b}`, " per year.", dash, spacing);
  });

const arbJoined = fc
  .array(fc.integer({ min: 0, max: 9999 }).map(String), { minLength: 2, maxLength: 4 })
  .map((runs) => context("joined", "Call ", runs.join("-"), " today.", HYPHEN_MINUS, null));

const arbMinusDash = fc.constantFrom(...ALL_DASHES);
const OTHER_BEFORE_MINUS = ["y", "a", "Z", ":", "(", "/", "=", "#", "~", "!", ","] as const;

/** Spans in which the dash or minus character is a minus sign, or a range dash, under R10.9. */
export const arbNumberContext: fc.Arbitrary<GeneratedNumberContext> = fc.oneof(
  arbRange,
  arbJoined,
  fc
    .tuple(arbMinusDash, arbNumberText, fc.constantFrom("", "Pay ", "x"), fc.constantFrom("", " a year"))
    .map(([d, n, prefix, tail]) => context("minus_at_start", prefix, `${d}${n}${tail}`, ".", d, null)),
  fc
    .tuple(arbMinusDash, arbNumberText, fc.constantFrom("", "Pay ", "x"))
    .map(([d, n, lead]) => context("minus_outside", `${lead}${d}`, n, " per hour.", d, null)),
  fc
    .tuple(arbMinusDash, arbNumberText, fc.constantFrom("", "pay", "Fee "), fc.constantFrom(...OTHER_BEFORE_MINUS), arbGap)
    .map(([d, n, lead, other, gap]) => context("minus_after_other", "Note: ", `${lead}${other}${gap}${d}${n}`, ".", d, null)),
  fc
    .tuple(arbMinusDash, arbNumberText, fc.constantFrom("5", "a", "pay "))
    .map(([d, n, lead]) => context("minus_after_feff", "Note: ", `${lead}${BOM}${d}${n}`, ".", d, null)),
  fc
    .tuple(arbMinusDash, arbNumberText, fc.oneof(fc.constant("  "), fc.constant(NBSP), arbWhiteSpaceRun))
    .map(([d, n, ws]) => context("minus_after_white_space", "Pay:", `${ws}${d}${n}`, ".", d, null)),
  // U+2212 directly before the second run, with White_Space before the sign or none (D67).
  fc
    .tuple(arbNumberText, arbNumberText, fc.constantFrom("none" as const, "before" as const), arbSpaceRun)
    .map(([a, b, spacing, w1]) =>
      context("minus_sign_between", "Pay ", `${a}${spacing === "none" ? "" : w1}${MINUS_SIGN}${b}`, ".", MINUS_SIGN as Dash, spacing),
    ),
  // U+2212, then White_Space, then a run. The character directly before the second run is White_Space,
  // so under R10.9 that run is a Passage_Number (D67).
  fc
    .tuple(arbNumberText, arbNumberText, arbSpaceRun)
    .map(([a, b, w]) => context("minus_sign_then_white_space", "Pay ", `${a}${MINUS_SIGN}${w}${b}`, ".", MINUS_SIGN as Dash, null)),
);

// ---------- Markers (R12.3, R13.2) ----------

/** Lowercase markers of the form "zq<letters>qz". No Error_Message text or filled limit holds "zq". */
export const arbMarker: fc.Arbitrary<string> = fc.stringMatching(/^[a-p]{4,8}$/).map((s) => `zq${s}qz`);

// ---------- Mapped normalization (R10.13, P8 mapping part) ----------

export type MappingPieceKind =
  | "word"
  | "money"
  | "line_end_hyphen"
  | "hyphen_before_digit"
  | "soft_hyphen"
  | "quote_mark"
  | "dash"
  | "white_space"
  | "expansion"
  | "combining"
  | "any";
export interface GeneratedMappingPiece {
  readonly kind: MappingPieceKind;
  readonly text: string;
}
export interface GeneratedMappingCase {
  /** The Document text: the pieces joined with nothing between them. */
  readonly text: string;
  readonly pieces: readonly GeneratedMappingPiece[];
  /** A slice of the text at any offsets, a run of whole pieces, a single letter, or any short string. */
  readonly quote: string;
}

/** Hyphens that step 1 of the Verbatim normalization joins at a line end, built with escapes. */
const LINE_END_HYPHENS = ["-", "\u2010", "\u2011", SOFT_HYPHEN] as const;
const LINE_BREAKS = ["\n", "\r\n", "\r", NEL, LINE_SEPARATOR, "\u2029"] as const;
const QUOTE_MARKS = ["\u2018", "\u2019", "\u201C", "\u201D", "'", '"'] as const;
const MAPPING_DASHES = ["-", "\u2010", "\u2011", EN_DASH, "\u2014", MINUS_SIGN] as const;
/**
 * Characters NFKC turns into more than one unit (ligatures fi, fl, ffi, one half, trade mark sign,
 * the MHz square), or into a different single unit (fullwidth A, circled digit one).
 */
const EXPANSIONS = ["\uFB01", "\uFB02", "\uFB03", "\u00BD", "\u2122", "\u3392", "\uFF21", "\u2460"] as const;
/** Base letters with combining marks, and Hangul jamo that NFKC composes, plus a mark after a space. */
const COMBINING = ["e\u0301", "a\u0308", "n\u0303", "c\u0327", "\u1100\u1161", "\u1100\u1161\u11A8", " \u0301", "o\u0302\u0323"] as const;

const arbMappingLetter = fc.constantFrom(..."abcdefghijklmnopqrstuvwxyzABCZ");
const arbMappingPiece: fc.Arbitrary<GeneratedMappingPiece> = fc.oneof(
  { weight: 4, arbitrary: fc.stringMatching(/^[a-z]{1,5}$/).map((text) => ({ kind: "word" as const, text })) },
  { weight: 1, arbitrary: fc.constantFrom("$1,200", "$950.00", "85", "2026").map((text) => ({ kind: "money" as const, text })) },
  {
    weight: 2,
    arbitrary: fc
      .tuple(arbMappingLetter, fc.constantFrom(...LINE_END_HYPHENS), fc.constantFrom("", " ", "\t", " \t"), fc.constantFrom(...LINE_BREAKS), fc.constantFrom("", " ", "  ", "\t", NBSP), arbMappingLetter)
      .map(([a, h, before, br, after, b]) => ({ kind: "line_end_hyphen" as const, text: `${a}${h}${before}${br}${after}${b}` })),
  },
  {
    weight: 1,
    arbitrary: fc
      .tuple(arbMappingLetter, fc.constantFrom(...LINE_END_HYPHENS), fc.constantFrom(...LINE_BREAKS), fc.constantFrom("2", "9"))
      .map(([a, h, br, d]) => ({ kind: "hyphen_before_digit" as const, text: `${a}${h}${br}${d}` })),
  },
  { weight: 2, arbitrary: fc.tuple(arbMappingLetter, arbMappingLetter).map(([a, b]) => ({ kind: "soft_hyphen" as const, text: `${a}${SOFT_HYPHEN}${b}` })) },
  { weight: 2, arbitrary: fc.constantFrom(...QUOTE_MARKS).map((text) => ({ kind: "quote_mark" as const, text })) },
  { weight: 2, arbitrary: fc.constantFrom(...MAPPING_DASHES).map((text) => ({ kind: "dash" as const, text })) },
  { weight: 3, arbitrary: arbWhiteSpaceRun.map((text) => ({ kind: "white_space" as const, text })) },
  { weight: 2, arbitrary: fc.constantFrom(...EXPANSIONS).map((text) => ({ kind: "expansion" as const, text })) },
  { weight: 2, arbitrary: fc.constantFrom(...COMBINING).map((text) => ({ kind: "combining" as const, text })) },
  { weight: 1, arbitrary: fc.string({ unit: "grapheme", minLength: 1, maxLength: 2 }).map((text) => ({ kind: "any" as const, text })) },
);

/**
 * Texts that exercise every step of the Verbatim normalization, each with one quote. Most quotes come
 * from the text itself, so the quote often has one or more Quote_Places.
 */
export const arbMappingCase: fc.Arbitrary<GeneratedMappingCase> = fc
  .array(arbMappingPiece, { minLength: 1, maxLength: 16 })
  .chain((pieces) => {
    const text = pieces.map((p) => p.text).join("");
    const anySlice = fc.tuple(fc.nat(), fc.integer({ min: 1, max: 24 })).map(([s, l]) => {
      const start = s % text.length;
      return text.slice(start, start + l);
    });
    const pieceRun = fc.tuple(fc.nat(), fc.integer({ min: 1, max: 4 })).map(([s, l]) => {
      const i = s % pieces.length;
      return pieces
        .slice(i, i + l)
        .map((p) => p.text)
        .join("");
    });
    const quote = fc.oneof(
      { weight: 3, arbitrary: anySlice },
      { weight: 3, arbitrary: pieceRun },
      { weight: 1, arbitrary: fc.constantFrom("f", "i", "l", "1", "a", "TM", "Hz") },
      { weight: 1, arbitrary: fc.string({ maxLength: 6 }) },
    );
    return quote.map((q) => ({ text, pieces, quote: q }));
  });
