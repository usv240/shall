// Tests for request classification in skeleton/src/intake/classify.ts (tasks.md sub-task 7.1).
//
// Mapping:
// | Test | Covers |
// |---|---|
// | "R1.7: a request with no field gives no_input" | R1.7 |
// | "R1.7: an empty file list gives no_input" | R1.7 |
// | "R1.7: a present but empty text field is not no_input and classifies as pasted_text" | R1.7 |
// | "R1.8: <pair> gives more_than_one_input" | R1.8, one test per pair |
// | "R1.9: classify takes only the raw request and no port" | R1.9 (classify) |
// | "R1.9: intakeDocument refuses <case> with <code> and no port call" | R1.9 (intakeDocument), one test per case |
//
// R1.9 has 2 halves, and this file covers both (tasks 7.1 and 8.1). The first checks that classify
// takes only the raw request, so it cannot call a port. The second checks that intakeDocument,
// for each request classify refuses, returns that code and no port fake records a call. R1.9 names
// the Resolver, Web_Fetcher, OCR_Service and Extractor, not the logger, and the design's log events
// include "intake_refused". So the logger may record only "intake_refused" with the returned code,
// and the clock may be read for the event time (see refusalLogOk in skeleton/test/fakes/ports.ts).
// The configuration check and the body read that come before classify on the server are built in
// task 34.
import { describe, expect, it } from "vitest";
import { classify } from "../../src/intake/classify.ts";
import { intakeError } from "../../src/intake/intake-errors.ts";
import type { IntakeErrorCode, RawIntakeRequest } from "../../src/intake/ports.ts";
import { makeFakePorts, NO_PORT_CALLS, portCalls, refusalLogOk } from "../fakes/ports.ts";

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

  // The second half: intakeDocument stops at the refusal, before any port. intake.ts is loaded
  // inside each test, so the classify tests above still run while intake.ts is missing.
  const refused: ReadonlyArray<readonly [string, RawIntakeRequest, IntakeErrorCode]> = [
    ["no field", {}, "no_input"],
    ["an empty file list", { files: [] }, "no_input"],
    ["text and an address", { text: "Price list", webAddress: ADDRESS }, "more_than_one_input"],
    ["text and a file", { text: "Price list", files: [PDF] }, "more_than_one_input"],
    ["an address and photos", { webAddress: ADDRESS, files: [JPEG, JPEG] }, "more_than_one_input"],
    ["2 PDFs", { files: [PDF, PDF_2] }, "more_than_one_input"],
    ["a PDF with a photo", { files: [PDF, JPEG] }, "more_than_one_input"],
  ];
  for (const [name, raw, code] of refused) {
    it(`R1.9: intakeDocument refuses ${name} with ${code} and no port call`, async () => {
      const { intakeDocument } = await import("../../src/intake/intake.ts");
      const { fakes, ports } = makeFakePorts();
      const got = await intakeDocument(raw, ports);
      expect(got).toStrictEqual({ ok: false, error: intakeError(code) });
      expect(portCalls(fakes)).toEqual(NO_PORT_CALLS);
      expect(refusalLogOk(fakes, code)).toBe(true);
    });
  }
});
