// Log event types for spec 02-intake-and-extraction. See .kiro/specs/02-intake-and-extraction/design.md, "Data Models".
// Events hold fixed names, numbers and codes only, never free text (R13.1, R13.2).

import type { IntakeErrorCode, ModelId } from "./ports.ts";

export type IntakeEventName =
  | "intake_accepted"
  | "intake_refused"
  | "fetch_finished"
  | "ocr_page_read"
  | "extractor_called"
  | "fields_resolved";

export type IntakeCountKey =
  | "chars"
  | "pages"
  | "words"
  | "low_confidence_words"
  | "clamped_boxes"
  | "redirects"
  | "bytes"
  | "tool_calls"
  | "fields_found"
  | "fields_absent"
  | "fields_unsure";

/** A fixed list. Any other AWS error name is logged as "OtherAwsError". */
export type AwsErrorName =
  | "ThrottlingException"
  | "ProvisionedThroughputExceededException"
  | "AccessDeniedException"
  | "BadDocumentException"
  | "DocumentTooLargeException"
  | "InternalServerError"
  | "InvalidParameterException"
  | "UnsupportedDocumentException"
  | "InternalServerException"
  | "ModelErrorException"
  | "ModelNotReadyException"
  | "ModelTimeoutException"
  | "ResourceNotFoundException"
  | "ServiceUnavailableException"
  | "ValidationException"
  | "OtherAwsError";

export interface IntakeEvent {
  readonly name: IntakeEventName;
  readonly ms: number;
  readonly counts: Readonly<Partial<Record<IntakeCountKey, number>>>;
  readonly code?: IntakeErrorCode;
  readonly awsCode?: AwsErrorName;
  readonly modelId?: ModelId;
}

export interface IntakeLogger {
  log(event: IntakeEvent): void;
}
