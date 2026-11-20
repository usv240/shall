// P1 (classification part), tasks.md sub-task 7.1.
//
// This file holds only the classification part of Property 1, run on classify in the skeleton.
// Its input is the RawIntakeRequest that a successful body read returns under a valid
// configuration (R1.11, R1.12). This part stays in the skeleton, because the skeleton never
// imports @shall/server.
//
// The full P1 lives in server/test/property/intake-total.property.test.ts, as "Property test files"
// in the design says. Task 21 adds the readable RecordingBody variant there, and task 34 adds the
// throwing and rejecting variants through intakeServer, which give unreadable_request. The invalid
// configuration case is P19, in task 34.
//
// The oracle below is written here from R1.7 and R1.8, and does not import isPdf or classify.
//
// Mapping:
// | Test | Covers |
// |---|---|
// | "P1 (classification part): classify agrees with the R1.7 and R1.8 oracle" | P1, R1.7, R1.8 |
import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { classify } from "../../src/intake/classify.ts";
import type { RawIntakeRequest } from "../../src/intake/ports.ts";
import { arbRawIntakeRequest } from "../arbitraries.ts";

type Expected =
  | { readonly ok: false; readonly code: "no_input" | "more_than_one_input" }
  | { readonly ok: true; readonly kind: "pasted_text" | "web_address" | "pdf" | "photos" };

/** R6.1, written here: the first 5 bytes are "%PDF-". */
function startsWithPdfHeader(b: Uint8Array): boolean {
  const header = [0x25, 0x50, 0x44, 0x46, 0x2d];
  return b.length >= header.length && header.every((v, i) => b[i] === v);
}

/** R1.7 and R1.8: a present field counts as given, even when empty; an empty file list is no file. */
function oracle(raw: RawIntakeRequest): Expected {
  const files = raw.files ?? [];
  const pdfCount = files.filter(startsWithPdfHeader).length;
  const photoCount = files.length - pdfCount;
  const kinds: Array<"pasted_text" | "web_address" | "pdf" | "photos"> = [];
  if (raw.text !== undefined) kinds.push("pasted_text");
  if (raw.webAddress !== undefined) kinds.push("web_address");
  if (pdfCount > 0) kinds.push("pdf");
  if (photoCount > 0) kinds.push("photos");
  if (kinds.length === 0) return { ok: false, code: "no_input" };
  if (kinds.length > 1 || pdfCount > 1) return { ok: false, code: "more_than_one_input" };
  return { ok: true, kind: kinds[0]! };
}

describe("P1 (classification part)", () => {
  it("P1 (classification part): classify agrees with the R1.7 and R1.8 oracle", () => {
    fc.assert(
      fc.property(arbRawIntakeRequest, (raw) => {
        const expected = oracle(raw);
        const got = classify(raw);
        if (!expected.ok) {
          expect(got).toEqual({ ok: false, code: expected.code });
          return;
        }
        expect(got.ok).toBe(true);
        if (!got.ok) return;
        expect(got.request.kind).toBe(expected.kind);
        switch (got.request.kind) {
          case "pasted_text":
            expect(got.request.text).toBe(raw.text);
            break;
          case "web_address":
            expect(got.request.webAddress).toBe(raw.webAddress);
            break;
          case "pdf":
            expect(got.request.bytes).toBe(raw.files![0]);
            break;
          case "photos":
            expect(got.request.photos).toEqual(raw.files);
            break;
        }
      }),
    );
  });
});
