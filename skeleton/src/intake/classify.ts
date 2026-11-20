// Request classification (design.md, "Request classification"; R1.7, R1.8, D20).
// The first step of runIntake. It reads the raw request only and calls no port.

import type { IntakeRequest, RawIntakeRequest } from "./ports.ts";
import { isPdf } from "./sniff.ts";

export type ClassifyResult =
  | { ok: true; request: IntakeRequest }
  | { ok: false; code: "no_input" | "more_than_one_input" };

export function classify(raw: RawIntakeRequest): ClassifyResult {
  // Step 1: a present key counts as given, even when its value is "" (R1.7).
  // A file list counts only when it holds at least one file.
  const hasText = raw.text !== undefined;
  const hasAddress = raw.webAddress !== undefined;
  const files = raw.files;
  const hasFiles = files !== undefined && files.length > 0;
  const kinds = (hasText ? 1 : 0) + (hasAddress ? 1 : 0) + (hasFiles ? 1 : 0);

  // Step 2: nothing given (R1.7).
  if (kinds === 0) return { ok: false, code: "no_input" };

  // Step 3: a PDF beside any other file is 2 PDFs or a PDF with photos (R1.8, D20).
  if (hasFiles && files.length > 1 && files.some(isPdf)) {
    return { ok: false, code: "more_than_one_input" };
  }

  // Step 4: more than one kind (R1.8).
  if (kinds > 1) return { ok: false, code: "more_than_one_input" };

  // Step 5: exactly one kind. The address is passed on as given. The trim belongs to the address policy.
  if (hasText) return { ok: true, request: { kind: "pasted_text", text: raw.text! } };
  if (hasAddress) return { ok: true, request: { kind: "web_address", webAddress: raw.webAddress! } };
  const list = files!;
  if (isPdf(list[0]!)) return { ok: true, request: { kind: "pdf", bytes: list[0]! } };
  return { ok: true, request: { kind: "photos", photos: list } };
}
