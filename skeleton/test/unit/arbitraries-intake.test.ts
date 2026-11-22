// Tests for the shared generators of spec 02-intake-and-extraction (design.md, "Testing Strategy",
// "Generators"; tasks.md sub-task 3.1). The generators live in skeleton/test/arbitraries-intake.ts and
// are imported here through the re-export in skeleton/test/arbitraries.ts.
//
// Generator map:
// | Generator | Tests | Supports |
// |---|---|---|
// | arbNonPublicAddress | "Generators: arbNonPublicAddress ..." | R3.4, P5 |
// | arbPublicAddress | "Generators: arbPublicAddress ..." | R3.5, P5 |
// | arbIpLiteral | "Generators: arbIpLiteral ..." | R3.10, P5 |
// | arbRawIntakeRequest | "Generators: arbRawIntakeRequest ..." | R1.7, R1.8, P1, P19 |
// | arbPastedText | "Generators: arbPastedText ..." | R2.2, R2.3, P2 |
// | arbWebAddress | "Generators: arbWebAddress ..." | R3.1, P5 |
// | arbRedirectChain | "Generators: arbRedirectChain ..." | R3.6, R3.7, R3.11, R3.12, P5 |
// | arbFetchResponse | "Generators: arbFetchResponse ..." | R4.2, R4.3, R4.7, P6 |
// | arbWhiteSpaceRun | "Generators: arbWhiteSpaceRun ..." | R3.13, R3.14, R10.9, P8, P17 |
// | arbNoSchemeText | "Generators: arbNoSchemeText ..." | R3.14, P17 |
// | arbAddressText | "Generators: arbAddressText ..." | R3.13, R3.14, P17 |
// | arbGoodConfig | "Generators: arbGoodConfig ..." | R1.11, R9.13, P19 |
// | arbBadConfig | "Generators: arbBadConfig ..." | R1.11, R9.11 to R9.13, P19 |
// | arbPhotoList | "Generators: arbPhotoList ..." | R7.15 with D63, P20 |
// | arbPhotoBytes | "Generators: arbPhotoBytes ..." | R7.2, R7.5 |
// | arbImageSize | "Generators: arbImageSize ..." | R7.11, R7.12 |
// | arbIntakeDraft | "Generators: arbIntakeDraft ..." | R1.10 |
// | arbHtmlPage | "Generators: arbHtmlPage ..." | R5, P4 |
// | arbOcrPages | "Generators: arbOcrPages ..." | R8.2 to R8.4, P3 |
// | arbOcrBox | "Generators: arbOcrBox ..." | R8.11, P16 |
// | arbOcrFailurePlan | "Generators: arbOcrFailurePlan ..." | R8.14 to R8.16, P18 |
// | arbFakePdf | "Generators: arbFakePdf ..." | R6, P1 |
// | arbPdfSpec | "Generators: arbPdfSpec ..." | R6.7, P14 |
// | arbModelOutputFor | "Generators: arbModelOutputFor ..." | R10.2 to R10.4, R10.14, P7 |
// | arbQuotePlacement | "Generators: arbQuotePlacement ..." | R10.7, R10.13, P8 |
// | arbNumberContext | "Generators: arbNumberContext ..." | R10.9, P8 |
// | arbValueFor, arbNearValue | "Generators: arbValueFor ...", "Generators: arbNearValue ..." | R11, P15 |
// | arbNumericString | "Generators: arbNumericString ..." | R11.7, P15 |
// | arbWithExtraKey | "Generators: arbWithExtraKey ..." | R11.2, R11.3, R11.5, R11.6, P15 |
// | arbMarker | "Generators: arbMarker ..." | R12.3, R13.2, P11 |
// | arbMappingCase | "Generators: arbMappingCase ..." | R10.13, P8 (mapping part) |
//
// Every oracle here is written in this file from the requirements text. None is imported from the
// code under test. The R3.4 range list is this file's own copy. Error_Message texts are read from
// requirements.md, not retyped. Limit constants come from limits.ts, because they are fixed values.
//
// Run counts. A "reaches" test samples a generator with a fixed seed and checks that every named case
// shows up at least once. The default of 100 runs is meant for properties, and it is too few to show
// about 30 cases. With 30 cases drawn evenly, about 120 draws are needed on average to see them all
// (the coupon collector bound), so REACH_RUNS of 2,000 leaves a wide margin. The seed is fixed, so a
// run gives the same samples every time. Tests of generators that build large values use fewer runs,
// and each says why. "Never" rules use fc.assert with the default run count.
//
// This file holds no literal U+2013, U+2014 or U+2212 character (D52). It builds them with escapes.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  MAX_DOCUMENT_CHARS,
  MAX_FETCH_BYTES,
  MAX_IMAGE_BYTES,
  MAX_OCR_PAGES,
  MAX_PDF_PAGES,
  MAX_PHOTO_LONG_SIDE_PX,
  MAX_REDIRECTS,
  MIN_TEXT_LAYER_CHARS,
  OCR_BOX_TOLERANCE,
  OCR_PAGE_TIMEOUT_MS,
  TEXTRACT_SYNC_MAX_BYTES,
} from "../../src/intake/limits.ts";
import type { ModelOutput, RawIntakeRequest, RawOcrWord, SourceKind } from "../../src/intake/ports.ts";
import type { Document, FieldType, OcrBox, RulePack } from "../../src/types.ts";
import type { ResponseScript } from "../fakes/transport.ts";
import type { OcrPageScript } from "../fakes/ocr.ts";
import type { PdfReadScript, SplitScript } from "../fakes/pdf.ts";
import {
  arbAddressText,
  arbBadConfig,
  arbFakePdf,
  arbFetchResponse,
  arbGoodConfig,
  arbHtmlPage,
  arbImageSize,
  arbIntakeDraft,
  arbIpLiteral,
  arbMappingCase,
  arbMarker,
  arbModelOutputFor,
  arbNearValue,
  arbNoSchemeText,
  arbNonPublicAddress,
  arbNumberContext,
  arbNumericString,
  arbOcrBox,
  arbOcrFailurePlan,
  arbOcrPages,
  arbPastedText,
  arbPdfSpec,
  arbPhotoBytes,
  arbPhotoList,
  arbPlainDoc,
  arbPublicAddress,
  arbQuotePlacement,
  arbRawIntakeRequest,
  arbRedirectChain,
  arbValidPack,
  arbValueFor,
  arbWebAddress,
  arbWhiteSpaceRun,
  arbWithExtraKey,
  fileBytes,
  mustValidate,
  type GeneratedMappingCase,
  type MappingPieceKind,
  type ObjectFieldType,
} from "../arbitraries.ts";
import { STATE_CODES } from "../state-codes.ts";

// ---------- The API these tests fix for sub-task 3.2 ----------

type AddressForm = "ipv4" | "ipv6" | "mapped" | "compatible" | "nat64" | "6to4";
/** `range` is the CIDR from R3.4 the address lies in. For an embedded form it is the IPv4 range of the embedded address. */
interface GeneratedNonPublicAddress { readonly address: string; readonly range: string; readonly form: AddressForm }

type LiteralNotation = "dotted" | "decimal" | "octal" | "hex" | "short" | "bracketed";
/** `host` is the URL host text. `address` is the address it denotes: canonical dotted IPv4, or IPv6 text without brackets. */
interface GeneratedIpLiteral { readonly host: string; readonly address: string; readonly notation: LiteralNotation }

type FileKind = "jpeg" | "png" | "heic" | "other" | "pdf";
/** A file described by its first bytes and its size, so a 4 MB photo costs nothing until fileBytes builds it. */
interface GeneratedFile { readonly kind: FileKind; readonly head: Uint8Array; readonly size: number }
interface GeneratedPhotoList {
  /** The photos alone, in order. None has a %PDF- head. */
  readonly photos: readonly GeneratedFile[];
  /** The PDFs alone, in order. */
  readonly pdfs: readonly GeneratedFile[];
  /** The index in `files` of each PDF, in order. */
  readonly pdfPositions: readonly number[];
  /** Photos and PDFs together, in the order the person gave them. */
  readonly files: readonly GeneratedFile[];
}

interface GeneratedRedirectChain { readonly start: string; readonly locations: readonly string[] }

interface GeneratedHtmlPage {
  readonly html: string;
  /** Markers placed in visible text. A marker may be split across inline elements. */
  readonly visible: readonly string[];
  /** Markers placed inside an Excluded_Element or an element with a hidden attribute. */
  readonly excluded: readonly string[];
  /** Pairs of markers placed in adjacent block elements. */
  readonly blockPairs: readonly (readonly [string, string])[];
  readonly malformed: boolean;
}

type OcrFailureKind =
  | "no_words"
  | "only_blank_words"
  | "bad_confidence"
  | "bad_box"
  | "shared_order"
  | "blank_words_and_bad_box"
  | "throttled"
  | "timeout"
  | "error";
interface GeneratedOcrFailurePlan {
  readonly origin: "photo" | "pdf";
  /** The first failing page, from 1. */
  readonly failAt: number;
  readonly failure: OcrFailureKind;
  /** One FakeOcrService script entry per Page_Image, at least failAt and at most MAX_OCR_PAGES. */
  readonly pages: readonly OcrPageScript[];
}

type QuotePlacementKind = "once" | "twice" | "overlapping_twice" | "one_letter_changed" | "blank" | "cut_digit_run";
interface GeneratedQuotePlacement { readonly kind: QuotePlacementKind; readonly text: string; readonly quote: string }

