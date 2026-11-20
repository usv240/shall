// Error messages for spec 02-intake-and-extraction. See .kiro/specs/02-intake-and-extraction/design.md, "Error messages".
// The texts are copied exactly from the R12.1 table in requirements.md. The tests read the table and compare.
// No I/O and no runtime dependency: this file imports only ./ports.ts and ./limits.ts.
import {
  MAX_DOCUMENT_CHARS,
  MAX_FETCH_BYTES,
  MAX_IMAGE_BYTES,
  MAX_OCR_PAGES,
  MAX_PDF_BYTES,
  MAX_PDF_PAGES,
} from "./limits.ts";
import type { IntakeError, IntakeErrorCode, LimitKey } from "./ports.ts";

/** The 24 texts of R12.1, with "<limit>" as the placeholder. The Record type makes a missing or extra code a compile error (R12.5). */
export const MESSAGES: Readonly<Record<IntakeErrorCode, string>> = {
  no_input: "We did not get a document. Paste the text, enter a web address, or upload a file.",
  more_than_one_input:
    "We can check one document at a time. Paste the text, enter a web address, or upload files, but only one of these.",
  empty_document: "We found no text in this document. Check that you chose the right file, or paste the text.",
  document_too_long:
    "This document has more than <limit> characters, so we cannot check it. Paste only the part you want checked.",
  unsupported_file_type: "We cannot read this kind of file. Upload a PDF or a JPEG or PNG photo, or paste the text.",
  file_too_large: "This file is larger than <limit> MB. Try a smaller file, or paste the text.",
  too_many_pages: "This document has more than <limit> pages or photos. Upload fewer at a time, or paste the text.",
  page_too_large: "One page of this PDF is too large for us to read. Try a smaller file, or paste the text.",
  unreadable_file: "We could not open this file. Try saving it again as a PDF, or paste the text.",
  pdf_protected: "This PDF is locked with a password. Remove the password and upload it again, or paste the text.",
  unreadable_photo: "We could not read this photo. Try a sharper photo or paste the text.",
  unreadable_page: "We could not read one or more pages of this PDF. Try a clearer copy, or paste the text.",
  ocr_failed: "We could not read this document. Try again, or paste the text.",
  bad_address: "This does not look like a web address. Check it and try again, or paste the text.",
  blocked_address: "We can only open public web pages. Try another address, or paste the text.",
  too_many_redirects:
    "This address sent us on to too many other addresses. Try the address of the page itself, or paste the text.",
  fetch_timeout: "The page took too long to load. Try again, or paste the text.",
  fetch_too_large: "This page is larger than <limit> MB, so we did not read it. Paste the text you want checked.",
  fetch_failed: "We could not load this page. Check the address and try again, or paste the text.",
  unsupported_content_type: "This address does not lead to a web page or a PDF. Try another address, or upload the file.",
  service_busy: "The reading service is busy. Wait a moment and try again.",
  extraction_failed: "We could not finish reading this document. Try again.",
  service_not_configured:
    "Shall cannot read documents right now, because its reading service is not set up. Nothing in your document caused this.",
  unreadable_request: "Shall could not read what you sent. Please try again.",
};

/** The 5 retryable codes of R12.2. service_not_configured is not one of them (D44). */
export const RETRYABLE: ReadonlySet<IntakeErrorCode> = new Set<IntakeErrorCode>([
  "fetch_timeout",
  "service_busy",
  "ocr_failed",
  "extraction_failed",
  "unreadable_request",
]);

/** The constants the third column of R12.1 names for each code that has a <limit>. The first is the default only when it is the one choice. */
const LIMITS_FOR: Readonly<Partial<Record<IntakeErrorCode, readonly LimitKey[]>>> = {
  document_too_long: ["MAX_DOCUMENT_CHARS"],
  file_too_large: ["MAX_PDF_BYTES", "MAX_IMAGE_BYTES"],
  too_many_pages: ["MAX_PDF_PAGES", "MAX_OCR_PAGES"],
  fetch_too_large: ["MAX_FETCH_BYTES"],
};

/** Each constant as R12.4 writes it: byte constants in MB, counts with comma groups. */
const LIMIT_TEXT: Readonly<Record<LimitKey, () => string>> = {
  MAX_DOCUMENT_CHARS: () => formatCount(MAX_DOCUMENT_CHARS),
  MAX_PDF_BYTES: () => formatMb(MAX_PDF_BYTES),
  MAX_IMAGE_BYTES: () => formatMb(MAX_IMAGE_BYTES),
  MAX_PDF_PAGES: () => formatCount(MAX_PDF_PAGES),
  MAX_OCR_PAGES: () => formatCount(MAX_OCR_PAGES),
  MAX_FETCH_BYTES: () => formatMb(MAX_FETCH_BYTES),
};

/**
 * Builds the Intake_Error for a code (R12.1 to R12.3). The message is the fixed text, with <limit>
 * filled from one named constant. Nothing from the request can reach it.
 *
 * A code with one constant (document_too_long, fetch_too_large) uses it when no limit is given.
 * A wrong call is a bug in Shall, so it throws an Error with a fixed message that holds no request data:
 * - file_too_large or too_many_pages with no limit, because each has 2 possible constants;
 * - a limit the R12.1 table does not name for the code, including any limit for a code with no <limit>.
 * This way a message never keeps "<limit>" and never shows the wrong number.
 */
export function intakeError(code: IntakeErrorCode, limit?: LimitKey): IntakeError {
  const template = MESSAGES[code];
  const allowed = LIMITS_FOR[code];
  if (allowed === undefined) {
    if (limit !== undefined) throw new Error("intakeError: a limit was given for a code that has none");
    return { code, message: template, retryable: RETRYABLE.has(code) };
  }
  let key: LimitKey;
  if (limit === undefined) {
    if (allowed.length !== 1) throw new Error("intakeError: this code needs a limit name");
    key = allowed[0]!;
  } else {
    if (!allowed.includes(limit)) throw new Error("intakeError: this limit name does not belong to this code");
    key = limit;
  }
  return { code, message: template.replace("<limit>", LIMIT_TEXT[key]()), retryable: RETRYABLE.has(code) };
}

/** Digits with a comma between each group of 3, from the right (R12.4). String slicing, so the server locale never changes it. */
export function formatCount(n: number): string {
  const digits = String(n);
  const head = digits.length % 3 || 3;
  let out = digits.slice(0, head);
  for (let i = head; i < digits.length; i += 3) out += "," + digits.slice(i, i + 3);
  return out;
}

const BYTES_PER_MB = 1_048_576;

/**
 * Bytes in MB (R12.4): a whole number when exact, otherwise rounded down to 1 decimal place.
 * The tenths are computed in integers, so floating point never rounds up.
 * A size that is not exact always gets its 1 decimal place, even when that place is 0
 * (1,048,577 bytes gives "1.0"). R12.4 keeps the whole form for exact sizes only, and "1.0"
 * does not claim the size is exactly 1 MB.
 */
export function formatMb(bytes: number): string {
  if (bytes % BYTES_PER_MB === 0) return String(bytes / BYTES_PER_MB);
  const tenths = Math.floor((bytes * 10) / BYTES_PER_MB);
  return `${Math.floor(tenths / 10)}.${tenths % 10}`;
}
