// Tests for request classification in skeleton/src/intake/classify.ts (tasks.md sub-task 7.1).
//
// Mapping:
// | Test | Covers |
// |---|---|
// | "R1.7: a request with no field gives no_input" | R1.7 |
// | "R1.7: an empty file list gives no_input" | R1.7 |
// | "R1.7: a present but empty text field is not no_input and classifies as pasted_text" | R1.7 |
// | "R1.8: <pair> gives more_than_one_input" | R1.8, one test per pair |
// | "R1.9: classify takes only the raw request and no port" | R1.9 (classify half) |
//
// R1.9 has 2 halves. This file checks that classify takes only the raw request, so it cannot call
// a port. The other half, that intakeDocument makes no fake call when classify refuses a request,
// comes in task 8, which builds intakeDocument. The configuration check and the body read that
// come before classify on the server are built in task 34.
import { describe, expect, it } from "vitest";
import { classify } from "../../src/intake/classify.ts";
import type { RawIntakeRequest } from "../../src/intake/ports.ts";

const ascii = (s: string): Uint8Array => Uint8Array.from(Array.from(s, (c) => c.charCodeAt(0)));

const PDF = ascii("%PDF-1.7\n");
const PDF_2 = ascii("%PDF-1.4\n");
const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const ADDRESS = "https://example.com/price-list";

describe("R1.7: no input", () => {
  it("R1.7: a request with no field gives no_input", () => {
    expect(classify({})).toEqual({ ok: false, code: "no_input" });
  });

  it("R1.7: an empty file list gives no_input", () => {
    expect(classify({ files: [] })).toEqual({ ok: false, code: "no_input" });
  });

  it("R1.7: a present but empty text field is not no_input and classifies as pasted_text", () => {
    expect(classify({ text: "" })).toEqual({ ok: true, request: { kind: "pasted_text", text: "" } });
  });
});

describe("R1.8: more than one input", () => {
  const cases: ReadonlyArray<readonly [string, RawIntakeRequest]> = [
    ["text and an address", { text: "Price list", webAddress: ADDRESS }],
    ["text and a file", { text: "Price list", files: [PDF] }],
    ["an address and photos", { webAddress: ADDRESS, files: [JPEG, JPEG] }],
    ["2 PDFs", { files: [PDF, PDF_2] }],
    ["a PDF with a photo", { files: [PDF, JPEG] }],
  ];
  for (const [name, raw] of cases) {
    it(`R1.8: ${name} gives more_than_one_input`, () => {
      expect(classify(raw)).toEqual({ ok: false, code: "more_than_one_input" });
    });
  }
});

describe("R1.9: classification comes first and calls no port", () => {
  it("R1.9: classify takes only the raw request and no port", () => {
    expect(classify.length).toBe(1);
    // A refused request gives its code from the raw request alone.
    expect(classify({})).toEqual({ ok: false, code: "no_input" });
    expect(classify({ text: "a", webAddress: ADDRESS })).toEqual({ ok: false, code: "more_than_one_input" });
  });
});
