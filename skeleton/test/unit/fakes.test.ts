// Tests for the test doubles of spec 02-intake-and-extraction (design.md, "Testing Strategy", "Fakes").
//
// Requirement map:
// | Requirement | Fake | Tests |
// |---|---|---|
// | R14.3 | FakeExtractor | "R14.3: ..." |
// | R14.4 | FakeResolver, FakeTransport | "R14.4: ..." |
// | R14.8 | FakeOcrService | "R14.8: ..." |
// | supports R14.3, R14.8 (design "Fakes" table) | FakePdfReader, FakePageSplitter, FakeImageCodec, FakeClock | "R14.8: ..." and "R14.3: ..." below name the fake |
// | supports R1.11, R1.12, P19 | RecordingBody | "R14.3: RecordingBody ..." |
//
// The fakes live in skeleton/test/fakes/. This file fixes the shape each fake offers to the tests of
// later tasks. Every fake answers from a script and records its calls. No fake opens a connection.
//
// RecordingBody implements IntakeBody. The design gives IntakeBody its home in
// server/src/intake-server.ts, which does not exist yet, so skeleton/test/fakes/body.ts defines the
// minimal shape it implements ({ read(): Promise<RawIntakeRequest> }). Task 34 aligns the 2.
//
// A delayed fake mirrors its real port when the caller aborts: it never throws, and it returns the
// port's own failure result at once (FakeTransport: { ok: false }; FakeOcrService: failure "error";
// FakeExtractor: failure "timeout"). Without an abort it returns its scripted result after the delay.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EXTRACTION_TIMEOUT_MS, OCR_PAGE_TIMEOUT_MS } from "../../src/intake/limits.ts";
import type {
  CheckedAddress,
  ExtractorField,
  ExtractorInput,
  ModelId,
  PageImage,
  RawIntakeRequest,
  RawOcrWord,
} from "../../src/intake/ports.ts";
import type { FieldId } from "../../src/types.ts";
import { FakeClock } from "../fakes/clock.ts";
import { FakeImageCodec } from "../fakes/codec.ts";
import { FakeExtractor } from "../fakes/extractor.ts";
import { FakeOcrService } from "../fakes/ocr.ts";
import { FakePageSplitter, FakePdfReader } from "../fakes/pdf.ts";
import { FakeResolver } from "../fakes/resolver.ts";
import { FakeTransport } from "../fakes/transport.ts";
import { RecordingBody, type IntakeBody } from "../fakes/body.ts";

const TOOL = "record_fields";

function signal(): AbortSignal {
  return new AbortController().signal;
}

/** Tracks whether a promise has settled, for the delay tests under fake timers. */
function track<T>(p: Promise<T>): { readonly settled: () => boolean; readonly value: Promise<T> } {
  let done = false;
  const value = p.finally(() => {
    done = true;
  });
  return { settled: () => done, value };
}

function field(id: string, type: ExtractorField["type"] = "text"): ExtractorField {
  return { id: id as FieldId, type, description: `The ${id}.` };
}

const FIELDS: readonly ExtractorField[] = [field("a"), field("b", "money"), field("c", "boolean")];

function input(text = "Casket $1,200.00"): ExtractorInput {
  return { text, fields: FIELDS };
}

/** The claims of the one record_fields call, or a test failure. */
function claimsOf(output: { readonly toolCalls: readonly { readonly name: string; readonly input: unknown }[] }) {
  expect(output.toolCalls).toHaveLength(1);
  expect(output.toolCalls[0]!.name).toBe(TOOL);
  const claims = (output.toolCalls[0]!.input as { claims: unknown[] }).claims;
  expect(Array.isArray(claims)).toBe(true);
  return claims as Record<string, unknown>[];
}

/** An APP1 marker followed by the 6 bytes "Exif\0\0" somewhere in the file (the design's EXIF scan). */
function holdsExif(b: Uint8Array): boolean {
  const id = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00];
  for (let i = 0; i + 9 < b.length; i++) {
    if (b[i] === 0xff && b[i + 1] === 0xe1 && id.every((x, k) => b[i + 4 + k] === x)) return true;
  }
  return false;
}

async function bytesOf(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}