type NumberContextKind =
  | "range"
  | "joined"
  | "minus_at_start"
  | "minus_outside"
  | "minus_after_other"
  | "minus_after_feff"
  | "minus_after_white_space"
  | "minus_sign_between"
  | "minus_sign_then_white_space";
interface GeneratedNumberContext {
  readonly kind: NumberContextKind;
  /** The whole Document text. */
  readonly text: string;
  /** The Span the Quote covers, as offsets into `text`. */
  readonly span: { readonly start: number; readonly end: number };
  /** The dash or minus character the case is about. */
  readonly dash: "-" | "\u2013" | "\u2212";
  /** For "range": none ("a-b"), both ("a - b") or before ("a -b"). For "minus_sign_between": none or before (D67). Otherwise null. */
  readonly spacing: "none" | "both" | "before" | null;
}

interface GeneratedFakePdf { readonly read: PdfReadScript; readonly split: SplitScript }
interface GeneratedPdfSpec { readonly pages: readonly string[] }
interface GeneratedIntakeDraft {
  readonly chosen: SourceKind;
  readonly text: string;
  readonly webAddress: string;
  readonly pdf: Blob | null;
  readonly photos: readonly Blob[];
}
type Env = Readonly<Record<string, string | undefined>>;

// ---------- Sampling helpers ----------

const SEED = 20261119;
const REACH_RUNS = 2_000;

function sample<T>(arb: unknown, numRuns = REACH_RUNS): T[] {
  return fc.sample(arb as fc.Arbitrary<T>, { seed: SEED, numRuns });
}

/** The names of the cases no sampled value meets. */
function unreached<T>(values: readonly T[], cases: Readonly<Record<string, (v: T) => boolean>>): string[] {
  return Object.entries(cases)
    .filter(([, p]) => !values.some(p))
    .map(([name]) => name);
}

const REPO = fileURLToPath(new URL("../../../", import.meta.url));
const read = (rel: string) => readFileSync(`${REPO}${rel}`, "utf8");

const EN_DASH = "\u2013";
const EM_DASH = "\u2014";
const MINUS_SIGN = "\u2212";
const FEFF = "\uFEFF";
const WS_RE = /\p{White_Space}/u;
const isWs = (c: string) => WS_RE.test(c);

/** White_Space_Trim from the Glossary: removes White_Space characters at each end, keeps every other character. */
function trimOracle(s: string): string {
  let a = 0;
  let b = s.length;
  while (a < b && isWs(s[a]!)) a++;
  while (b > a && isWs(s[b - 1]!)) b--;
  return s.slice(a, b);
}
/** A scheme and "://" at the start (R3.13, R3.14). Written here, not imported as SCHEME_PREFIX_RE. */
const SCHEME_PREFIX = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//;

const startsWith = (b: Uint8Array, head: readonly number[]) => head.every((x, i) => b[i] === x);
const PDF_HEAD = [0x25, 0x50, 0x44, 0x46, 0x2d];
const JPEG_HEAD = [0xff, 0xd8, 0xff];
const PNG_HEAD = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const FTYP = [0x66, 0x74, 0x79, 0x70];
const isPdfBytes = (b: Uint8Array) => startsWith(b, PDF_HEAD);

// ---------- IP oracles (R3.4, R3.10) ----------

const V4_RANGES = [
  "0.0.0.0/8", "127.0.0.0/8", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "100.64.0.0/10",
  "169.254.0.0/16", "224.0.0.0/4", "255.255.255.255/32", "192.0.2.0/24", "198.51.100.0/24",
  "203.0.113.0/24", "198.18.0.0/15", "240.0.0.0/4", "192.0.0.0/24",
] as const;
const V6_RANGES = [
  "::/128", "::1/128", "fe80::/10", "fc00::/7", "ff00::/8", "2001:db8::/32", "2001:2::/48",
  "2001::/32", "64:ff9b:1::/48", "100::/64",
] as const;
const ADDED_RANGES = ["192.0.0.0/24", "2001::/32", "64:ff9b:1::/48", "100::/64"] as const;

/** Strict dotted-quad IPv4 with no leading zeros. */
function parseV4(s: string): number | null {
  const m = /^(0|[1-9]\d{0,2})\.(0|[1-9]\d{0,2})\.(0|[1-9]\d{0,2})\.(0|[1-9]\d{0,2})$/.exec(s);
  if (m === null) return null;
  const parts = m.slice(1).map(Number);
  if (parts.some((p) => p > 255)) return null;
  return ((parts[0]! << 24) >>> 0) + (parts[1]! << 16) + (parts[2]! << 8) + parts[3]!;
}

/** Every RFC 4291 text form, with "::" and a dotted IPv4 tail. */
function parseV6(input: string): bigint | null {
  let s = input;
  const last = s.lastIndexOf(":");
  if (last < 0) return null;
  const tail = s.slice(last + 1);
  if (tail.includes(".")) {
    const v4 = parseV4(tail);
    if (v4 === null) return null;
    s = `${s.slice(0, last + 1)}${(v4 >>> 16).toString(16)}:${(v4 & 0xffff).toString(16)}`;
  }
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const groups = (h: string) => (h === "" ? [] : h.split(":"));
  const head = groups(halves[0]!);
  const back = halves.length === 2 ? groups(halves[1]!) : [];
  if (halves.length === 1 ? head.length !== 8 : head.length + back.length > 7) return null;
  const all = [...head, ...Array<string>(8 - head.length - back.length).fill("0"), ...back];
  let n = 0n;
  for (const g of all) {
    if (!/^[0-9a-fA-F]{1,4}$/.test(g)) return null;
    n = (n << 16n) | BigInt(parseInt(g, 16));
  }
  return n;
}

function inCidr(cidr: string, value: number | bigint): boolean {
  const [base, lenText] = cidr.split("/") as [string, string];
  const len = BigInt(Number(lenText));
  if (cidr.includes(":")) {
    const b = parseV6(base);
    if (b === null || typeof value !== "bigint") return false;
    const shift = 128n - len;
    return value >> shift === b >> shift;
  }
  const b = parseV4(base);
  if (b === null || typeof value !== "number") return false;
  const shift = 32n - len;
  return BigInt(value) >> shift === BigInt(b) >> shift;
}

const LOW32 = 0xffffffffn;
/** The embedded IPv4 address under each R3.4 embedded form, or null when the form does not apply. */
function embeddedV4(n: bigint, form: "mapped" | "compatible" | "nat64" | "6to4"): number | null {
  const prefix: Record<typeof form, string> = { mapped: "::ffff:0:0/96", compatible: "::/96", nat64: "64:ff9b::/96", "6to4": "2002::/16" };
  if (!inCidr(prefix[form], n)) return null;
  return Number(form === "6to4" ? (n >> 80n) & LOW32 : n & LOW32);
}

function isPublicOracle(address: string): boolean {
  const v4 = parseV4(address);
  if (v4 !== null) return !V4_RANGES.some((r) => inCidr(r, v4));
  const v6 = parseV6(address);
  if (v6 === null) return false;
  if (V6_RANGES.some((r) => inCidr(r, v6))) return false;
  for (const form of ["mapped", "compatible", "nat64", "6to4"] as const) {
    const e = embeddedV4(v6, form);
    if (e !== null && V4_RANGES.some((r) => inCidr(r, e))) return false;
  }
  return true;
}

/** The WHATWG URL IPv4 number parser, for decimal, octal, hexadecimal and short forms. */
function whatwgV4(host: string): number | null {
  let parts = host.split(".");
  if (parts.length > 1 && parts[parts.length - 1] === "") parts = parts.slice(0, -1);
  if (parts.length === 0 || parts.length > 4) return null;
  const nums: number[] = [];
  for (const p of parts) {
    let radix = 10;
    let digits = p;
    if (/^0[xX]/.test(digits)) {
      radix = 16;
      digits = digits.slice(2);
    } else if (digits.length > 1 && digits.startsWith("0")) {
      radix = 8;
      digits = digits.slice(1);
    }
    if (p === "") return null;
    if (digits === "") {
      nums.push(0);
      continue;
    }
    const re = radix === 16 ? /^[0-9a-fA-F]+$/ : radix === 8 ? /^[0-7]+$/ : /^[0-9]+$/;
    if (!re.test(digits)) return null;
    nums.push(parseInt(digits, radix));
  }
  const lastNum = nums.pop()!;
  if (nums.some((x) => x > 255)) return null;
  if (lastNum >= 256 ** (5 - parts.length)) return null;
  return nums.reduce((acc, x, i) => acc + x * 256 ** (3 - i), 0) + lastNum;
}

// ---------- OCR oracles (R8.6, R8.11) ----------

const LOW = 0 - OCR_BOX_TOLERANCE;
const HIGH = 1 + OCR_BOX_TOLERANCE;

function nextUp(x: number): number {
  if (x === 0) return Number.MIN_VALUE;
  const f = new Float64Array([x]);
  const b = new BigInt64Array(f.buffer);
  b[0] = b[0]! + (x > 0 ? 1n : -1n);
  return f[0]!;
}
const nextDown = (x: number) => -nextUp(-x);

/** R8.11 step 1 and step 2, then the box part of R8.6. */
function boxPassesAfterClamp(b: OcrBox): boolean {
  const c = (v: number) => (v < 0 && v >= LOW ? 0 : v > 1 && v <= HIGH ? 1 : v);
  const left = c(b.left);
  const top = c(b.top);
  let width = c(b.width);
  let height = c(b.height);
  if (left + width > 1 && left + width <= HIGH) width = Math.min(width, 1 - left);
  if (top + height > 1 && top + height <= HIGH) height = Math.min(height, 1 - top);
  return [left, top, width, height].every((v) => Number.isFinite(v) && v >= 0 && v <= 1) && left + width <= 1 && top + height <= 1;
}
const confidenceOk = (c: number) => Number.isFinite(c) && c >= 0 && c <= 100;
const wordOk = (w: RawOcrWord) => confidenceOk(w.confidence) && boxPassesAfterClamp(w.box);
const isBlank = (w: RawOcrWord) => !/\S/u.test(w.text);
const ordersUnique = (ws: readonly RawOcrWord[]) => new Set(ws.map((w) => w.order)).size === ws.length;

