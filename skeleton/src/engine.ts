// Check_Engine. See design.md, "Check_Engine".
import { checkAbsence, lowConfidenceShare } from "./absence.ts";
import { checkPassage } from "./evidence.ts";
import { CHECK_ERROR_TEXT, VERDICT_LINE } from "./reasons.ts";
import { inlineRunner, type CheckRunner } from "./runner.ts";
import { containsForbiddenWord } from "./words.ts";
import {
  MAX_DOCUMENT_CHARS,
  type AcceptedEvidence,
  type Answers,
  type CheckProposal,
  type Clause,
  type FieldId,
  type ReviewCode,
  type ReviewReason,
  type CheckDecl,
  type CheckFieldValue,
  type CheckInput,
  type CheckResult,
  type Document,
  type ExtractionResult,
  type FieldDecl,
  type FieldStatus,
  type Report,
  type RunMode,
  type ValidatedPack,
  type Verdict,
} from "./types.ts";

export type InputErrorCode =
  | "document_too_long"
  | "field_status_missing"
  | "field_status_extra"
  | "field_status_malformed"
  | "ocr_words_invalid"
  | "text_outside_words"
  | "answer_not_confirmable"
  | "answer_malformed"
  | "answer_for_documented_field"
  | "answers_in_headline_scan";

/** Names codes and ids only, never Document text, Field values or Answers. */
export interface InputError {
  readonly code: InputErrorCode;
  readonly item?: string;
  readonly message: string;
}

export interface CountLogger {
  log(event: { readonly name: "run_pack"; readonly checks: number; readonly verdicts: Readonly<Record<Verdict, number>>; readonly ms: number }): void;
}

export interface RunOptions {
  readonly mode: RunMode;
  readonly answers?: Answers;
  readonly runner?: CheckRunner;
  readonly logger?: CountLogger;
}

export type RunResult = { readonly ok: true; readonly report: Report } | { readonly ok: false; readonly errors: readonly InputError[] };

/** R7.9: more than this share of low-confidence OCR words puts every Check under review. */
export const LOW_CONFIDENCE_SHARE = 0.1;

const STATUSES = new Set(["found", "absent", "unsure"]);
const ANSWERS = new Set(["yes", "no", "dont_know"]);

function isFieldStatus(v: unknown): v is FieldStatus {
  return v !== null && typeof v === "object" && STATUSES.has((v as { status?: unknown }).status as string);
}

/** True when a found Field has a value and a passage that is at its offsets (R3.4). Threshold 0: confidence is not judged here. */
export function hasStatedPassage(doc: Document, status: FieldStatus | undefined): boolean {
  if (status?.status !== "found" || !("value" in status) || status.passage === undefined) return false;
  return checkPassage(doc, status.passage, 0).ok;
}

/** A Confirmable_Scope_Field the Document does not state with an accepted passage (Glossary: Askable_Field). */
export function isAskable(pack: ValidatedPack, field: FieldDecl, doc: Document, extraction: ExtractionResult): boolean {
  if (field.confirm === undefined) return false;
  const status = extraction[field.id];
  return !(hasStatedPassage(doc, status) && checkPassage(doc, (status as Extract<FieldStatus, { status: "found" }>).passage, pack.ocrThreshold).ok);
}

function checkOcrWords(doc: Document, errors: InputError[]): void {
  if (doc.origin !== "ocr") return;
  const words = Array.isArray(doc.words) ? doc.words : [];
  let prevEnd = 0;
  let outside = false;
  for (const [i, w] of words.entries()) {
    const ok =
      Number.isInteger(w.start) &&
      Number.isInteger(w.end) &&
      w.start >= prevEnd &&
      w.start < w.end &&
      w.end <= doc.text.length &&
      Number.isFinite(w.confidence) &&
      w.confidence >= 0 &&
      w.confidence <= 100 &&
      doc.text.slice(w.start, w.end) === w.text;
    if (!ok) {
      errors.push({ code: "ocr_words_invalid", item: `word ${i}`, message: "OCR words must be in order, not overlap, match the text and have confidence 0 to 100" });
      return;
    }
    if (/\S/.test(doc.text.slice(prevEnd, w.start))) outside = true;
    prevEnd = w.end;
  }
  if (/\S/.test(doc.text.slice(prevEnd))) outside = true;
  if (outside) errors.push({ code: "text_outside_words", message: "the Document has non-whitespace text outside every OCR word" });
}

