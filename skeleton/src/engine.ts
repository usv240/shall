// Check_Engine. See design.md, "Check_Engine".
import { checkAbsence, lowConfidenceShare } from "./absence.ts";
import { checkPassage } from "./evidence.ts";
import { CHECK_ERROR_TEXT, VERDICT_LINE, VERDICT_LINE_CONFIRMED, notApplicableBecauseYouSaid } from "./reasons.ts";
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
  type UsedConfirmation,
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

/** Fixed event names. A run that completes logs `run_pack`; a run rejected for its input logs `run_pack_rejected`. */
export type EngineEvent = "run_pack" | "run_pack_rejected";

/** R10.5: counts, timings and fixed names only. Never Document text, OCR_Words, Field values, passages, Answers or error messages. */
export interface CountLogger {
  log(event: { readonly name: EngineEvent; readonly checks: number; readonly verdicts: Readonly<Record<Verdict, number>>; readonly ms: number }): void;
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

/** R12.7: the Askable_Fields whose Scope_Questions may be offered, in pack order. None in a Headline_Scan. */
export function askableFields(pack: ValidatedPack, doc: Document, extraction: ExtractionResult, mode: RunMode): readonly FieldDecl[] {
  if (mode === "headline_scan") return [];
  return pack.fields.filter((f) => isAskable(pack, f, doc, extraction));
}

/** R12.3, R12.4: the yes or no Answer for a Field, or undefined for "I don't know" and no Answer. */
function personAnswer(answers: Answers, id: string): "yes" | "no" | undefined {
  const a = Object.hasOwn(answers, id) ? answers[id] : undefined;
  return a === "yes" || a === "no" ? a : undefined;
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

/**
 * R3.5: only the Fields the Check reads. A found Field without a stated passage reaches the Check as unsure (R3.4).
 * R12.3: a yes or no Answer replaces its Field. Answers are checked as input first (R12.2), so only Askable_Fields have one.
 */
export function buildCheckInput(check: CheckDecl, doc: Document, extraction: ExtractionResult, answers: Answers): CheckInput {
  const fields: Record<string, CheckFieldValue> = {};
  for (const id of check.reads) {
    const answer = personAnswer(answers, id);
    if (answer !== undefined) {
      fields[id] = { status: "confirmed", answer };
      continue;
    }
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

/** Step 10: every Person_Confirmation for a Field this Check reads (R5.5, R12.5), in read order. */
function usedConfirmations(pack: ValidatedPack, check: CheckDecl, doc: Document, extraction: ExtractionResult, answers: Answers): UsedConfirmation[] {
  const out: UsedConfirmation[] = [];
  for (const id of check.reads) {
    const decl = pack.fields.find((f) => f.id === id);
    const confirm = decl?.confirm;
    if (decl === undefined || confirm === undefined || !isAskable(pack, decl, doc, extraction)) continue;
    const answer = personAnswer(answers, id);
    if (answer !== undefined) out.push({ field: id, answer, statement: answer === "yes" ? confirm.yesStatement : confirm.noStatement });
  }
  return out;
}

function checkErrorResult(
  pack: ValidatedPack,
  check: CheckDecl,
  doc: Document,
  extraction: ExtractionResult,
  answers: Answers,
  proposed: Verdict | null,
): CheckResult {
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
    confirmations: usedConfirmations(pack, check, doc, extraction, answers),
    reason: CHECK_ERROR_TEXT,
  };
}

/** Evaluation of one Check (design.md, steps 1 to 10), with Person_Confirmations applied. */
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
  if (!outcome.ok) return checkErrorResult(pack, check, doc, extraction, answers, null);
  const p = outcome.proposal;
  if (!proposalIsWellFormed(pack, check, p)) return checkErrorResult(pack, check, doc, extraction, answers, VERDICTS.has(p.verdict) ? p.verdict : null);

  const fieldById = new Map(pack.fields.map((f) => [f.id as string, f]));
  // A Person_Confirmation: a yes or no for an Askable_Field (R12.3). "I don't know" and no Answer are the same (R12.4).
  const confirmed = (field: FieldId): "yes" | "no" | undefined => {
    const decl = fieldById.get(field);
    return decl !== undefined && isAskable(pack, decl, doc, extraction) ? personAnswer(answers, field) : undefined;
  };
  const reasons = new Reasons();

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
  let noStatement: string | undefined;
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
      noStatement ??= fieldById.get(e.field)?.confirm?.noStatement;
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
  const confirmations = usedConfirmations(pack, check, doc, extraction, answers);
  let verdictLine = VERDICT_LINE[verdict];
  if (verdict === "possible_violation" && confirmations.length > 0) verdictLine = VERDICT_LINE_CONFIRMED;
  else if (verdict === "not_applicable" && noStatement !== undefined) verdictLine = notApplicableBecauseYouSaid(noStatement);
  return {
    checkId: check.id,
    verdict,
    verdictLine,
    proposed: p.verdict,
    reasons: reasons.list(),
    clauses: lawClauses(pack, p.clauseIds),
    guidance: verdict === "needs_human_review" ? pack.clauses.filter((c) => c.kind === "guidance" && p.clauseIds.includes(c.id) && check.cites.includes(c.id)) : [],
    evidence,
    confirmations,
    reason: p.reason,
  };
}

/** R10.1: one result per Check, in the pack's order. */
export function runPack(pack: ValidatedPack, doc: Document, extraction: ExtractionResult, opts: RunOptions): RunResult {
  const started = performance.now();
  const errors = checkInputs(pack, doc, extraction, opts);
  if (errors.length > 0) {
    logCounts(opts.logger, "run_pack_rejected", [], started);
    return { ok: false, errors };
  }
  const runner = opts.runner ?? inlineRunner();
  const answers = opts.answers ?? {};
  const results = pack.checks.map((check) => evaluateCheck(pack, check, doc, extraction, answers, runner));
  // Timing goes to the logger only, never into the Report (R10.2).
  logCounts(opts.logger, "run_pack", results, started);
  return { ok: true, report: { packId: pack.id, packVersion: pack.version, origin: doc.origin, mode: opts.mode, results } };
}

/** R10.5: builds the event from verdict counts and elapsed time only. A logger that throws never changes the run's outcome. */
function logCounts(logger: CountLogger | undefined, name: EngineEvent, results: readonly CheckResult[], started: number): void {
  if (logger === undefined) return;
  const verdicts: Record<Verdict, number> = { pass: 0, possible_violation: 0, needs_human_review: 0, not_applicable: 0 };
  for (const r of results) verdicts[r.verdict]++;
  const elapsed = performance.now() - started;
  const ms = Number.isFinite(elapsed) && elapsed >= 0 ? elapsed : 0;
  try {
    logger.log({ name, checks: results.length, verdicts, ms });
  } catch {
    // Ignored on purpose: logging is not part of the result.
  }
}