// ---------- Value shape oracle (R11) ----------

// The state codes are read from requirements.md, "State codes" (D68), by ../state-codes.ts.
const STATES = new Set(STATE_CODES);
const PERIODS = new Set(["hour", "day", "week", "month", "year", "once"]);
const FIELD_TYPES: readonly FieldType[] = ["text", "money", "money_range", "number", "boolean", "list", "location"];

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const keysWithin = (v: Record<string, unknown>, required: readonly string[], optional: readonly string[]) => {
  const ks = Object.keys(v);
  return required.every((k) => ks.includes(k)) && ks.every((k) => required.includes(k) || optional.includes(k));
};
const fitsText = (v: unknown) => typeof v === "string" && v.length <= MAX_DOCUMENT_CHARS && /[^\p{White_Space}]/u.test(v);
const fitsMoney = (v: unknown) =>
  isObj(v) &&
  keysWithin(v, ["amount", "currency"], []) &&
  typeof v.amount === "number" &&
  Number.isFinite(v.amount) &&
  v.amount >= 0 &&
  !Object.is(v.amount, -0) &&
  v.currency === "USD";

function fitsOracle(type: FieldType, v: unknown): boolean {
  switch (type) {
    case "text":
      return fitsText(v);
    case "money":
      return fitsMoney(v);
    case "money_range":
      return (
        isObj(v) &&
        keysWithin(v, ["min", "max"], ["period"]) &&
        fitsMoney(v.min) &&
        fitsMoney(v.max) &&
        (v.min as { amount: number }).amount <= (v.max as { amount: number }).amount &&
        (!("period" in v) || (typeof v.period === "string" && PERIODS.has(v.period)))
      );
    case "number":
      return typeof v === "number" && Number.isFinite(v) && !Object.is(v, -0);
    case "boolean":
      return v === true || v === false;
    case "list":
      return Array.isArray(v) && v.length >= 1 && v.every(fitsText);
    case "location":
      return (
        isObj(v) &&
        keysWithin(v, ["text"], ["state"]) &&
        fitsText(v.text) &&
        (!("state" in v) || (typeof v.state === "string" && STATES.has(v.state)))
      );
  }
}

// ---------- Tests ----------

describe("addresses", () => {
  it("Generators: the test's own R3.4 range list matches the CIDRs in requirements.md", () => {
    const req = read(".kiro/specs/02-intake-and-extraction/requirements.md");
    const line = req.split(/\r?\n/).find((l) => l.startsWith("4. THE Address_Policy SHALL treat as non-public"));
    expect(line).toBeDefined();
    const embedded = new Set(["::ffff:0:0/96", "::/96", "64:ff9b::/96", "2002::/16"]);
    const found = [...line!.matchAll(/[0-9a-f.:]+\/\d+/g)].map((m) => m[0]).filter((c) => !embedded.has(c));
    expect(new Set(found)).toEqual(new Set([...V4_RANGES, ...V6_RANGES]));
  });

  it("Generators: arbNonPublicAddress gives addresses inside the range it names, under its form", () => {
    for (const g of sample<GeneratedNonPublicAddress>(arbNonPublicAddress)) {
      if (g.form === "ipv4") {
        expect(V4_RANGES as readonly string[]).toContain(g.range);
        const v = parseV4(g.address);
        expect(v, g.address).not.toBeNull();
        expect(inCidr(g.range, v!), `${g.address} in ${g.range}`).toBe(true);
      } else if (g.form === "ipv6") {
        expect(V6_RANGES as readonly string[]).toContain(g.range);
        const v = parseV6(g.address);
        expect(v, g.address).not.toBeNull();
        expect(inCidr(g.range, v!), `${g.address} in ${g.range}`).toBe(true);
      } else {
        expect(V4_RANGES as readonly string[]).toContain(g.range);
        const v = parseV6(g.address);
        expect(v, g.address).not.toBeNull();
        const e = embeddedV4(v!, g.form);
        expect(e, `${g.address} is ${g.form}`).not.toBeNull();
        expect(inCidr(g.range, e!), `${g.address} embeds an address in ${g.range}`).toBe(true);
      }
      expect(isPublicOracle(g.address), g.address).toBe(false);
    }
  });

  it("Generators: arbNonPublicAddress reaches every R3.4 range, the 4 added ones included, and every embedded IPv6 form", () => {
    const values = sample<GeneratedNonPublicAddress>(arbNonPublicAddress);
    const cases: Record<string, (g: GeneratedNonPublicAddress) => boolean> = {};
    for (const r of V4_RANGES) cases[`ipv4 ${r}`] = (g) => g.form === "ipv4" && g.range === r;
    for (const r of V6_RANGES) cases[`ipv6 ${r}`] = (g) => g.form === "ipv6" && g.range === r;
    for (const f of ["mapped", "compatible", "nat64", "6to4"] as const) cases[`form ${f}`] = (g) => g.form === f;
    expect(unreached(values, cases)).toEqual([]);
    for (const r of ADDED_RANGES) expect(values.some((g) => g.range === r), r).toBe(true);
  });

  it("Generators: arbPublicAddress gives only addresses outside every R3.4 range, IPv4 and IPv6", () => {
    const values = sample<string>(arbPublicAddress);
    for (const a of values) expect(isPublicOracle(a), a).toBe(true);
    expect(
      unreached(values, { ipv4: (a) => parseV4(a) !== null, ipv6: (a) => parseV4(a) === null && parseV6(a) !== null }),
    ).toEqual([]);
  });

  it("Generators: arbIpLiteral gives hosts that denote their address, in decimal, octal, hexadecimal, short and bracketed forms", () => {
    const values = sample<GeneratedIpLiteral>(arbIpLiteral);
    const shape: Record<LiteralNotation, (h: string) => boolean> = {
      dotted: (h) => parseV4(h) !== null,
      decimal: (h) => /^(0|[1-9]\d*)$/.test(h),
      octal: (h) => h.split(".").some((p) => /^0[0-7]+$/.test(p)) && !/0[xX]/.test(h),
      hex: (h) => h.split(".").some((p) => /^0[xX][0-9a-fA-F]*$/.test(p)),
      short: (h) => /^(0|[1-9]\d*)(\.(0|[1-9]\d*)){1,2}$/.test(h),
      bracketed: (h) => h.startsWith("[") && h.endsWith("]"),
    };
    for (const g of values) {
      expect(shape[g.notation](g.host), `${g.notation} ${g.host}`).toBe(true);
      const hostname = new URL(`http://${g.host}/`).hostname;
      if (g.notation === "bracketed") {
        const inner = parseV6(g.host.slice(1, -1));
        expect(inner).not.toBeNull();
        expect(inner).toBe(parseV6(g.address));
        expect(parseV6(hostname.slice(1, -1))).toBe(inner);
      } else {
        expect(whatwgV4(g.host), g.host).toBe(parseV4(g.address));
        expect(hostname).toBe(g.address);
      }
    }
    const cases: Record<string, (g: GeneratedIpLiteral) => boolean> = {};
    for (const n of Object.keys(shape) as LiteralNotation[]) cases[n] = (g) => g.notation === n;
    expect(unreached(values, cases)).toEqual([]);
  });

  it("Generators: arbWebAddress gives absolute http and https addresses with a host, no credentials and a default port", () => {
    const values = sample<string>(arbWebAddress, 200);
    for (const s of values) {
      const u = new URL(s);
      expect(["http:", "https:"]).toContain(u.protocol);
      expect(u.hostname).not.toBe("");
      expect(u.username + u.password).toBe("");
      expect(u.port).toBe("");
    }
    expect(unreached(values, { http: (s) => s.startsWith("http://"), https: (s) => s.startsWith("https://") })).toEqual([]);
  });

  it("Generators: arbRedirectChain gives absolute, relative, https to http and hostless Locations, up to MAX_REDIRECTS + 1 steps", () => {
    const values = sample<GeneratedRedirectChain>(arbRedirectChain);
    const resolve = (loc: string, base: URL): URL | null => {
      try {
        const u = new URL(loc, base);
        return u.hostname === "" ? null : u;
      } catch {
        return null;
      }
    };
    interface Walk { readonly absolute: boolean; readonly relative: boolean; readonly downgrade: boolean; readonly hostless: boolean }
    const walk = (c: GeneratedRedirectChain): Walk => {
      let prev = new URL(c.start);
      const w = { absolute: false, relative: false, downgrade: false, hostless: false };
      for (const loc of c.locations) {
        if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(loc)) w.absolute = true;
        else w.relative = true;
        const next = resolve(loc, prev);
        if (next === null) {
          w.hostless = true;
          break;
        }
        if (prev.protocol === "https:" && next.protocol === "http:") w.downgrade = true;
        prev = next;
      }
      return w;
    };
    for (const c of values) {
      expect(["http:", "https:"]).toContain(new URL(c.start).protocol);
      expect(c.locations.length).toBeLessThanOrEqual(MAX_REDIRECTS + 1);
    }
    expect(
      unreached(values, {
        "no Redirect": (c) => c.locations.length === 0,
        "MAX_REDIRECTS + 1 Redirects": (c) => c.locations.length === MAX_REDIRECTS + 1,
        "absolute Location": (c) => walk(c).absolute,
        "relative Location": (c) => walk(c).relative,
        "https to http": (c) => walk(c).downgrade,
        "hostless Location": (c) => walk(c).hostless,
      }),
    ).toEqual([]);
  });

  it("Generators: arbFetchResponse gives 200 responses around MAX_FETCH_BYTES, with accepted types in any case and with parameters, and other types", () => {
    // 60 runs, not 2,000: a sample can hold more than 5 MB of body bytes, and 60 still shows each case
    // here, which are drawn with a large weight.
    const values = sample<ResponseScript>(arbFetchResponse, 60);
    const total = (r: ResponseScript) => (r.chunks ?? []).reduce((n, c) => n + c.length, 0);
    const media = (r: ResponseScript) => r.contentType?.split(";")[0]!.trim().toLowerCase();
    const accepted = new Set(["text/html", "application/xhtml+xml", "application/pdf"]);
    for (const r of values) expect(r.status).toBe(200);
    expect(
      unreached(values, {
        "exactly MAX_FETCH_BYTES": (r) => total(r) === MAX_FETCH_BYTES,
        "MAX_FETCH_BYTES + 1": (r) => total(r) === MAX_FETCH_BYTES + 1,
        "small body": (r) => total(r) <= 1024,
        "more than 1 chunk": (r) => (r.chunks ?? []).length > 1,
        "accepted type with an uppercase letter": (r) => accepted.has(media(r) ?? "") && /[A-Z]/.test(r.contentType!),
        "accepted type with a parameter": (r) => accepted.has(media(r) ?? "") && r.contentType!.includes(";"),
        "type outside R4.3": (r) => r.contentType !== undefined && !accepted.has(media(r)!),
      }),
    ).toEqual([]);
  });
});