/** R3.1, R3.3, R3.6, R10.7, R12.2. */
export function checkInputs(pack: ValidatedPack, doc: Document, extraction: ExtractionResult, opts: RunOptions): InputError[] {
  const errors: InputError[] = [];
  if (typeof doc.text !== "string" || doc.text.length > MAX_DOCUMENT_CHARS) {
    errors.push({ code: "document_too_long", message: `the Document is longer than ${MAX_DOCUMENT_CHARS} characters` });
  }
  const declared = new Set(pack.fields.map((f) => f.id as string));
  for (const id of declared) {
    if (!Object.hasOwn(extraction, id)) errors.push({ code: "field_status_missing", item: id, message: "no status for a declared Field" });
    else if (!isFieldStatus(extraction[id])) errors.push({ code: "field_status_malformed", item: id, message: "status must be found, absent or unsure" });
  }
  for (const id of Object.keys(extraction)) {
    if (!declared.has(id)) errors.push({ code: "field_status_extra", item: id, message: "status for a Field the pack does not declare" });
  }
  if (typeof doc.text === "string" && doc.text.length <= MAX_DOCUMENT_CHARS) checkOcrWords(doc, errors);

  const answers = opts.answers ?? {};
  const answered = Object.keys(answers);
  if (opts.mode === "headline_scan") {
    if (answered.length > 0) errors.push({ code: "answers_in_headline_scan", message: "a Headline_Scan takes no Answers" });
    return errors;
  }
  for (const id of answered) {
    const field = pack.fields.find((f) => f.id === id);
    const answer = answers[id];
    if (field?.confirm === undefined) {
      errors.push({ code: "answer_not_confirmable", item: id, message: "Answer for a Field that is not a Confirmable_Scope_Field" });
    } else if (!ANSWERS.has(answer as string)) {
      errors.push({ code: "answer_malformed", item: id, message: "Answer must be yes, no or dont_know" });
    } else if (answer !== "dont_know" && isFieldStatus(extraction[id]) && !isAskable(pack, field, doc, extraction)) {
      errors.push({ code: "answer_for_documented_field", item: id, message: "the Document states this fact, so no Answer is taken" });
    }
  }
  return errors;
}

/** R3.5: only the Fields the Check reads. A found Field without a stated passage reaches the Check as unsure (R3.4). */
export function buildCheckInput(check: CheckDecl, doc: Document, extraction: ExtractionResult, _answers: Answers): CheckInput {
  const fields: Record<string, CheckFieldValue> = {};
  for (const id of check.reads) {
    const status = extraction[id];
    fields[id] = status?.status === "found" && !hasStatedPassage(doc, status) ? { status: "unsure" } : (status ?? { status: "unsure" });
  }
  return { document: { text: doc.text, origin: doc.origin }, fields };
}

const VERDICTS = new Set<Verdict>(["pass", "possible_violation", "needs_human_review", "not_applicable"]);

/** Collects reasons without duplicates, sorted by code and field. */
class Reasons {
  private readonly keys = new Map<string, ReviewReason>();
  add(code: ReviewCode, field?: FieldId): void {
    const key = `${code}|${field ?? ""}`;
    if (!this.keys.has(key)) this.keys.set(key, field === undefined ? { code } : { code, field });
  }
  get size(): number {
    return this.keys.size;
  }
  list(): ReviewReason[] {
    return [...this.keys.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, r]) => r);
  }
}

