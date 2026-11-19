// Port and data types for spec 02-intake-and-extraction. See .kiro/specs/02-intake-and-extraction/design.md, "Data Models".
// Spec 01 types are imported from ../types.ts and never redefined here.

import type { Document, ExtractionResult, FieldDecl, OcrBox, RulePack } from "../types.ts";
import type { AwsErrorName, IntakeLogger } from "./log.ts";

type Brand<T, B extends string> = T & { readonly __brand: B };

// ---- Requests --------------------------------------------------------------

/**
 * What the route handler builds from the multipart body. A key that is present
 * counts as given, even when its value is "" (R1.7). The App sends only the
 * fields of the Source_Kind the person chose (R1.10, D21), but the server
 * applies R1.7 and R1.8 to whatever arrives.
 */
export interface RawIntakeRequest {
  readonly text?: string;
  readonly webAddress?: string;
  /** Uploaded files in the order given. An empty list counts as no file (R1.7). */
  readonly files?: readonly Uint8Array[];
}

/** After classify(). One Source_Kind only. */
export type IntakeRequest =
  | { readonly kind: "pasted_text"; readonly text: string }
  | { readonly kind: "web_address"; readonly webAddress: string }
  | { readonly kind: "pdf"; readonly bytes: Uint8Array }
  | { readonly kind: "photos"; readonly photos: readonly Uint8Array[] };

export type SourceKind = IntakeRequest["kind"];

// ---- Errors ----------------------------------------------------------------

/** Exactly 24 codes (R12.5). */
export type IntakeErrorCode =
  | "no_input"
  | "more_than_one_input"
  | "empty_document"
  | "document_too_long"
  | "unsupported_file_type"
  | "file_too_large"
  | "too_many_pages"
  | "page_too_large"
  | "unreadable_file"
  | "pdf_protected"
  | "unreadable_photo"
  | "unreadable_page"
  | "ocr_failed"
  | "bad_address"
  | "blocked_address"
  | "too_many_redirects"
  | "fetch_timeout"
  | "fetch_too_large"
  | "fetch_failed"
  | "unsupported_content_type"
  | "service_busy"
  | "extraction_failed"
  | "service_not_configured"
  | "unreadable_request";

/** Which constant fills <limit>, for the codes whose limit depends on the rule. */
export type LimitKey =
  | "MAX_DOCUMENT_CHARS"
  | "MAX_PDF_BYTES"
  | "MAX_IMAGE_BYTES"
  | "MAX_PDF_PAGES"
  | "MAX_OCR_PAGES"
  | "MAX_FETCH_BYTES";

export interface IntakeError {
  readonly code: IntakeErrorCode;
  /** From the fixed table in R12.1 and one constant. Nothing else (R12.3). */
  readonly message: string;
  /** R12.2. */
  readonly retryable: boolean;
}

// ---- Fetching --------------------------------------------------------------

export interface FetchRecord {
  readonly finalUrl: string;
  /** ISO 8601 UTC, time the last body byte was read. */
  readonly fetchedAt: string;
  /** As declared by the final response. */
  readonly contentType: string;
  /** After content decoding. */
  readonly byteCount: number;
  /** Lowercase hex SHA-256 of the decoded bytes. */
  readonly sha256: string;
}

/** An IP address string the Address_Policy accepted for this connection. Only address-policy.ts makes one. */
export type CheckedAddress = Brand<string, "CheckedAddress">;

export interface Resolver {
  /** One DNS lookup. All A and AAAA results, in the order the system returns them. */
  resolve(
    host: string,
    signal: AbortSignal,
  ): Promise<{ readonly ok: true; readonly addresses: readonly string[] } | { readonly ok: false }>;
}

export interface TransportResponse {
  readonly status: number;
  readonly location: string | null;
  readonly contentType: string | null;
  /** Body after content decoding, in chunks. */
  readonly body: AsyncIterable<Uint8Array>;
  /** Stops reading and closes the connection. */
  cancel(): void;
}

export interface FetchTransport {
  /**
   * Sends one GET for `url` to `address` only (R3.3). It never resolves the host
   * itself. It sends the fixed headers of "Web_Fetcher loop" and nothing else.
   */
  get(
    url: URL,
    address: CheckedAddress,
    signal: AbortSignal,
  ): Promise<{ readonly ok: true; readonly response: TransportResponse } | { readonly ok: false }>;
}

