// Fixed texts for verdict lines and review reasons (R6.5, R12.5, R12.6). Plain words, no accusing words.
import type { ReviewCode, Verdict } from "./types.ts";

export const VERDICT_LINE: Readonly<Record<Verdict, string>> = {
  pass: "Pass",
  possible_violation: "Possible violation",
  needs_human_review: "Needs human review",
  not_applicable: "Not applicable",
};

export const REASON_TEXT: Readonly<Record<ReviewCode, string>> = {
  unsure_field: "unsure Field",
  model_judgment_only: "Model_Judgment only",
  missing_or_invalid_evidence: "missing or invalid evidence",
  scope_not_confirmed: "scope fact not confirmed",
  low_ocr_confidence: "low OCR confidence",
  absence_contradicted: "absence contradicted by text search",
  guidance_only: "guidance only",
  check_error: "Check error",
};

export const CHECK_ERROR_TEXT = "This check could not run. A person needs to look at this item.";