describe("fakes", () => {
  beforeEach(() => {
    vi.useRealTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  // ---- R14.3 FakeExtractor -------------------------------------------------

  describe("FakeExtractor", () => {
    it("R14.3: FakeExtractor gives, per declared Field, found with a value and Quote, absent, unsure, a duplicate claim or a missing claim", async () => {
      const fake = new FakeExtractor({
        fields: {
          a: { kind: "found", value: "Casket", quote: "Casket" },
          b: { kind: "duplicate", of: { kind: "found", value: { amount: 1200, currency: "USD" }, quote: "$1,200.00" } },
          c: { kind: "missing" },
        },
      });
      const r = await fake.extract(input(), signal());
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(claimsOf(r.output)).toEqual([
        { field: "a", status: "found", value: "Casket", quote: "Casket" },
        { field: "b", status: "found", value: { amount: 1200, currency: "USD" }, quote: "$1,200.00" },
        { field: "b", status: "found", value: { amount: 1200, currency: "USD" }, quote: "$1,200.00" },
      ]);

      const other = new FakeExtractor({ fields: { a: { kind: "absent" }, b: { kind: "unsure" }, c: { kind: "absent" } } });
      const r2 = await other.extract(input(), signal());
      expect(r2.ok && claimsOf(r2.output)).toEqual([
        { field: "a", status: "absent" },
        { field: "b", status: "unsure" },
        { field: "c", status: "absent" },
      ]);
    });

    it("R14.3: FakeExtractor marks any subset of Fields unsure, including none and all", async () => {
      const ids = FIELDS.map((f) => f.id as string);
      for (let mask = 0; mask < 1 << ids.length; mask++) {
        const unsure = new Set(ids.filter((_, i) => (mask >> i) & 1));
        const plans = Object.fromEntries(
          ids.map((id) => [id, unsure.has(id) ? { kind: "unsure" as const } : { kind: "absent" as const }]),
        );
        const r = await new FakeExtractor({ fields: plans }).extract(input(), signal());
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        const claims = claimsOf(r.output);
        expect(claims).toHaveLength(ids.length);
        for (const c of claims) {
          expect(c.status).toBe(unsure.has(c.field as string) ? "unsure" : "absent");
        }
      }
    });

    it("R14.3: FakeExtractor marks a declared Field with no plan unsure, unless a default plan is given", async () => {
      const r = await new FakeExtractor({ fields: { a: { kind: "absent" } } }).extract(input(), signal());
      expect(r.ok && claimsOf(r.output).map((c) => c.status)).toEqual(["absent", "unsure", "unsure"]);
      const d = await new FakeExtractor({ defaultField: { kind: "absent" } }).extract(input(), signal());
      expect(d.ok && claimsOf(d.output).map((c) => c.status)).toEqual(["absent", "absent", "absent"]);
    });

    it("R14.3: FakeExtractor adds raw claims for an undeclared Field, with no field name or with a non-string field name", async () => {
      const extra = [
        { field: "not_declared", status: "absent" },
        { status: "found", value: "x", quote: "x" },
        { field: 5, status: "unsure" },
      ];
      const r = await new FakeExtractor({ defaultField: { kind: "absent" }, extraClaims: extra }).extract(input(), signal());
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      const claims = claimsOf(r.output);
      expect(claims).toHaveLength(FIELDS.length + extra.length);
      expect(claims.slice(FIELDS.length)).toEqual(extra);
    });

    it("R14.3: FakeExtractor gives an output that does not parse, no tool call, or more than one tool call", async () => {
      const bad = await new FakeExtractor({ output: "unparseable" }).extract(input(), signal());
      expect(bad.ok).toBe(true);
      if (bad.ok) {
        expect(bad.output.toolCalls).toHaveLength(1);
        expect(bad.output.toolCalls[0]!.name).toBe(TOOL);
        const i = bad.output.toolCalls[0]!.input as { claims?: unknown } | null;
        const parses = typeof i === "object" && i !== null && !Array.isArray(i) && Array.isArray(i.claims);
        expect(parses).toBe(false);
      }
      const none = await new FakeExtractor({ output: "no_tool_call" }).extract(input(), signal());
      expect(none.ok && none.output.toolCalls).toEqual([]);
      const many = await new FakeExtractor({ output: "many_tool_calls" }).extract(input(), signal());
      expect(many.ok && many.output.toolCalls.length).toBeGreaterThan(1);
    });

    it.each(["error", "throttled", "not_configured"] as const)(
      "R14.3: FakeExtractor reports the failure %s",
      async (failure) => {
        const fake = new FakeExtractor({ fail: { failure, awsCode: "ThrottlingException" } });
        const r = await fake.extract(input(), signal());
        expect(r).toEqual({ ok: false, failure, awsCode: "ThrottlingException" });
        expect(fake.calls).toHaveLength(1);
      },
    );

    it("R14.3: FakeExtractor has a model ID, which a test may set to null", () => {
      expect(typeof new FakeExtractor({}).modelId).toBe("string");
      expect(new FakeExtractor({ modelId: "us.test-model" as ModelId }).modelId).toBe("us.test-model");
      expect(new FakeExtractor({ modelId: null }).modelId).toBeNull();
    });

    it("R14.3: FakeExtractor waits longer than EXTRACTION_TIMEOUT_MS under fake timers, and gives timeout when the caller aborts", async () => {
      vi.useFakeTimers();
      const fake = new FakeExtractor({ defaultField: { kind: "absent" }, delayMs: EXTRACTION_TIMEOUT_MS + 1 });

      const ctl = new AbortController();
      const t = track(fake.extract(input(), ctl.signal));
      await vi.advanceTimersByTimeAsync(EXTRACTION_TIMEOUT_MS);
      expect(t.settled()).toBe(false);
      ctl.abort();
      await vi.advanceTimersByTimeAsync(0);
      expect(await t.value).toEqual({ ok: false, failure: "timeout" });

      const late = track(fake.extract(input(), signal()));
      await vi.advanceTimersByTimeAsync(EXTRACTION_TIMEOUT_MS);
      expect(late.settled()).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      const r = await late.value;
      expect(r.ok && claimsOf(r.output)).toHaveLength(FIELDS.length);
    });

    it("R14.3: FakeExtractor records each call's text and Field declarations", async () => {
      const fake = new FakeExtractor({});
      await fake.extract(input("first"), signal());
      await fake.extract({ text: "second", fields: [field("z")] }, signal());
      expect(fake.calls).toEqual([
        { text: "first", fields: FIELDS },
        { text: "second", fields: [field("z")] },
      ]);
    });
  });

  // ---- R14.4 FakeResolver and FakeTransport --------------------------------

  describe("FakeResolver", () => {
    it("R14.4: FakeResolver returns any IPv4 or IPv6 list for any host, or a failure, and records each host", async () => {
      const fake = new FakeResolver({
        "a.example": ["192.0.2.10", "2001:db8::1"],
        "b.example": ["2001:db8::2"],
        "c.example": [],
        "d.example": "fail",
      });
      const s = signal();
      expect(await fake.resolve("a.example", s)).toEqual({ ok: true, addresses: ["192.0.2.10", "2001:db8::1"] });
      expect(await fake.resolve("b.example", s)).toEqual({ ok: true, addresses: ["2001:db8::2"] });
      expect(await fake.resolve("c.example", s)).toEqual({ ok: true, addresses: [] });
      expect(await fake.resolve("d.example", s)).toEqual({ ok: false });
      expect(await fake.resolve("unknown.example", s)).toEqual({ ok: false });
      expect(fake.calls).toEqual(["a.example", "b.example", "c.example", "d.example", "unknown.example"]);
    });
  });

  describe("FakeTransport", () => {
    const enc = new TextEncoder();
    const addr = (s: string) => s as CheckedAddress;

    async function collect(body: AsyncIterable<Uint8Array>): Promise<Uint8Array[]> {
      const out: Uint8Array[] = [];
      for await (const c of body) out.push(c);
      return out;
    }

    it("R14.4: FakeTransport returns the chosen status, Location, content type and body chunks per URL and address", async () => {
      const chunks = [enc.encode("<p>a"), enc.encode("b</p>")];
      const fake = new FakeTransport([
        { url: "https://a.example/", address: "192.0.2.10", response: { status: 200, contentType: "text/html", chunks } },
        { url: "https://a.example/", address: "2001:db8::1", response: { status: 301, location: "/next" } },
        { url: "https://b.example/x", address: "192.0.2.11", response: "fail" },
      ]);
      const ok = await fake.get(new URL("https://a.example/"), addr("192.0.2.10"), signal());
      expect(ok.ok).toBe(true);
      if (ok.ok) {
        expect(ok.response.status).toBe(200);
        expect(ok.response.location).toBeNull();
        expect(ok.response.contentType).toBe("text/html");
        expect(await collect(ok.response.body)).toEqual(chunks);
      }
      const redirect = await fake.get(new URL("https://a.example/"), addr("2001:db8::1"), signal());
      expect(redirect.ok).toBe(true);
      if (redirect.ok) {
        expect(redirect.response.status).toBe(301);
        expect(redirect.response.location).toBe("/next");
        expect(redirect.response.contentType).toBeNull();
        expect(await collect(redirect.response.body)).toEqual([]);
        redirect.response.cancel();
      }
      expect(await fake.get(new URL("https://b.example/x"), addr("192.0.2.11"), signal())).toEqual({ ok: false });
      expect(await fake.get(new URL("https://none.example/"), addr("192.0.2.12"), signal())).toEqual({ ok: false });
    });

    it("R14.4: FakeTransport records address, URL, method, headers and body of every request, and each cancel", async () => {
      const fake = new FakeTransport([
        { url: "https://a.example/", address: "192.0.2.10", response: { status: 302, location: "https://b.example/" } },
      ]);
      const r = await fake.get(new URL("https://a.example/"), addr("192.0.2.10"), signal());
      if (r.ok) r.response.cancel();
      await fake.get(new URL("http://c.example/p?q=1"), addr("192.0.2.13"), signal());
      // The port carries no headers and no body, so the fake records a GET, an empty header map and
      // no body. A test of the fetch loop then checks that this is all any request holds.
      expect(fake.calls).toEqual([
        { address: "192.0.2.10", url: "https://a.example/", method: "GET", headers: {}, body: null },
        { address: "192.0.2.13", url: "http://c.example/p?q=1", method: "GET", headers: {}, body: null },
      ]);
      expect(fake.cancelled).toEqual(["https://a.example/"]);
    });

    it("R14.4: FakeTransport waits the chosen delay under fake timers, and gives a failure when the caller aborts", async () => {
      vi.useFakeTimers();
      const fake = new FakeTransport([
        { url: "https://a.example/", address: "192.0.2.10", response: { status: 200, contentType: "text/html", chunks: [], delayMs: 20_000 } },
      ]);
      const ctl = new AbortController();
      const t = track(fake.get(new URL("https://a.example/"), addr("192.0.2.10"), ctl.signal));
      await vi.advanceTimersByTimeAsync(19_999);
      expect(t.settled()).toBe(false);
      ctl.abort();
      await vi.advanceTimersByTimeAsync(0);
      expect(await t.value).toEqual({ ok: false });

      const late = track(fake.get(new URL("https://a.example/"), addr("192.0.2.10"), signal()));
      await vi.advanceTimersByTimeAsync(19_999);
      expect(late.settled()).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      const r = await late.value;
      expect(r.ok && r.response.status).toBe(200);
    });
  });

  // ---- R14.8 FakeOcrService ------------------------------------------------

  describe("FakeOcrService", () => {
    const word = (over: Partial<RawOcrWord> = {}): RawOcrWord => ({
      text: "Casket",
      confidence: 99,
      box: { left: 0.1, top: 0.1, width: 0.2, height: 0.05 },
      line: 0,
      order: 0,
      ...over,
    });
    const page = (n: number): PageImage => ({ format: "jpeg", bytes: new Uint8Array([0xff, 0xd8, 0xff, n]) });

    it("R14.8: FakeOcrService returns, per Page_Image, chosen words, no words, throttled, error or not_configured", async () => {
      const odd = [
        word({ confidence: 12 }),
        word({ confidence: -1, order: 1 }),
        word({ confidence: 101, order: 2 }),
        word({ confidence: Number.NaN, order: 3 }),
        word({ box: { left: -0.02, top: 0, width: 1.5, height: Number.POSITIVE_INFINITY }, order: 3 }),
        word({ text: "   ", line: 4, order: 9 }),
      ];
      const fake = new FakeOcrService([
        { result: "words", words: odd },
        { result: "words", words: [] },
        { result: "throttled", awsCode: "ThrottlingException" },
        { result: "error", awsCode: "BadDocumentException" },
        { result: "not_configured" },
      ]);
      const s = signal();
      expect(await fake.read(page(1), s)).toEqual({ ok: true, words: odd });
      expect(await fake.read(page(2), s)).toEqual({ ok: true, words: [] });
      expect(await fake.read(page(3), s)).toEqual({ ok: false, failure: "throttled", awsCode: "ThrottlingException" });
      expect(await fake.read(page(4), s)).toEqual({ ok: false, failure: "error", awsCode: "BadDocumentException" });
      expect(await fake.read(page(5), s)).toEqual({ ok: false, failure: "not_configured" });
      // A call past the end of the script is an error, so a test that sends too many pages sees it.
      expect(await fake.read(page(6), s)).toEqual({ ok: false, failure: "error" });
    });

    it("R14.8: FakeOcrService records each Page_Image in call order", async () => {
      const fake = new FakeOcrService([{ result: "words", words: [] }, { result: "throttled" }]);
      const pages = [page(1), { format: "pdf", bytes: new Uint8Array([0x25, 0x50]) } as PageImage];
      for (const p of pages) await fake.read(p, signal());
      expect(fake.calls).toEqual(pages);
    });

    it("R14.8: FakeOcrService waits longer than OCR_PAGE_TIMEOUT_MS under fake timers, and gives error when the caller aborts", async () => {
      vi.useFakeTimers();
      const fake = new FakeOcrService([
        { result: "words", words: [word()], delayMs: OCR_PAGE_TIMEOUT_MS + 1 },
        { result: "words", words: [word()], delayMs: OCR_PAGE_TIMEOUT_MS + 1 },
      ]);
      const ctl = new AbortController();
      const t = track(fake.read(page(1), ctl.signal));
      await vi.advanceTimersByTimeAsync(OCR_PAGE_TIMEOUT_MS);
      expect(t.settled()).toBe(false);
      ctl.abort();
      await vi.advanceTimersByTimeAsync(0);
      expect(await t.value).toEqual({ ok: false, failure: "error" });

      const late = track(fake.read(page(2), signal()));
      await vi.advanceTimersByTimeAsync(OCR_PAGE_TIMEOUT_MS);
      expect(late.settled()).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(await late.value).toEqual({ ok: true, words: [word()] });
    });
  });

  // ---- PDF, codec and clock fakes (design "Fakes" table) -------------------

  describe("FakePdfReader and FakePageSplitter", () => {
    it("R14.8: FakePdfReader returns a scripted page count and page texts, protected or unreadable, and records each call", async () => {
      const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
      const reader = new FakePdfReader({ ok: true, pageCount: 2, pageTexts: ["page one text", "page two text"] });
      expect(await reader.read(bytes, 50)).toEqual({ ok: true, pageCount: 2, pageTexts: ["page one text", "page two text"] });
      // Above maxPages the reader reads no page, as the PdfReader port says (R6.9).
      expect(await reader.read(bytes, 1)).toEqual({ ok: true, pageCount: 2, pageTexts: null });
      expect(reader.calls).toEqual([
        { bytes, maxPages: 50 },
        { bytes, maxPages: 1 },
      ]);
      expect(await new FakePdfReader({ ok: false, failure: "protected" }).read(bytes, 50)).toEqual({ ok: false, failure: "protected" });
      expect(await new FakePdfReader({ ok: false, failure: "unreadable" }).read(bytes, 50)).toEqual({ ok: false, failure: "unreadable" });
    });

    it("R14.8: FakePageSplitter returns split pages of chosen sizes, a split failure, a throw or a wrong page count, and records each call", async () => {
      const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
      const pages = [new Uint8Array(10), new Uint8Array(20)];
      const splitter = new FakePageSplitter({ kind: "pages", pages });
      expect(await splitter.split(bytes)).toEqual({ ok: true, pages });
      expect(splitter.calls).toEqual([bytes]);
      // A wrong page count is a page list of another length than the reader's page count.
      const wrong = new FakePageSplitter({ kind: "pages", pages: [new Uint8Array(5)] });
      expect(await wrong.split(bytes)).toEqual({ ok: true, pages: [new Uint8Array(5)] });
      const failing = new FakePageSplitter({ kind: "fail" });
      expect(await failing.split(bytes)).toEqual({ ok: false });
      const throwing = new FakePageSplitter({ kind: "throw" });
      await expect(async () => throwing.split(bytes)).rejects.toThrow();
      expect(throwing.calls).toEqual([bytes]);
    });
  });

  describe("FakeImageCodec", () => {
    it("R14.8: FakeImageCodec gives a scripted decode result, or null, and records each decode call", async () => {
      const file = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])]);
      const codec = new FakeImageCodec({ decode: { width: 5000, height: 1000 }, attempts: [] });
      const img = await codec.decode(file);
      expect(img && { width: img.width, height: img.height }).toEqual({ width: 5000, height: 1000 });
      img?.close();
      expect(codec.decodeCalls).toEqual([file]);
      expect(codec.closeCalls).toBe(1);
      expect(await new FakeImageCodec({ decode: null, attempts: [] }).decode(file)).toBeNull();
    });

    it("R14.8: FakeImageCodec gives, per attempt, a Blob of a chosen size and first bytes, with or without an APP1 Exif segment, or null", async () => {
      const codec = new FakeImageCodec({
        decode: { width: 1000, height: 1000 },
        attempts: [
          { size: 5_000_000, head: "jpeg" },
          { size: 2_000, head: "jpeg", exif: true },
          null,
          { size: 3_000, head: "png" },
          { size: 64, head: new Uint8Array([0x00, 0x66, 0x74, 0x79, 0x70]) },
        ],
      });
      const img = (await codec.decode(new Blob([])))!;
      const big = await codec.encodeJpeg(img, 1000, 1000, 0.85);
      const exif = await codec.encodeJpeg(img, 750, 750, 0.7);
      const none = await codec.encodeJpeg(img, 500, 500, 0.7);
      const png = await codec.encodeJpeg(img, 500, 500, 0.55);
      const other = await codec.encodeJpeg(img, 400, 400, 0.55);
      const past = await codec.encodeJpeg(img, 300, 300, 0.55);

      expect(big!.size).toBe(5_000_000);
      const bigBytes = await bytesOf(big!);
      expect([...bigBytes.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
      expect(holdsExif(bigBytes)).toBe(false);

      expect(exif!.size).toBe(2_000);
      const exifBytes = await bytesOf(exif!);
      expect([...exifBytes.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
      expect(holdsExif(exifBytes)).toBe(true);

      expect(none).toBeNull();
      expect(png!.size).toBe(3_000);
      expect([...(await bytesOf(png!)).subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      expect([...(await bytesOf(other!)).subarray(0, 5)]).toEqual([0x00, 0x66, 0x74, 0x79, 0x70]);
      // An attempt past the end of the script gives null.
      expect(past).toBeNull();

      expect(codec.encodeCalls).toEqual([
        { width: 1000, height: 1000, quality: 0.85 },
        { width: 750, height: 750, quality: 0.7 },
        { width: 500, height: 500, quality: 0.7 },
        { width: 500, height: 500, quality: 0.55 },
        { width: 400, height: 400, quality: 0.55 },
        { width: 300, height: 300, quality: 0.55 },
      ]);
    });
  });

  describe("FakeClock", () => {
    it("R14.8: FakeClock gives a fixed now(), which a test may set, and records each call", () => {
      const clock = new FakeClock(1_763_510_400_000);
      expect(clock.now()).toBe(1_763_510_400_000);
      expect(clock.now()).toBe(1_763_510_400_000);
      clock.set(1_763_510_401_000);
      expect(clock.now()).toBe(1_763_510_401_000);
      expect(clock.calls).toBe(3);
    });
  });

  // ---- RecordingBody (supports R1.11, R1.12, P19) --------------------------

  describe("RecordingBody", () => {
    const raw: RawIntakeRequest = { text: "Casket $1,200.00" };

    it("R14.3: RecordingBody, the readable variant, returns the held request and records each read call", async () => {
      const body: IntakeBody = RecordingBody.readable(raw);
      const rb = body as RecordingBody;
      expect(rb.readCalls).toBe(0);
      expect(rb.request).toBe(raw);
      expect(await body.read()).toBe(raw);
      expect(await body.read()).toBe(raw);
      expect(rb.readCalls).toBe(2);
    });

    it("R14.3: RecordingBody, the throwing variant, throws from read before it returns and records the call", () => {
      const body = RecordingBody.throwing(raw);
      expect(body.request).toBe(raw);
      let returned = false;
      expect(() => {
        body.read();
        returned = true;
      }).toThrow();
      expect(returned).toBe(false);
      expect(body.readCalls).toBe(1);
    });

    it("R14.3: RecordingBody, the rejecting variant, returns a promise that rejects and records the call", async () => {
      const body = RecordingBody.rejecting(raw);
      expect(body.request).toBe(raw);
      expect(body.readCalls).toBe(0);
      const p = body.read();
      expect(p).toBeInstanceOf(Promise);
      await expect(p).rejects.toThrow();
      expect(body.readCalls).toBe(1);
    });

    it("R14.3: RecordingBody error messages hold no part of the held request", async () => {
      const marker: RawIntakeRequest = { text: "MARKER-7f3a", webAddress: "https://marker.example/MARKER-7f3a" };
      const messages: string[] = [];
      try {
        RecordingBody.throwing(marker).read();
      } catch (e) {
        messages.push(String((e as Error).message), String((e as Error).stack));
      }
      try {
        await RecordingBody.rejecting(marker).read();
      } catch (e) {
        messages.push(String((e as Error).message), String((e as Error).stack));
      }
      expect(messages).toHaveLength(4);
      for (const m of messages) expect(m).not.toContain("MARKER-7f3a");
    });
  });
});