export type FetchResult =
  | { readonly ok: true; readonly bytes: Uint8Array; readonly record: FetchRecord }
  | {
      readonly ok: false;
      readonly code: Extract<
        IntakeErrorCode,
        | "bad_address"
        | "blocked_address"
        | "too_many_redirects"
        | "fetch_timeout"
        | "fetch_too_large"
        | "fetch_failed"
        | "unsupported_content_type"
      >;
    };

// ---- PDF -------------------------------------------------------------------

export interface PdfReader {
  /**
   * Opens the PDF. Reads the Text_Layer of every page only when the page count
   * is at most maxPages, so a 900-page PDF is not read (R6.9).
   */
  read(
    bytes: Uint8Array,
    maxPages: number,
  ): Promise<
    | { readonly ok: false; readonly failure: "protected" | "unreadable" }
    | { readonly ok: true; readonly pageCount: number; readonly pageTexts: readonly string[] | null }
  >;
}

export interface PageSplitter {
  /** One 1-page PDF per page, in page order (R6.12). A failure gives unreadable_file (R6.13). */
  split(bytes: Uint8Array): Promise<{ readonly ok: true; readonly pages: readonly Uint8Array[] } | { readonly ok: false }>;
}

// ---- OCR -------------------------------------------------------------------

export interface PageImage {
  readonly format: "jpeg" | "png" | "pdf";
  readonly bytes: Uint8Array;
}

/** One word as the OCR_Service returns it, before the clamp and the checks. */
export interface RawOcrWord {
  readonly text: string;
  /** Should be 0..100 (R8.6). */
  readonly confidence: number;
  /** Should be page ratios 0..1 after the clamp of R8.11 (R8.6). */
  readonly box: OcrBox;
  /** Line index within the page, from 0. */
  readonly line: number;
  /** Reading order within the page, unique per page (R8.6). */
  readonly order: number;
}

export interface OcrService {
  /**
   * Exactly one Textract call, no retry (R8.1). The caller enforces
   * OCR_PAGE_TIMEOUT_MS through `signal`. "not_configured" means the Textract
   * Region is not set, and no client was created and no call made. The
   * Intake_Service maps it to service_not_configured (R8.13).
   */
  read(
    page: PageImage,
    signal: AbortSignal,
  ): Promise<
    | { readonly ok: true; readonly words: readonly RawOcrWord[] }
    | { readonly ok: false; readonly failure: "throttled" | "error" | "not_configured"; readonly awsCode?: AwsErrorName }
  >;
}

// ---- Extraction ------------------------------------------------------------

export type ModelId = Brand<string, "ModelId">;

/** R9.1: identifier, value type and description only. */
export type ExtractorField = Pick<FieldDecl, "id" | "type" | "description">;

export interface ExtractorInput {
  readonly text: string;
  readonly fields: readonly ExtractorField[];
}

/** Every tool call in the model's response, with its input as given. No checking. */
export interface ModelOutput {
  readonly toolCalls: readonly { readonly name: string; readonly input: unknown }[];
}

export type ExtractorResult =
  | { readonly ok: true; readonly output: ModelOutput }
  | {
      readonly ok: false;
      readonly failure: "error" | "throttled" | "timeout" | "not_configured";
      readonly awsCode?: AwsErrorName;
    };

export interface Extractor {
  /** null when not configured under R9.11 or R9.12; extract then returns "not_configured". */
  readonly modelId: ModelId | null;
  extract(input: ExtractorInput, signal: AbortSignal): Promise<ExtractorResult>;
}

/** Implemented in skeleton/src/intake/resolve-fields.ts. Pure (R10.11). */
export type FieldResolver = (output: ModelOutput, doc: Document, pack: RulePack) => ExtractionResult;

// ---- Ports and outcome -----------------------------------------------------

/** Milliseconds. Date.now in production, a fake in tests. */
export interface Clock {
  now(): number;
}

export interface IntakePorts {
  readonly resolver: Resolver;
  readonly transport: FetchTransport;
  readonly pdfReader: PdfReader;
  readonly pageSplitter: PageSplitter;
  readonly ocr: OcrService;
  readonly extractor: Extractor;
  readonly logger: IntakeLogger;
  readonly clock: Clock;
}

export type IntakeResult =
  | { readonly ok: true; readonly document: Document; readonly fetchRecord: FetchRecord | null }
  | { readonly ok: false; readonly error: IntakeError };

export type IntakeOutcome =
  | {
      readonly ok: true;
      readonly document: Document;
      readonly fetchRecord: FetchRecord | null;
      /** Keyed by pack id, one per named pack. */
      readonly extractions: Readonly<Record<string, ExtractionResult>>;
    }
  | { readonly ok: false; readonly error: IntakeError };
