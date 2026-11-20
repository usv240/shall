// The Intake_Service: builds one Document from one request (design.md, "Intake_Service (intake.ts)").
// No I/O and no runtime dependency. It calls only the ports it is given (R14.1).
// This file imports only ./ports.ts, ./classify.ts, ./intake-errors.ts, ./limits.ts and
// ./address-policy.ts.
//
// Task 8.2 covers classify, the pasted text path and the common end checks.
// Task 9.2 adds the address checks at the start of the web address path.
// The rest of the web address path and the PDF and photo paths are stubs for now.
// The fetch comes in task 10, the PDF path in task 18 and the photo path in task 19.
// Task 21 wires them into intakeDocument.
// Log events are added in task 23.2, so nothing is logged yet.

import { checkAddresses, parseWebAddress } from "./address-policy.ts";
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
    case "web_address": {
      // Task 9.2: the address is read and an IP literal host is checked, before any port call.
      const parsed = parseWebAddress(request.webAddress);
      if (!parsed.ok) return refuse(parsed.code);
      const literal = ipLiteralHost(parsed.url);
      if (literal !== null) {
        const checked = checkAddresses([literal]);
        if (!checked.ok) return refuse(checked.code);
      }
      // The fetch comes in task 10. Task 21 wires the rest of the web address path in here.
      throw new Error("not implemented");
    }
    case "pdf":
      // The PDF path comes in task 18. Task 21 wires it in here.
      throw new Error("not implemented");
    case "photos":
      // The photo path comes in task 19. Task 21 wires it in here.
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

/**
 * The address of an IP literal host, without brackets, or null for a name (R3.10).
 * The URL parser writes every IPv4 notation as a dotted quad and keeps IPv6 hosts in brackets.
 */
function ipLiteralHost(url: URL): string | null {
  const host = url.hostname;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return host;
  if (host.startsWith("[")) return host.slice(1, -1);
  return null;
}

function refuse(code: IntakeErrorCode): IntakeResult {
  return { ok: false, error: intakeError(code) };
}