/** Design step 1: rules that do not depend on Answers. */
function proposalIsWellFormed(pack: ValidatedPack, check: CheckDecl, p: CheckProposal): boolean {
  if (!VERDICTS.has(p.verdict) || !check.canPropose.includes(p.verdict)) return false;
  if (!Array.isArray(p.clauseIds) || !Array.isArray(p.evidence)) return false;
  if (typeof p.reason !== "string" || typeof p.modelJudgment !== "boolean") return false;
  if (containsForbiddenWord(p.reason)) return false;
  const named = new Set<string>([...check.implements, ...check.cites]);
  if (!p.clauseIds.every((id) => named.has(id))) return false;
  const confirmable = new Set(pack.fields.filter((f) => f.confirm !== undefined).map((f) => f.id as string));
  for (const e of p.evidence) {
    if (e === null || typeof e !== "object") return false;
    if (e.type === "passage") {
      if (e.span === null || typeof e.span !== "object" || typeof e.span.text !== "string") return false;
    } else if (e.type === "absence") {
      if (confirmable.has(e.field)) return false;
    } else if (e.type === "confirmation") {
      if (p.verdict !== "not_applicable" || !check.scopeFields.includes(e.field) || !confirmable.has(e.field)) return false;
    } else {
      return false;
    }
  }
  return true;
}

function lawClauses(pack: ValidatedPack, ids: readonly string[]): Clause[] {
  return pack.clauses.filter((c) => c.kind === "law" && ids.includes(c.id));
}

function checkErrorResult(pack: ValidatedPack, check: CheckDecl, doc: Document, proposed: Verdict | null): CheckResult {
  const reasons = new Reasons();
  reasons.add("check_error");
  // R7.9 covers every Check in the Report, including one that failed.
  if (lowConfidenceShare(doc, pack.ocrThreshold) > LOW_CONFIDENCE_SHARE) reasons.add("low_ocr_confidence");
  return {
    checkId: check.id,
    verdict: "needs_human_review",
    verdictLine: VERDICT_LINE.needs_human_review,
    proposed,
    reasons: reasons.list(),
    clauses: lawClauses(pack, check.implements),
    guidance: [],
    evidence: [],
    confirmations: [],
    reason: CHECK_ERROR_TEXT,
  };
}