describe("requests and configuration", () => {
  it("Generators: arbRawIntakeRequest gives no field, an empty file list, an empty text field, 2 or more PDFs, and a PDF with photos", () => {
    const values = sample<RawIntakeRequest>(arbRawIntakeRequest);
    const pdfCount = (r: RawIntakeRequest) => (r.files ?? []).filter(isPdfBytes).length;
    expect(
      unreached(values, {
        "no field": (r) => Object.keys(r).length === 0,
        "empty file list": (r) => Array.isArray(r.files) && r.files.length === 0,
        "present but empty text": (r) => "text" in r && r.text === "",
        "text only": (r) => typeof r.text === "string" && r.text !== "" && !("webAddress" in r) && !("files" in r),
        "web address only": (r) => typeof r.webAddress === "string" && !("text" in r) && !("files" in r),
        "one PDF only": (r) => !("text" in r) && !("webAddress" in r) && r.files?.length === 1 && pdfCount(r) === 1,
        "photos only": (r) => !("text" in r) && !("webAddress" in r) && (r.files?.length ?? 0) > 0 && pdfCount(r) === 0,
        "2 or more PDFs": (r) => pdfCount(r) >= 2,
        "a PDF with photos": (r) => pdfCount(r) >= 1 && (r.files ?? []).some((f) => !isPdfBytes(f)),
        "2 Source_Kinds": (r) => ["text", "webAddress", "files"].filter((k) => k in r).length >= 2,
      }),
    ).toEqual([]);
  });

  it("Generators: arbPastedText reaches MAX_DOCUMENT_CHARS, one unit more, blank text and mixed line endings", () => {
    // 200 runs, not 2,000: a sample can hold 200,001 characters. Long and blank texts are drawn with a
    // large weight, so 200 runs show each case.
    const values = sample<string>(arbPastedText, 200);
    expect(
      unreached(values, {
        "exactly MAX_DOCUMENT_CHARS, not blank": (s) => s.length === MAX_DOCUMENT_CHARS && /\S/u.test(s),
        "MAX_DOCUMENT_CHARS + 1": (s) => s.length === MAX_DOCUMENT_CHARS + 1,
        "blank and not empty": (s) => s.length > 0 && !/\S/u.test(s),
        "mixed line endings": (s) => s.includes("\r\n") && /[^\r]\n/.test(s),
      }),
    ).toEqual([]);
  });

  it("Generators: arbGoodConfig gives valid maps with every tool choice form", () => {
    const values = sample<Env>(arbGoodConfig, 500);
    for (const env of values) {
      expect(env.SHALL_BEDROCK_MODEL_ID?.startsWith("us.")).toBe(true);
      expect(env.SHALL_BEDROCK_REGION).toBe("us-east-1");
      expect(typeof env.SHALL_TEXTRACT_REGION === "string" && env.SHALL_TEXTRACT_REGION !== "").toBe(true);
      expect([undefined, "", "tool", "any"]).toContain(env.SHALL_BEDROCK_TOOL_CHOICE);
    }
    expect(
      unreached(values, {
        unset: (e) => e.SHALL_BEDROCK_TOOL_CHOICE === undefined,
        empty: (e) => e.SHALL_BEDROCK_TOOL_CHOICE === "",
        tool: (e) => e.SHALL_BEDROCK_TOOL_CHOICE === "tool",
        any: (e) => e.SHALL_BEDROCK_TOOL_CHOICE === "any",
      }),
    ).toEqual([]);
  });

  it("Generators: arbBadConfig always has a fault, and reaches each fault of R1.11 and R9.11 to R9.13 alone and in combination", () => {
    type Fault = "missing_model_id" | "missing_bedrock_region" | "missing_textract_region" | "model_id_not_us" | "region_not_us_east_1" | "invalid_tool_choice";
    const unsetOrEmpty = (v: string | undefined) => v === undefined || v === "";
    const faults = (e: Env): Fault[] => {
      const out: Fault[] = [];
      const m = e.SHALL_BEDROCK_MODEL_ID;
      const r = e.SHALL_BEDROCK_REGION;
      const t = e.SHALL_BEDROCK_TOOL_CHOICE;
      if (unsetOrEmpty(m)) out.push("missing_model_id");
      else if (!m!.startsWith("us.")) out.push("model_id_not_us");
      if (unsetOrEmpty(r)) out.push("missing_bedrock_region");
      else if (r !== "us-east-1") out.push("region_not_us_east_1");
      if (unsetOrEmpty(e.SHALL_TEXTRACT_REGION)) out.push("missing_textract_region");
      if (!unsetOrEmpty(t) && t !== "tool" && t !== "any") out.push("invalid_tool_choice");
      return out;
    };
    fc.assert(fc.property(arbBadConfig as fc.Arbitrary<Env>, (e) => faults(e).length >= 1));
    const values = sample<Env>(arbBadConfig);
    const alone = (f: Fault) => (e: Env) => faults(e).length === 1 && faults(e)[0] === f;
    const all: Fault[] = ["missing_model_id", "missing_bedrock_region", "missing_textract_region", "model_id_not_us", "region_not_us_east_1", "invalid_tool_choice"];
    const cases: Record<string, (e: Env) => boolean> = {};
    for (const f of all) cases[`${f} alone`] = alone(f);
    Object.assign(cases, {
      "2 or more faults": (e: Env) => faults(e).length >= 2,
      "model ID unset": (e: Env) => e.SHALL_BEDROCK_MODEL_ID === undefined,
      "model ID empty": (e: Env) => e.SHALL_BEDROCK_MODEL_ID === "",
      "Bedrock Region unset": (e: Env) => e.SHALL_BEDROCK_REGION === undefined,
      "Bedrock Region empty": (e: Env) => e.SHALL_BEDROCK_REGION === "",
      "Textract Region unset": (e: Env) => e.SHALL_TEXTRACT_REGION === undefined,
      "Textract Region empty": (e: Env) => e.SHALL_TEXTRACT_REGION === "",
      'model ID with "US."': (e: Env) => e.SHALL_BEDROCK_MODEL_ID?.startsWith("US.") === true,
      'model ID with "global."': (e: Env) => e.SHALL_BEDROCK_MODEL_ID?.startsWith("global.") === true,
      'Region "us-west-2"': (e: Env) => e.SHALL_BEDROCK_REGION === "us-west-2",
      'Region "us-east-1 "': (e: Env) => e.SHALL_BEDROCK_REGION === "us-east-1 ",
      'tool choice "Tool"': (e: Env) => e.SHALL_BEDROCK_TOOL_CHOICE === "Tool",
      'tool choice "none"': (e: Env) => e.SHALL_BEDROCK_TOOL_CHOICE === "none",
      'tool choice " tool"': (e: Env) => e.SHALL_BEDROCK_TOOL_CHOICE === " tool",
    });
    expect(unreached(values, cases)).toEqual([]);
  });
});

