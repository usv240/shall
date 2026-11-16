// Pack_Validator. See design.md, "Pack_Validator". Never throws; collects every failure (R1.3).
import { CLAUSE_ID_PATTERN, type CheckId, type Clause, type ClauseId, type IsoDate, type RulePack, type ValidatedPack } from "./types.ts";
import { containsForbiddenWord } from "./words.ts";

export type ValidationCode =
  | "missing_member"
  | "duplicate_id"
  | "ocr_threshold_range"
  | "bad_clause_id"
  | "empty_citation"
  | "empty_quoted_text"
  | "bad_retrieval_date"
  | "future_retrieval_date"
  | "source_path_not_txt"
  | "no_absence_terms"
  | "law_clause_unimplemented"
  | "guidance_clause_uncited"
  | "check_implements_none"
  | "check_implements_guidance"
  | "check_cites_law"
  | "unknown_clause"
  | "unknown_field"
  | "scope_field_not_read"
  | "remedy_unknown_clause"
  | "remedy_guidance_clause"
  | "remedy_unknown_field"
  | "confirm_incomplete"
  | "confirm_on_non_scope_field"
  | "forbidden_word";

export interface ValidationFailure {
  readonly code: ValidationCode;
  readonly item: string;
  readonly message: string;
}

export interface TraceTable {
  readonly clauseToChecks: Readonly<Record<string, readonly CheckId[]>>;
  readonly checkToClauses: Readonly<Record<string, readonly ClauseId[]>>;
}

