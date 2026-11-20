// P6, tasks.md sub-task 10.1: fetch limits hold (R4.2, R4.3, R4.5, R4.7).
//
// The accepted media types and the way a media type is read are this file's own copy, written
// from R4.3 and the design's "Web_Fetcher loop": the part of the content type before the first
// ";", trimmed and lower-cased, is one of text/html, application/xhtml+xml and application/pdf.
// The SHA-256 is computed here with node:crypto, never with the code's own hash.
//
// The API these tests fix for task 10.2: fetchWebAddress(webAddress, { resolver, transport, clock })
// from skeleton/src/intake/fetch-loop.ts, giving a FetchResult. The content type is checked before
// the body is read, so a refused content type gives unsupported_content_type whatever the body size.
//
// arbFetchResponse makes bodies of exactly MAX_FETCH_BYTES and one byte more. Those are views of one
// shared buffer, so they cost no new memory. Run counts are the fast-check default.
//
// Mapping:
// | Test | Covers |
// |---|---|
// | "P6: a body longer than MAX_FETCH_BYTES gives fetch_too_large, and the response is cancelled" | P6, R4.2 |
// | "P6: a content type outside R4.3, or none, gives unsupported_content_type" | P6, R4.3, R4.5 |
// | "P6: an accepted response gives its bytes and a Fetch_Record whose byte count and SHA-256 match them" | P6, R4.3, R4.7 |
import { createHash } from "node:crypto";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { MAX_FETCH_BYTES } from "../../src/intake/limits.ts";
import { arbFetchResponse } from "../arbitraries.ts";
import { FakeClock } from "../fakes/clock.ts";
import { FakeResolver } from "../fakes/resolver.ts";
import { FakeTransport, type ResponseScript } from "../fakes/transport.ts";

const loadFetch = () => import("../../src/intake/fetch-loop.ts");

const START = "https://example.com/gpl";
const ADDRESS = "93.184.216.34";
const NOW = Date.UTC(2026, 10, 20, 12, 0, 0);

const ACCEPTED = new Set(["text/html", "application/xhtml+xml", "application/pdf"]);

/** R4.3, written here. */
function accepted(contentType: string | undefined): boolean {
  if (contentType === undefined) return false;
  return ACCEPTED.has(contentType.split(";")[0]!.trim().toLowerCase());
}

const bodyLength = (s: ResponseScript): number => (s.chunks ?? []).reduce((n, c) => n + c.length, 0);

function sha256Hex(chunks: readonly Uint8Array[]): string {
  const h = createHash("sha256");
  for (const c of chunks) h.update(c);
  return h.digest("hex");
}

/** Compares bytes without a per-element matcher, because a body can be 5 MB. */
function sameBytes(got: Uint8Array, chunks: readonly Uint8Array[]): boolean {
  const want = Buffer.concat(chunks.map((c) => Buffer.from(c.buffer, c.byteOffset, c.length)));
  return Buffer.from(got.buffer, got.byteOffset, got.length).equals(want);
}

async function fetchOne(script: ResponseScript) {
  const { fetchWebAddress } = await loadFetch();
  const resolver = new FakeResolver({ "example.com": [ADDRESS] });
  const transport = new FakeTransport([{ url: START, address: ADDRESS, response: script }]);
  const clock = new FakeClock(NOW);
  const got = await fetchWebAddress(START, { resolver, transport, clock });
  return { got, transport };
}

describe("P6", () => {
  it("P6: a body longer than MAX_FETCH_BYTES gives fetch_too_large, and the response is cancelled", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbFetchResponse.filter((s) => accepted(s.contentType) && bodyLength(s) > MAX_FETCH_BYTES),
        async (script) => {
          const { got, transport } = await fetchOne(script);
          expect(got).toStrictEqual({ ok: false, code: "fetch_too_large" });
          expect(transport.cancelled).toContain(START);
        },
      ),
    );
  });

  it("P6: a content type outside R4.3, or none, gives unsupported_content_type", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbFetchResponse.filter((s) => !accepted(s.contentType)),
        async (script) => {
          const { got } = await fetchOne(script);
          expect(got).toStrictEqual({ ok: false, code: "unsupported_content_type" });
        },
      ),
    );
  });

  it("P6: an accepted response gives its bytes and a Fetch_Record whose byte count and SHA-256 match them", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbFetchResponse.filter((s) => accepted(s.contentType) && bodyLength(s) <= MAX_FETCH_BYTES),
        async (script) => {
          const chunks = script.chunks ?? [];
          const { got } = await fetchOne(script);
          expect(got.ok).toBe(true);
          if (!got.ok) return;
          expect(sameBytes(got.bytes, chunks)).toBe(true);
          expect(got.record).toStrictEqual({
            finalUrl: START,
            fetchedAt: new Date(NOW).toISOString(),
            contentType: script.contentType,
            byteCount: bodyLength(script),
            sha256: sha256Hex(chunks),
          });
        },
      ),
    );
  });
});