describe("address text", () => {
  it("Generators: arbWhiteSpaceRun gives runs of White_Space only, never U+FEFF, and reaches each named character", () => {
    fc.assert(
      fc.property(arbWhiteSpaceRun as fc.Arbitrary<string>, (s) => s.length >= 1 && [...s].every(isWs) && !s.includes(FEFF)),
    );
    const values = sample<string>(arbWhiteSpaceRun);
    const named = { "U+0020": " ", tab: "\t", "line feed": "\n", "U+0085": "\u0085", "U+00A0": "\u00A0", "U+2028": "\u2028", "U+3000": "\u3000" };
    const cases: Record<string, (s: string) => boolean> = {};
    for (const [name, c] of Object.entries(named)) cases[name] = (s) => s.includes(c);
    cases["run of 2 or more"] = (s) => s.length >= 2;
    expect(unreached(values, cases)).toEqual([]);
  });

  it("Generators: arbNoSchemeText never has a scheme and \"://\" after White_Space_Trim", () => {
    fc.assert(fc.property(arbNoSchemeText as fc.Arbitrary<string>, (s) => !SCHEME_PREFIX.test(trimOracle(s))));
  });

  it("Generators: arbNoSchemeText reaches a tab in the scheme, a U+FEFF before the scheme, \"scheme:\" with no \"//\", and White_Space at either end", () => {
    const values = sample<string>(arbNoSchemeText);
    expect(
      unreached(values, {
        "tab inside the scheme": (s) => {
          const t = trimOracle(s);
          return t.includes("\t") && SCHEME_PREFIX.test(t.replaceAll("\t", ""));
        },
        "U+FEFF before the scheme": (s) => {
          const t = trimOracle(s);
          return t.startsWith(FEFF) && SCHEME_PREFIX.test(t.slice(1));
        },
        '"scheme:" with no "//"': (s) => /^[a-zA-Z][a-zA-Z0-9+.-]*:(?!\/\/)/.test(trimOracle(s)),
        "leading White_Space": (s) => s.length > 0 && isWs(s[0]!),
        "trailing White_Space": (s) => s.length > 0 && isWs(s[s.length - 1]!),
      }),
    ).toEqual([]);
  });

  it("Generators: arbAddressText reaches any string, White_Space and U+FEFF at either end, mixed-case http and https, other schemes, host:port and scheme: with no //", () => {
    const values = sample<string>(arbAddressText);
    const t = trimOracle;
    const mixed = (s: string, scheme: "http" | "https") => {
      const m = new RegExp(`^(${scheme}):\\/\\/`, "i").exec(t(s));
      return m !== null && m[1] !== scheme;
    };
    expect(
      unreached(values, {
        "leading White_Space run": (s) => s.length > 0 && isWs(s[0]!),
        "trailing White_Space run": (s) => s.length > 0 && isWs(s[s.length - 1]!),
        "U+FEFF at the start": (s) => s.startsWith(FEFF),
        "U+FEFF at the end": (s) => s.endsWith(FEFF),
        "mixed-case http": (s) => mixed(s, "http"),
        "mixed-case https": (s) => mixed(s, "https"),
        "other scheme with ://": (s) => SCHEME_PREFIX.test(t(s)) && !/^https?:\/\//i.test(t(s)),
        "host:port": (s) => /^[a-zA-Z0-9.-]+:\d+(\/|$)/.test(t(s)),
        '"scheme:" with no "//"': (s) => /^[a-zA-Z][a-zA-Z0-9+.-]*:(?!\/\/|\d)/.test(t(s)),
        "any other string": (s) => !SCHEME_PREFIX.test(t(s)) && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(t(s)) && /[^\x00-\x7F]/u.test(s.replaceAll(FEFF, "")),
      }),
    ).toEqual([]);
  });
});

describe("photos and drafts", () => {
  const kindOf = (head: Uint8Array): FileKind => {
    if (startsWith(head, PDF_HEAD)) return "pdf";
    if (startsWith(head, JPEG_HEAD)) return "jpeg";
    if (startsWith(head, PNG_HEAD)) return "png";
    if (FTYP.every((x, i) => head[4 + i] === x)) return "heic";
    return "other";
  };

  it("Generators: arbPhotoList keeps PDFs apart from the photos, and its merged list holds both in order", () => {
    fc.assert(
      fc.property(arbPhotoList as fc.Arbitrary<GeneratedPhotoList>, (l) => {
        expect(l.photos.length).toBeGreaterThanOrEqual(1);
        expect(l.photos.length).toBeLessThanOrEqual(2 * MAX_OCR_PAGES);
        expect(l.files.length).toBe(l.photos.length + l.pdfs.length);
        expect(l.pdfPositions.length).toBe(l.pdfs.length);
        const at = new Set(l.pdfPositions);
        expect(l.files.filter((_, i) => !at.has(i))).toEqual(l.photos);
        expect(l.pdfPositions.map((i) => l.files[i])).toEqual(l.pdfs);
        for (const p of l.photos) {
          expect(p.kind).not.toBe("pdf");
          expect(kindOf(p.head)).toBe(p.kind);
          expect(p.size).toBeGreaterThanOrEqual(p.head.length);
        }
        for (const f of l.pdfs) {
          expect(f.kind).toBe("pdf");
          expect(isPdfBytes(f.head)).toBe(true);
          expect(f.size).toBeGreaterThanOrEqual(f.head.length);
        }
      }),
    );
  });

  it("Generators: arbPhotoList reaches 1 and 2 times MAX_OCR_PAGES photos, every type, both sides of MAX_IMAGE_BYTES, and PDFs at any position and size", () => {
    const values = sample<GeneratedPhotoList>(arbPhotoList);
    const cases: Record<string, (l: GeneratedPhotoList) => boolean> = {
      "1 photo": (l) => l.photos.length === 1,
      "2 times MAX_OCR_PAGES photos": (l) => l.photos.length === 2 * MAX_OCR_PAGES,
      "MAX_OCR_PAGES photos": (l) => l.photos.length === MAX_OCR_PAGES,
      "MAX_OCR_PAGES + 1 photos": (l) => l.photos.length === MAX_OCR_PAGES + 1,
      "photo at most MAX_IMAGE_BYTES": (l) => l.photos.some((p) => p.size <= MAX_IMAGE_BYTES),
      "photo above MAX_IMAGE_BYTES": (l) => l.photos.some((p) => p.size > MAX_IMAGE_BYTES),
      "photo of exactly MAX_IMAGE_BYTES": (l) => l.photos.some((p) => p.size === MAX_IMAGE_BYTES),
      "no PDF": (l) => l.pdfs.length === 0,
      "2 or more PDFs": (l) => l.pdfs.length >= 2,
      "PDF first": (l) => l.pdfPositions.includes(0),
      "PDF last": (l) => l.pdfPositions.includes(l.files.length - 1) && l.photos.length > 0,
      "PDF in the middle": (l) => l.pdfPositions.some((i) => i > 0 && i < l.files.length - 1),
      "PDF above MAX_IMAGE_BYTES": (l) => l.pdfs.some((p) => p.size > MAX_IMAGE_BYTES),
    };
    for (const k of ["jpeg", "png", "heic", "other"] as const) cases[`photo of type ${k}`] = (l) => l.photos.some((p) => p.kind === k);
    expect(unreached(values, cases)).toEqual([]);
  });

  it("Generators: fileBytes builds exactly size bytes that start with the head", () => {
    const f: GeneratedFile = { kind: "jpeg", head: new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), size: 10 };
    const b = (fileBytes as (f: GeneratedFile) => Uint8Array)(f);
    expect(b.length).toBe(10);
    expect([...b.subarray(0, 4)]).toEqual([0xff, 0xd8, 0xff, 0xe0]);
  });

  it("Generators: arbPhotoBytes gives bytes whose head matches their kind, never a PDF, and reaches every kind", () => {
    const values = sample<{ kind: FileKind; bytes: Uint8Array }>(arbPhotoBytes, 500);
    for (const v of values) {
      expect(v.kind).not.toBe("pdf");
      expect(kindOf(v.bytes)).toBe(v.kind);
    }
    const cases: Record<string, (v: { kind: FileKind }) => boolean> = {};
    for (const k of ["jpeg", "png", "heic", "other"] as const) cases[k] = (v) => v.kind === k;
    expect(unreached(values, cases)).toEqual([]);
  });

  it("Generators: arbImageSize gives positive integer sizes, landscape, portrait, square, 1 pixel and above MAX_PHOTO_LONG_SIDE_PX", () => {
    const values = sample<{ width: number; height: number }>(arbImageSize, 500);
    for (const v of values) {
      expect(Number.isInteger(v.width) && v.width >= 1).toBe(true);
      expect(Number.isInteger(v.height) && v.height >= 1).toBe(true);
    }
    expect(
      unreached(values, {
        landscape: (v) => v.width > v.height,
        portrait: (v) => v.height > v.width,
        square: (v) => v.width === v.height,
        "a side of 1": (v) => v.width === 1 || v.height === 1,
        "long side above MAX_PHOTO_LONG_SIDE_PX": (v) => Math.max(v.width, v.height) > MAX_PHOTO_LONG_SIDE_PX,
        "long side at most MAX_PHOTO_LONG_SIDE_PX": (v) => Math.max(v.width, v.height) <= MAX_PHOTO_LONG_SIDE_PX,
      }),
    ).toEqual([]);
  });

  it("Generators: arbIntakeDraft fills every part and reaches each chosen kind", async () => {
    const values = sample<GeneratedIntakeDraft>(arbIntakeDraft, 200);
    const head = async (b: Blob) => new Uint8Array(await b.slice(0, 8).arrayBuffer());
    for (const d of values) {
      expect(d.text).not.toBe("");
      expect(d.webAddress).not.toBe("");
      expect(d.pdf).toBeInstanceOf(Blob);
      expect(isPdfBytes(await head(d.pdf!))).toBe(true);
      expect(d.photos.length).toBeGreaterThanOrEqual(1);
      for (const p of d.photos) {
        const h = await head(p);
        expect(startsWith(h, JPEG_HEAD) || startsWith(h, PNG_HEAD)).toBe(true);
      }
    }
    const cases: Record<string, (d: GeneratedIntakeDraft) => boolean> = {};
    for (const k of ["pasted_text", "web_address", "pdf", "photos"] as const) cases[k] = (d) => d.chosen === k;
    expect(unreached(values, cases)).toEqual([]);
  });
});

