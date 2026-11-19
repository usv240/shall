// Limits for spec 02-intake-and-extraction. See .kiro/specs/02-intake-and-extraction/design.md, "Limits".
// Every limit in the requirements' Limits table is one named constant here.

export { MAX_DOCUMENT_CHARS } from "../types.ts"; // 200_000
export const MAX_PDF_BYTES = 4_194_304; // proposed, to measure in spec 06 (D5)
export const MAX_PDF_PAGES = 50; // proposed, to measure in spec 06 (D5)
export const MAX_IMAGE_BYTES = 4_194_304; // proposed, to measure in spec 06 (D5)
export const MAX_OCR_PAGES = 10; // approved (D2)
export const TEXTRACT_SYNC_MAX_BYTES = 10_485_760; // Textract hard limit (D2)
export const MIN_TEXT_LAYER_CHARS = 20; // approved (D4)
export const MAX_FETCH_BYTES = 5_242_880; // approved (D6)
export const FETCH_TIMEOUT_MS = 10_000; // approved (D6)
export const MAX_REDIRECTS = 5; // approved (D6)
export const ALLOWED_PORTS = { "http:": 80, "https:": 443 } as const; // approved (D6)
export const OCR_PAGE_TIMEOUT_MS = 15_000; // approved (D26)
export const EXTRACTION_TIMEOUT_MS = 30_000; // approved (D26)
export const OCR_BOX_TOLERANCE = 0.01; // approved (D31)
export const MAX_PHOTO_LONG_SIDE_PX = 4_096; // approved (D32)
