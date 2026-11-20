// Example tests for the pasted text path of intakeDocument (tasks.md sub-task 8.1).
//
// Errors are compared with intakeError from intake-errors.ts, so no Error_Message is retyped here.
// On each error, no port fake records a call, and the logger may record only "intake_refused" with
// the returned code (see refusalLogOk in skeleton/test/fakes/ports.ts).
//
// Mapping:
// | Test | Covers |
// |---|---|
// | "R2.1: CRLF, leading and trailing spaces and U+FB01 are kept, with no OCR words" | R2.1 |
// | "R2.1: pasted text of only U+0085 is accepted as a Document" | R2.1 |
// | "R2.2: 200,001 units of text give document_too_long" | R2.2 |
// | "R2.2: 200,001 units of whitespace give document_too_long, not empty_document" | R2.2 |
// | "R2.3: an empty text gives empty_document" | R2.3 |
// | "R2.3: a whitespace-only text gives empty_document" | R2.3 |
// | "R2.3: pasted text of only U+FEFF gives empty_document" | R2.3 |
// | "R2.3: exactly 200,000 units of text are accepted" | R2.3, R2.2 |
import { describe, expect, it } from "vitest";
import { intakeDocument } from "../../src/intake/intake.ts";
import { intakeError } from "../../src/intake/intake-errors.ts";
import { MAX_DOCUMENT_CHARS } from "../../src/intake/limits.ts";
import type { IntakeErrorCode } from "../../src/intake/ports.ts";
import { makeFakePorts, NO_PORT_CALLS, portCalls, refusalLogOk } from "../fakes/ports.ts";

/** U+FB01 LATIN SMALL LIGATURE FI. NFKC turns it into "fi". */
const FI_LIGATURE = "\uFB01";
const NBSP = "\u00A0";
const IDEOGRAPHIC_SPACE = "\u3000";

async function expectRefused(text: string, code: IntakeErrorCode): Promise<void> {
  const { fakes, ports } = makeFakePorts();
  const got = await intakeDocument({ text }, ports);
  expect(got).toStrictEqual({ ok: false, error: intakeError(code) });
  expect(portCalls(fakes)).toEqual(NO_PORT_CALLS);
  expect(refusalLogOk(fakes, code)).toBe(true);
}

describe("R2.1: pasted text is used as is", () => {
  it("R2.1: CRLF, leading and trailing spaces and U+FB01 are kept, with no OCR words", async () => {
    const text = `  Casket $1,200.00\r\nVault ${FI_LIGATURE}nish $950.00\r\n  `;
    // The test only means something if NFKC would change the text.
    expect(text.normalize("NFKC")).not.toBe(text);
    const { fakes, ports } = makeFakePorts();
    const got = await intakeDocument({ text }, ports);
    expect(got).toStrictEqual({ ok: true, document: { origin: "pasted_text", text }, fetchRecord: null });
    if (!got.ok) return;
    expect(got.document.text === text).toBe(true);
    expect(Object.hasOwn(got.document, "words")).toBe(false);
    expect(portCalls(fakes)).toEqual(NO_PORT_CALLS);
  });

  it("R2.1: pasted text of only U+0085 is accepted as a Document", async () => {
    // Requirements revision 8 (D66): U+0085 is White_Space but not matched by \s with the u flag,
    // so a text of only U+0085 has a non-whitespace character.
    for (const text of ["\u0085", "\u0085\u0085"]) {
      const { fakes, ports } = makeFakePorts();
      const got = await intakeDocument({ text }, ports);
      expect(got).toStrictEqual({ ok: true, document: { origin: "pasted_text", text }, fetchRecord: null });
      if (!got.ok) return;
      expect(Object.hasOwn(got.document, "words")).toBe(false);
      expect(portCalls(fakes)).toEqual(NO_PORT_CALLS);
    }
  });
});

describe("R2.2: too long", () => {
  it("R2.2: 200,001 units of text give document_too_long", async () => {
    expect(MAX_DOCUMENT_CHARS).toBe(200_000);
    await expectRefused("a".repeat(MAX_DOCUMENT_CHARS + 1), "document_too_long");
  });

  it("R2.2: 200,001 units of whitespace give document_too_long, not empty_document", async () => {
    await expectRefused(" ".repeat(MAX_DOCUMENT_CHARS + 1), "document_too_long");
  });
});

describe("R2.3: empty", () => {
  it("R2.3: an empty text gives empty_document", async () => {
    await expectRefused("", "empty_document");
  });

  it("R2.3: a whitespace-only text gives empty_document", async () => {
    await expectRefused(` \t\r\n${NBSP}${IDEOGRAPHIC_SPACE}\n`, "empty_document");
  });

  it("R2.3: pasted text of only U+FEFF gives empty_document", async () => {
    // Requirements revision 7: whitespace means a \s match with the u flag, which includes U+FEFF.
    await expectRefused("\uFEFF", "empty_document");
    await expectRefused("\uFEFF\uFEFF", "empty_document");
  });

  it("R2.3: exactly 200,000 units of text are accepted", async () => {
    const text = "a".repeat(MAX_DOCUMENT_CHARS);
    const { fakes, ports } = makeFakePorts();
    const got = await intakeDocument({ text }, ports);
    expect(got).toStrictEqual({ ok: true, document: { origin: "pasted_text", text }, fetchRecord: null });
    expect(portCalls(fakes)).toEqual(NO_PORT_CALLS);
  });
});