describe("HTML and PDF", () => {
  it("Generators: arbHtmlPage places distinct markers, each excluded marker literally, and reaches every Excluded_Element, hidden, split markers and malformed pages", () => {
    const values = sample<GeneratedHtmlPage>(arbHtmlPage, 1_000);
    for (const p of values) {
      const all = [...p.visible, ...p.excluded, ...p.blockPairs.flat()];
      for (const m of all) expect(m.length).toBeGreaterThan(0);
      expect(new Set([...p.visible, ...p.excluded]).size).toBe(p.visible.length + p.excluded.length);
      for (const m of p.excluded) expect(p.html.includes(m), m).toBe(true);
    }
    const cases: Record<string, (p: GeneratedHtmlPage) => boolean> = {
      "hidden attribute": (p) => /\shidden[\s=>]/i.test(p.html),
      "visible marker split across inline elements": (p) => p.visible.some((m) => !p.html.includes(m)),
      "adjacent block markers": (p) => p.blockPairs.length > 0,
      malformed: (p) => p.malformed,
      "well formed": (p) => !p.malformed,
    };
    for (const tag of ["script", "style", "noscript", "template", "svg", "iframe", "object"]) {
      cases[`<${tag}>`] = (p) => p.excluded.length > 0 && new RegExp(`<${tag}[\\s>]`, "i").test(p.html);
    }
    expect(unreached(values, cases)).toEqual([]);
  });

  it("Generators: arbFakePdf gives read and split scripts for every PDF path case", () => {
    // 300 runs: a split page above TEXTRACT_SYNC_MAX_BYTES is large, and the cases are drawn with a
    // large weight, so 300 runs show each one.
    const values = sample<GeneratedFakePdf>(arbFakePdf, 300);
    const nonWs = (s: string) => (s.match(/\S/gu) ?? []).length;
    for (const v of values) if (v.read.ok) expect(v.read.pageTexts.length).toBe(v.read.pageCount);
    const ok = (v: GeneratedFakePdf) => (v.read.ok ? v.read : null);
    expect(
      unreached(values, {
        protected: (v) => !v.read.ok && v.read.failure === "protected",
        unreadable: (v) => !v.read.ok && v.read.failure === "unreadable",
        "every page a Text_Layer_Page": (v) => ok(v) !== null && ok(v)!.pageTexts.every((t) => nonWs(t) >= MIN_TEXT_LAYER_CHARS),
        "a page with no Text_Layer": (v) => ok(v) !== null && ok(v)!.pageTexts.some((t) => nonWs(t) < MIN_TEXT_LAYER_CHARS),
        "more than MAX_PDF_PAGES": (v) => (ok(v)?.pageCount ?? 0) > MAX_PDF_PAGES,
        "more than MAX_OCR_PAGES, at most MAX_PDF_PAGES": (v) => {
          const n = ok(v)?.pageCount ?? 0;
          return n > MAX_OCR_PAGES && n <= MAX_PDF_PAGES;
        },
        "split fails": (v) => v.split.kind === "fail",
        "split throws": (v) => v.split.kind === "throw",
        "split gives the wrong page count": (v) => v.split.kind === "pages" && ok(v) !== null && v.split.pages.length !== ok(v)!.pageCount,
        "split page above TEXTRACT_SYNC_MAX_BYTES": (v) => v.split.kind === "pages" && v.split.pages.some((p) => p.length > TEXTRACT_SYNC_MAX_BYTES),
      }),
    ).toEqual([]);
  });

  it("Generators: arbPdfSpec gives page texts only, in printable ASCII, with text pages and blank pages", () => {
    const values = sample<GeneratedPdfSpec>(arbPdfSpec, 500);
    for (const v of values) {
      expect(Object.keys(v)).toEqual(["pages"]);
      expect(v.pages.length).toBeGreaterThanOrEqual(1);
      for (const p of v.pages) expect(/^[\x20-\x7E\n]*$/.test(p), p).toBe(true);
    }
    expect(
      unreached(values, {
        "a Text_Layer page": (v) => v.pages.some((p) => (p.match(/\S/g) ?? []).length >= MIN_TEXT_LAYER_CHARS),
        "a blank page": (v) => v.pages.some((p) => !/\S/.test(p)),
        "2 or more pages": (v) => v.pages.length >= 2,
      }),
    ).toEqual([]);
  });
});

describe("OCR", () => {
  it("Generators: arbOcrPages gives valid words with unique orders, and reaches blank words, internal whitespace, several lines and several pages", () => {
    const values = sample<readonly (readonly RawOcrWord[])[]>(arbOcrPages, 500);
    for (const pages of values) {
      for (const ws of pages) {
        expect(ordersUnique(ws)).toBe(true);
        for (const w of ws) {
          expect(confidenceOk(w.confidence)).toBe(true);
          const b = w.box;
          expect([b.left, b.top, b.width, b.height].every((v) => v >= 0 && v <= 1)).toBe(true);
          expect(b.left + b.width <= 1 && b.top + b.height <= 1).toBe(true);
          expect(Number.isInteger(w.line) && w.line >= 0).toBe(true);
        }
      }
    }
    const words = (p: readonly (readonly RawOcrWord[])[]) => p.flat();
    expect(
      unreached(values, {
        "blank word": (p) => words(p).some(isBlank),
        "internal whitespace": (p) => words(p).some((w) => /\S\s+\S/u.test(w.text)),
        "2 or more lines on a page": (p) => p.some((ws) => new Set(ws.map((w) => w.line)).size >= 2),
        "2 or more pages": (p) => p.length >= 2,
      }),
    ).toEqual([]);
  });

  it("Generators: arbOcrBox stays finite from -1 to 2 and reaches 0, 1, the tolerance bounds, their neighbours and the exact sums", () => {
    const values = sample<OcrBox>(arbOcrBox);
    const vals = (b: OcrBox) => [b.left, b.top, b.width, b.height];
    for (const b of values) for (const v of vals(b)) expect(Number.isFinite(v) && v >= -1 && v <= 2).toBe(true);
    const cases: Record<string, (b: OcrBox) => boolean> = {};
    for (const [name, x] of [["0", 0], ["1", 1], ["0 - OCR_BOX_TOLERANCE", LOW], ["1 + OCR_BOX_TOLERANCE", HIGH]] as const) {
      cases[name] = (b) => vals(b).includes(x);
      cases[`next double above ${name}`] = (b) => vals(b).includes(nextUp(x));
      cases[`next double below ${name}`] = (b) => vals(b).includes(nextDown(x));
    }
    cases["a sum exactly 1"] = (b) => b.left + b.width === 1 || b.top + b.height === 1;
    cases["a sum exactly 1 + OCR_BOX_TOLERANCE"] = (b) => b.left + b.width === HIGH || b.top + b.height === HIGH;
    expect(unreached(values, cases)).toEqual([]);
  });

  it("Generators: arbOcrFailurePlan has good pages before the first failing page, and that page fails as its kind says", () => {
    fc.assert(
      fc.property(arbOcrFailurePlan as fc.Arbitrary<GeneratedOcrFailurePlan>, (plan) => {
        expect(plan.failAt).toBeGreaterThanOrEqual(1);
        expect(plan.pages.length).toBeGreaterThanOrEqual(plan.failAt);
        expect(plan.pages.length).toBeLessThanOrEqual(MAX_OCR_PAGES);
        for (const page of plan.pages.slice(0, plan.failAt - 1)) {
          expect(page.result).toBe("words");
          if (page.result !== "words") return;
          expect(page.delayMs === undefined || page.delayMs <= OCR_PAGE_TIMEOUT_MS).toBe(true);
          expect(page.words.some((w) => !isBlank(w))).toBe(true);
          expect(page.words.every(wordOk)).toBe(true);
          expect(ordersUnique(page.words)).toBe(true);
        }
        const f = plan.pages[plan.failAt - 1]!;
        const delay = "delayMs" in f ? f.delayMs : undefined;
        if (plan.failure === "timeout") {
          expect(delay !== undefined && delay > OCR_PAGE_TIMEOUT_MS).toBe(true);
          return;
        }
        expect(delay === undefined || delay <= OCR_PAGE_TIMEOUT_MS).toBe(true);
        if (plan.failure === "throttled" || plan.failure === "error") {
          expect(f.result).toBe(plan.failure);
          return;
        }
        expect(f.result).toBe("words");
        if (f.result !== "words") return;
        const ws = f.words;
        switch (plan.failure) {
          case "no_words":
            expect(ws.length).toBe(0);
            break;
          case "only_blank_words":
            expect(ws.length >= 1 && ws.every(isBlank) && ws.every(wordOk) && ordersUnique(ws)).toBe(true);
            break;
          case "bad_confidence":
            expect(ws.some((w) => !confidenceOk(w.confidence))).toBe(true);
            break;
          case "bad_box":
            expect(ws.some((w) => !boxPassesAfterClamp(w.box))).toBe(true);
            break;
          case "shared_order":
            expect(ws.every(wordOk) && !ordersUnique(ws)).toBe(true);
            break;
          case "blank_words_and_bad_box":
            expect(ws.length >= 2 && ws.every(isBlank) && ws.some((w) => !boxPassesAfterClamp(w.box))).toBe(true);
            break;
        }
      }),
    );
  });

  it("Generators: arbOcrFailurePlan reaches every failure kind, every first failing page, both origins, and a bad box among blank and good words", () => {
    const values = sample<GeneratedOcrFailurePlan>(arbOcrFailurePlan);
    const kinds: OcrFailureKind[] = ["no_words", "only_blank_words", "bad_confidence", "bad_box", "shared_order", "blank_words_and_bad_box", "throttled", "timeout", "error"];
    const cases: Record<string, (p: GeneratedOcrFailurePlan) => boolean> = {};
    for (const k of kinds) cases[k] = (p) => p.failure === k;
    for (let n = 1; n <= MAX_OCR_PAGES; n++) cases[`first failing page ${n}`] = (p) => p.failAt === n;
    cases.photo = (p) => p.origin === "photo";
    cases.pdf = (p) => p.origin === "pdf";
    cases["MAX_OCR_PAGES pages"] = (p) => p.pages.length === MAX_OCR_PAGES;
    cases["bad box among blank and good words"] = (p) => {
      const f = p.pages[p.failAt - 1]!;
      return p.failure === "bad_box" && f.result === "words" && f.words.some(isBlank) && f.words.some((w) => !isBlank(w) && wordOk(w));
    };
    expect(unreached(values, cases)).toEqual([]);
  });
});

