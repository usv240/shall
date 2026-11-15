// Types for spec 01-rule-pack-format. See .kiro/specs/01-rule-pack-format/design.md, "Types".

type Brand<T, B extends string> = T & { readonly __brand: B };

export type ClauseId = Brand<string, "ClauseId">; // /^[a-z0-9][a-z0-9.-]*$/
export type FieldId = Brand<string, "FieldId">;
export type CheckId = Brand<string, "CheckId">;
export type RemedyId = Brand<string, "RemedyId">;
export type IsoDate = Brand<string, "IsoDate">; // YYYY-MM-DD

export const CLAUSE_ID_PATTERN = /^[a-z0-9][a-z0-9.-]*$/;

export type Verdict = "pass" | "possible_violation" | "needs_human_review" | "not_applicable";
export type ClauseKind = "law" | "guidance";

export interface Clause {
  readonly id: ClauseId;
  readonly kind: ClauseKind;
  readonly citation: string;
  readonly quotedText: string;
  readonly retrievalDate: IsoDate;
  /** Repo-relative, under docs/sources/, ends in .txt. */
  readonly sourcePath: string;
  readonly sourceUrl: string;
}

export type FieldType = "text" | "money" | "money_range" | "boolean" | "location" | "number" | "list";

export interface ScopeConfirmation {
  readonly question: string;
  readonly yesStatement: string;
  readonly noStatement: string;
}

export interface FieldDecl {
  readonly id: FieldId;
  readonly type: FieldType;
  readonly description: string;
  readonly absenceSearchTerms: readonly [string, ...string[]];
  /** Only on a Field some Check uses as a Scope_Field (R12.1). */
  readonly confirm?: ScopeConfirmation;
}

export interface CheckDecl {
  readonly id: CheckId;
  /** Law clauses. */
  readonly implements: readonly [ClauseId, ...ClauseId[]];
  /** Guidance clauses. */
  readonly cites: readonly ClauseId[];
  readonly reads: readonly FieldId[];
  /** Subset of reads. */
  readonly scopeFields: readonly FieldId[];
  readonly canPropose: readonly Verdict[];
  /** Pure and synchronous. */
  readonly run: (input: CheckInput) => CheckProposal;
}

export type ReportKey =
  | "pack_name"
  | "possible_violations"
  | "review_items"
  | "citations"
  | "evidence"
  | "confirmations";

/** There is no send, submit or endpoint property (R5.3). */
export interface RemedyDecl {
  readonly id: RemedyId;
  readonly kind: "request_to_business" | "complaint_to_agency";
  readonly recipient: string;
  readonly reliesOn: readonly ClauseId[];
  readonly prefills: readonly ({ readonly from: "field"; readonly field: FieldId } | { readonly from: "report"; readonly key: ReportKey })[];
  readonly officialFormUrl?: string;
}

export interface RulePack {
  readonly id: string;
  readonly name: string;
  readonly jurisdiction: string;
  readonly version: string;
  /** For example ".kiro/specs/04-funeral-pack". */
  readonly specPath: string;
  /** 0..100 on the Textract confidence scale. Both packs start at 90. */
  readonly ocrThreshold: number;
  readonly clauses: readonly Clause[];
  readonly fields: readonly FieldDecl[];
  readonly checks: readonly CheckDecl[];
  readonly remedies: readonly RemedyDecl[];
}

export type ValidatedPack = Brand<RulePack, "ValidatedPack">;

export type Origin = "pasted_text" | "html" | "pdf_text_layer" | "ocr";

export interface OcrBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface OcrWord {
  readonly text: string;
  readonly page: number;
  readonly confidence: number;
  /** Page ratios 0..1. */
  readonly box: OcrBox;
  /** Offsets in Document.text, UTF-16 code units. */
  readonly start: number;
  readonly end: number;
}

export type Document =
  | { readonly origin: Exclude<Origin, "ocr">; readonly text: string }
  | { readonly origin: "ocr"; readonly text: string; readonly words: readonly OcrWord[] };

/** String length in UTF-16 code units (R3.6). */
export const MAX_DOCUMENT_CHARS = 200_000;

export interface Span {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

export type FieldStatus =
  | { readonly status: "found"; readonly value: unknown; readonly passage: Span }
  | { readonly status: "absent" }
  | { readonly status: "unsure" };

export type ExtractionResult = Readonly<Record<string, FieldStatus>>;

export type Answer = "yes" | "no" | "dont_know";
/** Keyed by FieldId. */
export type Answers = Readonly<Record<string, Answer>>;
export type RunMode = "person" | "headline_scan";

/** A Person_Confirmation replaces its Field in the Check's input (R12.3). */
export type CheckFieldValue = FieldStatus | { readonly status: "confirmed"; readonly answer: "yes" | "no" };

export interface CheckInput {
  readonly document: { readonly text: string; readonly origin: Origin };
  /** Only the Fields in `reads`. */
  readonly fields: Readonly<Record<string, CheckFieldValue>>;
}

export type EvidenceProposal =
  | { readonly type: "passage"; readonly span: Span }
  | { readonly type: "absence"; readonly field: FieldId }
  /** not_applicable only, needs a "no". */
  | { readonly type: "confirmation"; readonly field: FieldId };

export interface CheckProposal {
  readonly verdict: Verdict;
  readonly clauseIds: readonly ClauseId[];
  readonly evidence: readonly EvidenceProposal[];
  readonly reason: string;
  readonly modelJudgment: boolean;
}

export type ReviewCode =
  | "unsure_field"
  | "model_judgment_only"
  | "missing_or_invalid_evidence"
  | "scope_not_confirmed"
  | "low_ocr_confidence"
  | "absence_contradicted"
  | "guidance_only"
  | "check_error";

/** `field` is set for scope_not_confirmed. */
export interface ReviewReason {
  readonly code: ReviewCode;
  readonly field?: FieldId;
}

export interface AcceptedPassage {
  readonly span: Span;
  readonly boxes: readonly { readonly page: number; readonly box: OcrBox }[];
}

export type AcceptedEvidence =
  | { readonly type: "passage"; readonly passage: AcceptedPassage }
  | { readonly type: "absence"; readonly field: FieldId; readonly fieldDescription: string };

export interface UsedConfirmation {
  readonly field: FieldId;
  readonly answer: "yes" | "no";
  readonly statement: string;
}

export interface CheckResult {
  readonly checkId: CheckId;
  readonly verdict: Verdict;
  readonly verdictLine: string;
  readonly proposed: Verdict | null;
  readonly reasons: readonly ReviewReason[];
  readonly clauses: readonly Clause[];
  readonly guidance: readonly Clause[];
  readonly evidence: readonly AcceptedEvidence[];
  readonly confirmations: readonly UsedConfirmation[];
  readonly reason: string;
}

export interface Report {
  readonly packId: string;
  readonly packVersion: string;
  readonly origin: Origin;
  readonly mode: RunMode;
  readonly results: readonly CheckResult[];
}
