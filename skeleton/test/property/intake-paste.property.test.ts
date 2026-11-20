// P2, tasks.md sub-task 8.1.
//
// Runs intakeDocument on pasted text with every fake from skeleton/test/fakes/. The oracle is
// written here from R2.1 to R2.3, and does not import the code under test:
// 1. text.length > MAX_DOCUMENT_CHARS gives document_too_long, whatever the text holds (R2.2);
// 2. otherwise no match for /\S/u gives empty_document (R2.3);
// 3. otherwise the Document is { origin: "pasted_text", text }, with the text unchanged and no
//    words key (R2.1).
// On either error, no port fake records a call. The logger may record only "intake_refused" with
// the returned code, and the clock may be read for the event time (see refusalLogOk in
// skeleton/test/fakes/ports.ts). On success, no port fake records a call either, because pasted
// text needs no port.
//
// The run count is the fast-check default. arbPastedText gives strings of 200,001 units, but each is
// a slice of one shared string, so a run stays fast.
//
// Mapping:
// | Test | Covers |
// |---|---|
// | "P2: pasted text is kept exactly, and a long or blank text calls no fake" | P2, R2.1, R2.2, R2.3 |
import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { intakeDocument } from "../../src/intake/intake.ts";
import { intakeError } from "../../src/intake/intake-errors.ts";
import { MAX_DOCUMENT_CHARS } from "../../src/intake/limits.ts";
import type { IntakeResult } from "../../src/intake/ports.ts";
import { arbPastedText } from "../arbitraries.ts";
import { makeFakePorts, NO_PORT_CALLS, portCalls, refusalLogOk } from "../fakes/ports.ts";

/** R2.1 to R2.3, written here. */
function oracle(text: string): IntakeResult {
  if (text.length > MAX_DOCUMENT_CHARS) return { ok: false, error: intakeError("document_too_long") };
  if (!/\S/u.test(text)) return { ok: false, error: intakeError("empty_document") };
  return { ok: true, document: { origin: "pasted_text", text }, fetchRecord: null };
}

describe("P2", () => {
  it("P2: pasted text is kept exactly, and a long or blank text calls no fake", async () => {
    await fc.assert(
      fc.asyncProperty(arbPastedText, async (text) => {
        const { fakes, ports } = makeFakePorts();
        const expected = oracle(text);
        const got = await intakeDocument({ text }, ports);
        expect(portCalls(fakes)).toEqual(NO_PORT_CALLS);
        if (!expected.ok) {
          expect(got).toStrictEqual(expected);
          expect(refusalLogOk(fakes, expected.error.code)).toBe(true);
          return;
        }
        expect(got.ok).toBe(true);
        if (!got.ok) return;
        // Code unit for code unit, with no trim, no normalization and no line ending change.
        expect(got.document.text === text).toBe(true);
        expect(got.document).toStrictEqual(expected.document);
        expect(Object.hasOwn(got.document, "words")).toBe(false);
        expect(got.fetchRecord).toBeNull();
      }),
    );
  });
});