describe("extraction", () => {
  it("Generators: arbModelOutputFor reaches every top-level shape and every claim fault", () => {
    // 1,000 runs: each sample builds a pack, a Document and an output, and the cases are drawn with a
    // large weight, so 1,000 runs show each one.
    const arb = fc
      .tuple(arbValidPack as fc.Arbitrary<RulePack>, arbPlainDoc as fc.Arbitrary<Document>)
      .chain(([raw, doc]) => {
        const pack = (mustValidate as (p: RulePack) => RulePack)(raw);
        return (arbModelOutputFor as (p: RulePack, d: Document) => fc.Arbitrary<ModelOutput>)(pack, doc).map((output) => ({ pack, output }));
      });
    const values = sample<{ pack: RulePack; output: ModelOutput }>(arb, 1_000);
    const claims = (o: ModelOutput): unknown[] | null => {
      if (o.toolCalls.length !== 1 || o.toolCalls[0]!.name !== "record_fields") return null;
      const input = o.toolCalls[0]!.input;
      return isObj(input) && Array.isArray(input.claims) ? input.claims : null;
    };
    const declared = (p: RulePack) => new Set(p.fields.map((f) => f.id as string));
    const some = (pred: (c: unknown, v: { pack: RulePack; output: ModelOutput }) => boolean) => (v: { pack: RulePack; output: ModelOutput }) =>
      (claims(v.output) ?? []).some((c) => pred(c, v));
    const named = (c: unknown): c is { field: string; status?: unknown } => isObj(c) && typeof c.field === "string";
    expect(
      unreached(values, {
        "no tool call": (v) => v.output.toolCalls.length === 0,
        "2 or more tool calls": (v) => v.output.toolCalls.length >= 2,
        "another tool name": (v) => v.output.toolCalls.length === 1 && v.output.toolCalls[0]!.name !== "record_fields",
        "claims not a list": (v) =>
          v.output.toolCalls.length === 1 && v.output.toolCalls[0]!.name === "record_fields" && claims(v.output) === null,
        "valid top level": (v) => claims(v.output) !== null,
        "claim not an object": some((c) => !isObj(c)),
        "claim with no field name": some((c) => isObj(c) && !("field" in c)),
        "claim with a non-string field name": some((c) => isObj(c) && "field" in c && typeof c.field !== "string"),
        "claim for an undeclared Field": some((c, v) => named(c) && !declared(v.pack).has(c.field)),
        "status outside the 3": some((c) => named(c) && !["found", "absent", "unsure"].includes(c.status as string)),
        found: some((c) => named(c) && c.status === "found"),
        absent: some((c) => named(c) && c.status === "absent"),
        unsure: some((c) => named(c) && c.status === "unsure"),
        "duplicate claim": (v) => {
          const ids = (claims(v.output) ?? []).filter(named).map((c) => c.field);
          return new Set(ids).size < ids.length;
        },
        "declared Field with no claim": (v) => {
          const c = claims(v.output);
          if (c === null) return false;
          const ids = new Set(c.filter(named).map((x) => x.field));
          return [...declared(v.pack)].some((id) => !ids.has(id));
        },
      }),
    ).toEqual([]);
  });

  it("Generators: arbValueFor gives values that fit their type under R11", () => {
    for (const t of FIELD_TYPES) {
      fc.assert(fc.property((arbValueFor as (t: FieldType) => fc.Arbitrary<unknown>)(t), (v) => fitsOracle(t, v)));
    }
  });

  it("Generators: arbNearValue gives values that do not fit their type, and reaches the R11.7 near misses", () => {
    const near = arbNearValue as (t: FieldType) => fc.Arbitrary<unknown>;
    for (const t of FIELD_TYPES) fc.assert(fc.property(near(t), (v) => !fitsOracle(t, v)));
    const reach = (t: FieldType, cases: Record<string, (v: unknown) => boolean>) =>
      expect(unreached(sample<unknown>(near(t), 500), cases), t).toEqual([]);
    reach("number", { "numeric string": (v) => typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v)), "negative zero": (v) => Object.is(v, -0) });
    reach("boolean", { '"true"': (v) => v === "true" });
    reach("money", { "bare number": (v) => typeof v === "number", "extra key": (v) => isObj(v) && Object.keys(v).length > 2 });
    reach("money_range", { "null period": (v) => isObj(v) && "period" in v && v.period === null });
    reach("location", { string: (v) => typeof v === "string", "null state": (v) => isObj(v) && "state" in v && v.state === null });
    reach("text", { "White_Space only": (v) => typeof v === "string" && v.length > 0 && !/[^\p{White_Space}]/u.test(v) });
    reach("list", { "empty list": (v) => Array.isArray(v) && v.length === 0 });
  });

  it("Generators: arbNumericString gives strings that Number reads as finite, and reaches each form", () => {
    fc.assert(fc.property(arbNumericString, (s) => typeof s === "string" && Number.isFinite(Number(s))));
    expect(
      unreached(sample<string>(arbNumericString), {
        "whole number": (s) => /^\d+$/.test(s),
        negative: (s) => s.startsWith("-"),
        decimal: (s) => /^-?\d*\.\d+$/.test(s),
        exponent: (s) => /e/.test(s),
        '"85000"': (s) => s === "85000",
        "spaces around": (s) => s !== s.trim(),
      }),
    ).toEqual([]);
  });

  it("Generators: arbWithExtraKey gives a fitting value plus exactly one key its shape does not allow, and reaches a key of another shape and a null value", () => {
    const allowedKeys: Record<ObjectFieldType, readonly string[]> = {
      money: ["amount", "currency"],
      money_range: ["min", "max", "period"],
      location: ["text", "state"],
    };
    for (const t of Object.keys(allowedKeys) as ObjectFieldType[]) {
      const allowed = allowedKeys[t];
      fc.assert(
        fc.property(arbWithExtraKey(t), (v) => {
          const extra = Object.keys(v).filter((k) => !allowed.includes(k));
          if (extra.length !== 1) return false;
          const rest = Object.fromEntries(Object.entries(v).filter(([k]) => k !== extra[0]));
          return fitsOracle(t, rest) && !fitsOracle(t, v);
        }),
      );
      const otherShapeKeys = Object.values(allowedKeys).flat().filter((k) => !allowed.includes(k));
      const extraOf = (v: Record<string, unknown>) => Object.keys(v).find((k) => !allowed.includes(k))!;
      expect(
        unreached(sample<Record<string, unknown>>(arbWithExtraKey(t)), {
          "key of another shape": (v) => otherShapeKeys.includes(extraOf(v)),
          "null value": (v) => v[extraOf(v)] === null,
          "other key name": (v) => !otherShapeKeys.includes(extraOf(v)),
        }),
        t,
      ).toEqual([]);
    }
  });

  it("Generators: arbQuotePlacement reaches each kind, and each kind has the place count its name says", () => {
    const values = sample<GeneratedQuotePlacement>(arbQuotePlacement);
    const plain = /^[A-Za-z0-9$,.]+( [A-Za-z0-9$,.]+)*$/;
    const places = (text: string, q: string) => {
      const out: number[] = [];
      for (let i = text.indexOf(q); i >= 0; i = text.indexOf(q, i + 1)) out.push(i);
      return out;
    };
    for (const g of values) {
      if (g.kind === "blank") {
        expect(g.quote.length >= 1 && [...g.quote].every((c) => isWs(c) || c === "\u00AD")).toBe(true);
        continue;
      }
      expect(plain.test(g.text), g.text).toBe(true);
      expect(plain.test(g.quote), g.quote).toBe(true);
      const p = places(g.text, g.quote);
      switch (g.kind) {
        case "once":
          expect(p.length).toBe(1);
          break;
        case "twice":
          expect(p.length === 2 && p[1]! >= p[0]! + g.quote.length).toBe(true);
          break;
        case "overlapping_twice":
          expect(p.length >= 2 && p.some((x, i) => i > 0 && x < p[i - 1]! + g.quote.length)).toBe(true);
          break;
        case "one_letter_changed": {
          expect(p.length).toBe(0);
          let found = false;
          for (let i = 0; i + g.quote.length <= g.text.length && !found; i++) {
            const w = g.text.slice(i, i + g.quote.length);
            const diffs = [...w].map((c, k) => k).filter((k) => w[k] !== g.quote[k]);
            found = diffs.length === 1 && /\p{L}/u.test(w[diffs[0]!]!) && /\p{L}/u.test(g.quote[diffs[0]!]!);
          }
          expect(found, `${g.quote} in ${g.text}`).toBe(true);
          break;
        }
        case "cut_digit_run": {
          expect(p.length).toBe(1);
          const s = p[0]!;
          const e = s + g.quote.length;
          const cutStart = s > 0 && /\d/.test(g.text[s - 1]!) && /\d/.test(g.quote[0]!);
          const cutEnd = e < g.text.length && /\d/.test(g.text[e]!) && /\d/.test(g.quote[g.quote.length - 1]!);
          expect(cutStart || cutEnd, `${g.quote} in ${g.text}`).toBe(true);
          break;
        }
      }
    }
    const cases: Record<string, (g: GeneratedQuotePlacement) => boolean> = {};
    for (const k of ["once", "twice", "overlapping_twice", "one_letter_changed", "blank", "cut_digit_run"] as const) cases[k] = (g) => g.kind === k;
    expect(unreached(values, cases)).toEqual([]);
  });

  describe("arbNumberContext", () => {
    // "-" is left as it is: outside a character class it needs no escape, and in a u-mode RegExp "\-"
    // there is an invalid identity escape that makes the RegExp constructor throw.
    const esc = (d: string) => d;
    const N = "\\d+(?:,\\d{3})*(?:\\.\\d+)?";
    const W = "\\p{White_Space}+";
    const spanText = (g: GeneratedNumberContext) => g.text.slice(g.span.start, g.span.end);

    function shapeOk(g: GeneratedNumberContext): boolean {
      const s = spanText(g);
      const d = esc(g.dash);
      switch (g.kind) {
        case "range": {
          if (g.dash === MINUS_SIGN) return false;
          const pre = g.spacing === "none" ? "" : W;
          const post = g.spacing === "both" ? W : "";
          return new RegExp(`^\\$?${N}${pre}${d}${post}\\$?${N}$`, "u").test(s);
        }
        case "joined":
          return g.dash === "-" && /^\d+(?:-\d+)+$/.test(s);
        case "minus_at_start":
          return new RegExp(`^${d}\\d`, "u").test(s);
        case "minus_outside":
          return g.span.start >= 1 && g.text[g.span.start - 1] === g.dash && /^\d/.test(s);
        case "minus_after_other":
          return new RegExp(`[^\\d\\p{White_Space}\\uFEFF]\\p{White_Space}*${d}\\d`, "u").test(s);
        case "minus_after_feff":
          return new RegExp(`\\uFEFF${d}\\d`, "u").test(s);
        case "minus_after_white_space":
          return new RegExp(`^\\p{White_Space}+${d}\\d`, "u").test(s);
        case "minus_sign_between": {
          // U+2212 is directly before the second run, with White_Space before the sign or none (D67).
          if (g.dash !== MINUS_SIGN) return false;
          const m = /\d(\p{White_Space}*)\u2212\d/u.exec(s);
          if (m === null) return false;
          return g.spacing === "none" ? m[1] === "" : g.spacing === "before" && m[1] !== "";
        }
        case "minus_sign_then_white_space":
          // "a[U+2212]<White_Space run>b" (D67).
          return g.dash === MINUS_SIGN && g.spacing === null && new RegExp(`^${N}\\u2212${W}${N}$`, "u").test(s);
      }
    }

    it("Generators: arbNumberContext gives Spans inside the text, with the shape its kind names", () => {
      fc.assert(
        fc.property(arbNumberContext as fc.Arbitrary<GeneratedNumberContext>, (g) => {
          expect(0 <= g.span.start && g.span.start <= g.span.end && g.span.end <= g.text.length).toBe(true);
          expect(["-", EN_DASH, MINUS_SIGN]).toContain(g.dash);
          expect(shapeOk(g), JSON.stringify(g)).toBe(true);
        }),
      );
    });

    it("Generators: arbNumberContext reaches every range form with each dash, joined runs, and each minus case with each dash", () => {
      const values = sample<GeneratedNumberContext>(arbNumberContext, 3_000);
      const cases: Record<string, (g: GeneratedNumberContext) => boolean> = {};
      for (const dash of ["-", EN_DASH] as const) {
        for (const spacing of ["none", "both", "before"] as const) {
          cases[`range ${spacing} with U+${dash.charCodeAt(0).toString(16).padStart(4, "0")}`] = (g) => g.kind === "range" && g.dash === dash && g.spacing === spacing;
        }
      }
      cases["range with White_Space other than U+0020"] = (g) => g.kind === "range" && [...spanText(g)].some((c) => isWs(c) && c !== " ");
      cases["range with U+00A0"] = (g) => g.kind === "range" && spanText(g).includes("\u00A0");
      cases["2 joined runs"] = (g) => g.kind === "joined" && spanText(g).split("-").length === 2;
      cases["3 or more joined runs"] = (g) => g.kind === "joined" && spanText(g).split("-").length >= 3;
      const minusKinds = ["minus_at_start", "minus_outside", "minus_after_other", "minus_after_feff", "minus_after_white_space"] as const;
      for (const k of minusKinds) {
        for (const dash of ["-", EN_DASH, MINUS_SIGN] as const) {
          cases[`${k} with U+${dash.charCodeAt(0).toString(16).padStart(4, "0")}`] = (g) => g.kind === k && g.dash === dash;
        }
      }
      cases["minus_at_start at offset 0"] = (g) => g.kind === "minus_at_start" && g.span.start === 0;
      /** The character the look-back of R10.9 stops at, before White_Space and the dash. */
      const before = (g: GeneratedNumberContext) => /(\S)\p{White_Space}*[-\u2013\u2212]\d/u.exec(spanText(g))?.[1] ?? "";
      cases["minus_after_other after a letter"] = (g) => g.kind === "minus_after_other" && /^\p{L}$/u.test(before(g));
      cases["minus_after_other after punctuation"] = (g) =>
        g.kind === "minus_after_other" && /^\p{P}$/u.test(before(g)) && !["-", EN_DASH, MINUS_SIGN].includes(before(g));
      cases["minus_after_white_space with 2 spaces"] = (g) => g.kind === "minus_after_white_space" && spanText(g).startsWith("  ");
      cases["minus_after_white_space with U+00A0"] = (g) => g.kind === "minus_after_white_space" && spanText(g).startsWith("\u00A0");
      cases["minus_sign_between with no White_Space"] = (g) => g.kind === "minus_sign_between" && g.spacing === "none";
      cases["minus_sign_between with White_Space before the sign"] = (g) => g.kind === "minus_sign_between" && g.spacing === "before";
      cases["minus_sign_then_white_space with U+0020"] = (g) => g.kind === "minus_sign_then_white_space" && spanText(g).includes(`${MINUS_SIGN} `);
      cases["minus_sign_then_white_space with White_Space other than U+0020"] = (g) =>
        g.kind === "minus_sign_then_white_space" && [...spanText(g)].some((c) => isWs(c) && c !== " ");
      expect(unreached(values, cases)).toEqual([]);
    });

    it("Generators: the generator source and this file hold no literal U+2013, U+2014 or U+2212 character", () => {
      for (const rel of ["skeleton/test/arbitraries-intake.ts", "skeleton/test/unit/arbitraries-intake.test.ts"]) {
        const src = read(rel);
        for (const c of [EN_DASH, EM_DASH, MINUS_SIGN]) {
          expect(src.includes(c), `${rel} holds U+${c.charCodeAt(0).toString(16)}`).toBe(false);
        }
      }
    });
  });

  it("Generators: arbMarker never occurs in a fixed Error_Message text or a filled limit", () => {
    const req = read(".kiro/specs/02-intake-and-extraction/requirements.md");
    const section = req.slice(req.indexOf("### Requirement 12"), req.indexOf("### Requirement 13"));
    const messages = [...section.matchAll(/^\s*\| `[a-z_]+` \| (.+?) \| .+? \|\s*$/gm)].map((m) => m[1]!);
    expect(messages.length).toBe(24);
    const limits = ["200,000", "4", "5", "50", "10"];
    fc.assert(
      fc.property(arbMarker as fc.Arbitrary<string>, (m) => {
        expect(m.length).toBeGreaterThan(0);
        for (const t of [...messages, ...limits]) expect(t.includes(m), `${m} in ${t}`).toBe(false);
      }),
    );
  });

  it("Generators: arbMappingCase joins its pieces into the text, reaches every piece kind, and mostly quotes the text itself", () => {
    const values = sample<GeneratedMappingCase>(arbMappingCase);
    for (const g of values) {
      expect(g.text).toBe(g.pieces.map((p) => p.text).join(""));
      expect(g.text.length).toBeGreaterThan(0);
    }
    const kinds: readonly MappingPieceKind[] = [
      "word", "money", "line_end_hyphen", "hyphen_before_digit", "soft_hyphen", "quote_mark", "dash", "white_space", "expansion", "combining", "any",
    ];
    const cases: Record<string, (g: GeneratedMappingCase) => boolean> = {};
    for (const k of kinds) cases[k] = (g) => g.pieces.some((p) => p.kind === k);
    cases["U+FB01"] = (g) => g.text.includes("\uFB01");
    cases["U+00AD"] = (g) => g.text.includes("\u00AD");
    cases["U+2013"] = (g) => g.text.includes(EN_DASH);
    cases["U+2014"] = (g) => g.text.includes(EM_DASH);
    cases["U+2212"] = (g) => g.text.includes(MINUS_SIGN);
    cases["White_Space other than U+0020"] = (g) => /[^\S ]/u.test(g.text);
    cases["a combining mark"] = (g) => /\p{M}/u.test(g.text);
    cases["a quote of f with a ligature in the text"] = (g) => g.quote === "f" && /[\uFB01-\uFB03]/.test(g.text);
    expect(unreached(values, cases)).toEqual([]);
    const fromText = values.filter((g) => g.quote.length > 0 && g.text.includes(g.quote)).length;
    expect(fromText / values.length).toBeGreaterThan(0.5);
  });
});
