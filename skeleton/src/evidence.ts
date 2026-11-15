// Evidence passages. See design.md, "Evidence checking".
import { verbatimEqual } from "./normalize.ts";
import type { AcceptedPassage, Document, OcrWord, Span } from "./types.ts";

export type PassageCause = "bad_offsets" | "not_verbatim" | "low_ocr_confidence";
export type PassageCheck = { readonly ok: true; readonly passage: AcceptedPassage } | { readonly ok: false; readonly cause: PassageCause };

/** OCR words whose offsets overlap [start, end), in Document order. Empty for non-OCR Documents. */
export function overlappingWords(doc: Document, start: number, end: number): OcrWord[] {
  if (doc.origin !== "ocr") return [];
  return doc.words.filter((w) => w.start < end && start < w.end);
}

function validOffsets(doc: Document, span: Span): boolean {
  return Number.isInteger(span.start) && Number.isInteger(span.end) && span.start >= 0 && span.start < span.end && span.end <= doc.text.length;
}

/** R3.4, R7.3, R7.4. */
export function checkPassage(doc: Document, span: Span, threshold: number): PassageCheck {
  if (!validOffsets(doc, span)) return { ok: false, cause: "bad_offsets" };
  if (!verbatimEqual(doc.text.slice(span.start, span.end), span.text)) return { ok: false, cause: "not_verbatim" };
  const words = overlappingWords(doc, span.start, span.end);
  if (words.some((w) => w.confidence < threshold)) return { ok: false, cause: "low_ocr_confidence" };
  return { ok: true, passage: { span, boxes: words.map((w) => ({ page: w.page, box: w.box })) } };
}
