// The Intake_Service: builds one Document from one request (design.md, "Intake_Service (intake.ts)").
// No I/O and no runtime dependency. It calls only the ports it is given (R14.1).
// This file imports only ./ports.ts, ./classify.ts, ./intake-errors.ts and ./limits.ts.
//
// Task 8.2 covers classify, the pasted text path and the common end checks.
// The web address, PDF and photo paths are stubs until tasks 9, 10 and 21.
// Log events are added in task 23.2, so nothing is logged yet.

import { classify } from "./classify.ts";
import { intakeError } from "./intake-errors.ts";
import { MAX_DOCUMENT_CHARS } from "./limits.ts";
import type { IntakeErrorCode, IntakePorts, IntakeResult, RawIntakeRequest } from "./ports.ts";

/**
 * Builds the Document for one request, or returns one Intake_Error (R1.1).
 * A request that classify refuses returns at once, before any port call (R1.9).
 */
export async function intakeDocument(raw: RawIntakeRequest, ports: IntakePorts): Promise<IntakeResult> {
  const classified = classify(raw);
  if (!classified.ok) return refuse(classified.code);

  const request = classified.request;
  switch (request.kind) {
    case "pasted_text":
      return pastedText(request.text);
    case "web_address":
      // Task 9.
      throw new Error("not implemented");
    case "pdf":
      // Task 10.
      throw new Error("not implemented");
    case "photos":
      // Task 21.
      throw new Error("not implemented");
  }
}

/** Pasted text is used as is: no trim, no normalization, no line ending change (R2.1 to R2.3). */
function pastedText(text: string): IntakeResult {
  const code = commonEndChecks(text);
  if (code !== null) return refuse(code);
  return { ok: true, document: { origin: "pasted_text", text }, fetchRecord: null };
}

/**
 * The 2 checks every path runs once it has built text, in this order (R1.4, R1.5, R2.2, R2.3):
 * 1. more than MAX_DOCUMENT_CHARS UTF-16 units gives document_too_long, whatever the text holds;
 * 2. no character that is not whitespace gives empty_document.
 * Returns null when the text passes both.
 */
function commonEndChecks(text: string): Extract<IntakeErrorCode, "document_too_long" | "empty_document"> | null {
  if (text.length > MAX_DOCUMENT_CHARS) return "document_too_long";
  if (!/\S/u.test(text)) return "empty_document";
  return null;
}

function refuse(code: IntakeErrorCode): IntakeResult {
  return { ok: false, error: intakeError(code) };
}
