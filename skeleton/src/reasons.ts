// Fixed texts for verdict lines and review reasons (R6.5, R12.5, R12.6). Plain words, no accusing words.
import type { ReviewCode, UsedConfirmation, Verdict } from "./types.ts";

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

/** R12.5: the verdict line of a possible violation that relies on a Person_Confirmation. */
export const VERDICT_LINE_CONFIRMED = "Possible violation, based on what you confirmed";

/** R12.6: a Not_Applicable that rests on a "no" is worded as what the person said. */
export function notApplicableBecauseYouSaid(noStatement: string): string {
  return `Not applicable, because you said: ${noStatement}`;
}

/** R5.5, R12.5: the line a result or deed shows for each Person_Confirmation it relies on. */
export function confirmationLine(c: UsedConfirmation): string {
  return `You confirmed: ${c.statement}`;
}

export const CHECK_ERROR_TEXT = "This check could not run. A person needs to look at this item.";