/** Evaluation of one Check (design.md, steps 1 to 10). Answers are applied in task 8; here no Field is confirmed. */
export function evaluateCheck(
  pack: ValidatedPack,
  check: CheckDecl,
  doc: Document,
  extraction: ExtractionResult,
  answers: Answers,
  runner: CheckRunner,
): CheckResult {
  const threshold = pack.ocrThreshold;
  const outcome = runner.run(check, buildCheckInput(check, doc, extraction, answers));
  if (!outcome.ok) return checkErrorResult(pack, check, doc, null);
  const p = outcome.proposal;
  if (!proposalIsWellFormed(pack, check, p)) return checkErrorResult(pack, check, doc, VERDICTS.has(p.verdict) ? p.verdict : null);

  const confirmed = (_field: FieldId): "yes" | "no" | undefined => undefined;
  const reasons = new Reasons();
  const fieldById = new Map(pack.fields.map((f) => [f.id as string, f]));

  // Steps 2 and 3: the Fields the Check reads.
  for (const id of check.reads) {
    if (confirmed(id) !== undefined) continue;
    const s = extraction[id];
    if (s?.status === "unsure" || (s?.status === "found" && !hasStatedPassage(doc, s))) {
      reasons.add("unsure_field", id);
    } else if (s?.status === "found") {
      const cp = checkPassage(doc, s.passage, threshold);
      if (!cp.ok && cp.cause === "low_ocr_confidence") reasons.add("low_ocr_confidence", id);
    }
  }
  // Step 4.
  if (p.modelJudgment) reasons.add("model_judgment_only");

  // Step 6: every proposed Evidence_Item.
  const evidence: AcceptedEvidence[] = [];
  let acceptedPassages = 0;
  let acceptedAbsences = 0;
  let acceptedNo = 0;
  for (const e of p.evidence) {
    if (e.type === "passage") {
      const cp = checkPassage(doc, e.span, threshold);
      if (cp.ok) {
        evidence.push({ type: "passage", passage: cp.passage });
        acceptedPassages++;
      } else {
        reasons.add(cp.cause === "low_ocr_confidence" ? "low_ocr_confidence" : "missing_or_invalid_evidence");
      }
    } else if (e.type === "absence") {
      const field = fieldById.get(e.field);
      const ca = field === undefined ? ({ ok: false, cause: "not_read" } as const) : checkAbsence(doc, field, extraction[e.field], check.reads, threshold);
      if (ca.ok && field !== undefined) {
        evidence.push({ type: "absence", field: e.field, fieldDescription: field.description });
        acceptedAbsences++;
      } else if (!ca.ok) {
        const code: ReviewCode =
          ca.cause === "absence_contradicted" ? "absence_contradicted" : ca.cause === "low_ocr_confidence" ? "low_ocr_confidence" : "missing_or_invalid_evidence";
        reasons.add(code, e.field);
      }
    } else if (confirmed(e.field) === "no") {
      acceptedNo++;
    } else {
      reasons.add("missing_or_invalid_evidence", e.field);
    }
  }

  // Step 5: Scope_Fields not settled by the Document or a Person_Confirmation.
  const naOnPassage = p.verdict === "not_applicable" && acceptedPassages > 0;
  if (!naOnPassage) {
    for (const id of check.scopeFields) {
      if (confirmed(id) === undefined && !hasStatedPassage(doc, extraction[id])) reasons.add("scope_not_confirmed", id);
    }
  }
  // Step 7.
  if (lowConfidenceShare(doc, threshold) > LOW_CONFIDENCE_SHARE) reasons.add("low_ocr_confidence");

  // Step 8: the verdict rules.
  const namedLaw = p.clauseIds.filter((id) => pack.clauses.some((c) => c.id === id && c.kind === "law"));
  if ((p.verdict === "pass" || p.verdict === "possible_violation") && acceptedPassages + acceptedAbsences === 0) {
    reasons.add("missing_or_invalid_evidence");
  }
  if (p.verdict === "possible_violation" && namedLaw.length === 0) {
    reasons.add(p.clauseIds.length > 0 ? "guidance_only" : "missing_or_invalid_evidence");
  }
  if (p.verdict === "not_applicable" && acceptedPassages + acceptedNo === 0 && !p.evidence.some((e) => e.type === "confirmation")) {
    reasons.add("missing_or_invalid_evidence");
  }
  // A Check that proposes review gets a reason that does not depend on Answers (R6.5, P15).
  if (p.verdict === "needs_human_review") reasons.add("missing_or_invalid_evidence");

  // Steps 9 and 10.
  const verdict: Verdict = reasons.size > 0 ? "needs_human_review" : p.verdict;
  return {
    checkId: check.id,
    verdict,
    verdictLine: VERDICT_LINE[verdict],
    proposed: p.verdict,
    reasons: reasons.list(),
    clauses: lawClauses(pack, p.clauseIds),
    guidance: verdict === "needs_human_review" ? pack.clauses.filter((c) => c.kind === "guidance" && p.clauseIds.includes(c.id) && check.cites.includes(c.id)) : [],
    evidence,
    confirmations: [],
    reason: p.reason,
  };
}

/** R10.1: one result per Check, in the pack's order. */
export function runPack(pack: ValidatedPack, doc: Document, extraction: ExtractionResult, opts: RunOptions): RunResult {
  const errors = checkInputs(pack, doc, extraction, opts);
  if (errors.length > 0) return { ok: false, errors };
  const runner = opts.runner ?? inlineRunner();
  const answers = opts.answers ?? {};
  const results = pack.checks.map((check) => evaluateCheck(pack, check, doc, extraction, answers, runner));
  return { ok: true, report: { packId: pack.id, packVersion: pack.version, origin: doc.origin, mode: opts.mode, results } };
}