export type ValidationResult =
  | { readonly ok: true; readonly pack: ValidatedPack; readonly trace: TraceTable }
  | { readonly ok: false; readonly failures: readonly ValidationFailure[] };

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isCalendarDate(s: unknown): s is IsoDate {
  if (typeof s !== "string") return false;
  const m = ISO_DATE.exec(s);
  if (m === null) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

const blank = (s: unknown) => typeof s !== "string" || s.trim() === "";
const list = <T>(v: readonly T[] | undefined): readonly T[] => (Array.isArray(v) ? v : []);

export function validatePack(pack: RulePack, today: IsoDate): ValidationResult {
  const failures: ValidationFailure[] = [];
  const fail = (code: ValidationCode, item: string, message: string) => failures.push({ code, item, message });

  for (const key of ["id", "name", "jurisdiction", "version", "specPath"] as const) {
    if (blank(pack[key])) fail("missing_member", key, `pack ${key} is empty`);
  }
  for (const key of ["clauses", "fields", "checks", "remedies"] as const) {
    if (!Array.isArray(pack[key]) || pack[key].length === 0) fail("missing_member", key, `pack ${key} is empty`);
  }
  if (typeof pack.ocrThreshold !== "number" || !Number.isFinite(pack.ocrThreshold) || pack.ocrThreshold < 0 || pack.ocrThreshold > 100) {
    fail("ocr_threshold_range", "ocrThreshold", "OCR threshold must be between 0 and 100");
  }

  const clauses = list(pack.clauses);
  const fields = list(pack.fields);
  const checks = list(pack.checks);
  const remedies = list(pack.remedies);

  for (const [kind, ids] of [
    ["clause", clauses.map((c) => c.id as string)],
    ["field", fields.map((f) => f.id as string)],
    ["check", checks.map((c) => c.id as string)],
    ["remedy", remedies.map((r) => r.id as string)],
  ] as const) {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) fail("duplicate_id", id, `two ${kind}s share this id`);
      seen.add(id);
    }
  }

  const clauseById = new Map<string, Clause>(clauses.map((c) => [c.id as string, c]));
  const fieldIds = new Set(fields.map((f) => f.id as string));

  for (const c of clauses) {
    const id = c.id as string;
    if (typeof id !== "string" || !CLAUSE_ID_PATTERN.test(id)) fail("bad_clause_id", String(id), "clause id is not a valid Clause_Id");
    if (blank(c.citation)) fail("empty_citation", id, "clause citation is empty");
    if (blank(c.quotedText)) fail("empty_quoted_text", id, "clause quoted text is empty");
    if (!isCalendarDate(c.retrievalDate)) fail("bad_retrieval_date", id, "retrieval date is not a calendar date");
    else if (c.retrievalDate > today) fail("future_retrieval_date", id, "retrieval date is later than today");
    if (typeof c.sourcePath !== "string" || !c.sourcePath.endsWith(".txt")) fail("source_path_not_txt", id, "source path must be a .txt file");
  }

  for (const f of fields) {
    const terms = Array.isArray(f.absenceSearchTerms) ? f.absenceSearchTerms : [];
    if (terms.length === 0 || terms.some(blank)) fail("no_absence_terms", f.id, "field needs one or more non-blank absence search terms");
  }

  const implemented = new Map<string, CheckId[]>();
  const cited = new Map<string, CheckId[]>();
  const scopeFieldIds = new Set<string>();
  const checkToClauses: Record<string, ClauseId[]> = {};

  for (const ch of checks) {
    const impl = list(ch.implements);
    const cites = list(ch.cites);
    const reads = list(ch.reads);
    const scope = list(ch.scopeFields);
    if (impl.length === 0) fail("check_implements_none", ch.id, "check implements no clause");
    for (const id of impl) {
      const c = clauseById.get(id);
      if (c === undefined) fail("unknown_clause", ch.id, `check implements undeclared clause ${id}`);
      else if (c.kind === "guidance") fail("check_implements_guidance", ch.id, `check implements guidance clause ${id}`);
      else implemented.set(id, [...(implemented.get(id) ?? []), ch.id]);
    }
    for (const id of cites) {
      const c = clauseById.get(id);
      if (c === undefined) fail("unknown_clause", ch.id, `check cites undeclared clause ${id}`);
      else if (c.kind === "law") fail("check_cites_law", ch.id, `check cites law clause ${id}; law clauses are implemented, not cited`);
      else cited.set(id, [...(cited.get(id) ?? []), ch.id]);
    }
    for (const id of reads) if (!fieldIds.has(id)) fail("unknown_field", ch.id, `check reads undeclared field ${id}`);
    for (const id of scope) {
      if (!fieldIds.has(id)) fail("unknown_field", ch.id, `check scopes on undeclared field ${id}`);
      else if (!reads.includes(id)) fail("scope_field_not_read", ch.id, `scope field ${id} is not in reads`);
      scopeFieldIds.add(id);
    }
    checkToClauses[ch.id] = [...impl, ...cites];
  }

  for (const c of clauses) {
    if (c.kind === "law" && !implemented.has(c.id)) fail("law_clause_unimplemented", c.id, "no check implements this law clause");
    if (c.kind === "guidance" && !cited.has(c.id)) fail("guidance_clause_uncited", c.id, "no check cites this guidance clause");
  }

  for (const r of remedies) {
    for (const id of list(r.reliesOn)) {
      const c = clauseById.get(id);
      if (c === undefined) fail("remedy_unknown_clause", r.id, `remedy relies on undeclared clause ${id}`);
      else if (c.kind === "guidance") fail("remedy_guidance_clause", r.id, `remedy relies on guidance clause ${id}`);
    }
    for (const p of list(r.prefills)) {
      if (p.from === "field" && !fieldIds.has(p.field)) fail("remedy_unknown_field", r.id, `remedy pre-fills undeclared field ${p.field}`);
    }
  }

  for (const f of fields) {
    if (f.confirm === undefined) continue;
    if (blank(f.confirm.question) || blank(f.confirm.yesStatement) || blank(f.confirm.noStatement)) {
      fail("confirm_incomplete", f.id, "a confirmable field needs a question and both statements");
    }
    if (!scopeFieldIds.has(f.id)) fail("confirm_on_non_scope_field", f.id, "only a Scope_Field can be confirmable");
  }

  // R9.5: pack-written texts hold no forbidden word. Quoted_Text is law and is never checked.
  const forbidden = (item: string, text: unknown) => {
    if (typeof text === "string" && containsForbiddenWord(text)) {
      fail("forbidden_word", item, `text holds a forbidden word: "${text}"`);
    }
  };
  forbidden("pack.name", pack.name);
  for (const f of fields) {
    forbidden(`${f.id}.description`, f.description);
    if (f.confirm !== undefined && f.confirm !== null) {
      forbidden(`${f.id}.confirm.question`, f.confirm.question);
      forbidden(`${f.id}.confirm.yesStatement`, f.confirm.yesStatement);
      forbidden(`${f.id}.confirm.noStatement`, f.confirm.noStatement);
    }
  }
  for (const c of clauses) forbidden(`${c.id}.citation`, c.citation);
  for (const r of remedies) forbidden(`${r.id}.recipient`, r.recipient);

  if (failures.length > 0) return { ok: false, failures };

  const clauseToChecks: Record<string, CheckId[]> = {};
  for (const c of clauses) clauseToChecks[c.id] = [...(implemented.get(c.id) ?? []), ...(cited.get(c.id) ?? [])];
  return { ok: true, pack: pack as ValidatedPack, trace: { clauseToChecks, checkToClauses } };
}
