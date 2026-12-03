// The four Extraction_Rules (spec 03 design, "Deterministic_Extractor"; R9 to R13). Each takes only
// what the text proves. When a rule cannot decide, the Field is unsure; it is absent only when the
// Absence_Search finds no term (R9.6). This file holds no literal dash or minus character.
import { absenceSearchFindsIn } from "../absence.ts";
import { whiteSpaceTrim } from "../intake/address-policy.ts";
import { passageNumbers } from "../intake/passage-number.ts";
import { findQuotePlaces } from "../intake/quote.ts";
import { fitsShape } from "../intake/value-shapes.ts";
import { normalizeMapped } from "../normalize-map.ts";
import { foldForSearch, normalize } from "../normalize.ts";
import type { Document, FieldDecl, FieldStatus, Span } from "../types.ts";
import { periodAt, type Period } from "./period.ts";
import type { ExtractionRule } from "./plan.ts";
import { stateOf } from "./states.ts";
import type { TextIndex } from "./text-index.ts";

export const UNSURE: FieldStatus = { status: "unsure" };
const ABSENT: FieldStatus = { status: "absent" };

/** R9.6, R13.2: absent only if no Absence_Search_Term is in the text. */
export function absenceOrUnsure(field: FieldDecl, index: TextIndex): FieldStatus {
  return absenceSearchFindsIn(index.folded, field) ? UNSURE : ABSENT;
}

function numbersIn(field: FieldDecl, value: unknown): number[] {
  const v = value as { amount?: number; min?: { amount: number }; max?: { amount: number } };
  if (field.type === "number") return [value as number];
  if (field.type === "money") return [v.amount as number];
  if (field.type === "money_range") return [v.min?.amount as number, v.max?.amount as number];
  return [];
}

/** R9.3 to R9.5: a candidate becomes found only if its Span, shape and numbers all hold. */
export function finish(field: FieldDecl, doc: Document, value: unknown, span: Span): FieldStatus {
  if (span.start >= span.end || span.text !== doc.text.slice(span.start, span.end)) return UNSURE;
  if (!fitsShape(field.type, value)) return UNSURE;
  const numbers = numbersIn(field, value);
  if (numbers.length > 0) {
    const inPassage = passageNumbers(doc.text, span);
    if (!numbers.every((n) => inPassage.includes(n))) return UNSURE;
  }
  return { status: "found", value, passage: span };
}

/** R10. */
function statementRule(field: FieldDecl, rule: Extract<ExtractionRule, { kind: "statement" }>, doc: Document, index: TextIndex): FieldStatus {
  if (index.map === null) return UNSURE;
  let best: { span: Span; form: number } | null = null;
  for (const [i, q] of rule.quoteForms.entries()) {
    const r = findQuotePlaces(doc, q, index.map);
    if (!r.ok) return UNSURE;
    for (const span of r.spans) if (best === null || span.start < best.span.start) best = { span, form: i };
  }
  if (best === null) return absenceOrUnsure(field, index);
  // Spec 07 R5.4 (opposing-counsel D3): a Quote_Form found inside a longer word, such as "general price
  // list" in "GENERAL PRICE LISTING", is not the statement. The Field is unsure, never found.
  if (WORD_CHAR.test(doc.text[best.span.start - 1] ?? "") || WORD_CHAR.test(doc.text[best.span.end] ?? "")) return UNSURE;
  return finish(field, doc, best.span.text, best.span);
}

const WORD_CHAR = /[\p{L}\p{N}]/u;
const QUALIFIER_WORDS = ["fewer", "less", "under", "below", "up to", "about", "around", "approximately", "approx", "nearly", "almost", "over", "more than", "at least", "between"];
const QUALIFIER_CHARS = /[<>~\u2264\u2265]/;

function holdsWholeWord(hay: string, needle: string): boolean {
  for (let k = hay.indexOf(needle); k >= 0; k = hay.indexOf(needle, k + 1)) {
    if (!WORD_CHAR.test(k === 0 ? "" : hay[k - 1]!) && !WORD_CHAR.test(hay[k + needle.length] ?? "")) return true;
  }
  return false;
}

/** R9.7: a count with a comparison word cannot be read as one value. */
export function hasQualifier(s: string): boolean {
  const f = foldForSearch(s);
  return QUALIFIER_CHARS.test(s) || QUALIFIER_WORDS.some((w) => holdsWholeWord(f, w));
}

/** R11.2: the normalized Label this Line starts with, the longest when several do. */
function matchingLabel(line: Span, labels: readonly string[], needsAmount: boolean): string | null {
  const n = normalize(line.text);
  let best: string | null = null;
  for (const nb of labels) {
    if (nb === "" || !n.startsWith(nb)) continue;
    if (WORD_CHAR.test(n[nb.length] ?? "")) continue;
    if (needsAmount && !/\$[0-9]/.test(line.text)) continue;
    if (best === null || nb.length > best.length) best = nb;
  }
  return best;
}

/** R11. */
function labelLineRule(field: FieldDecl, rule: Extract<ExtractionRule, { kind: "label_line" }>, doc: Document, index: TextIndex): FieldStatus {
  if (index.map === null) return UNSURE;
  const labels = rule.labels.map((b) => normalize(b).trim());
  const hits = index.lines.flatMap((line) => {
    const label = matchingLabel(line, labels, rule.needsAmount);
    return label === null ? [] : [{ line, label }];
  });
  if (hits.length === 0) return absenceOrUnsure(field, index);
  if (hits.length > 1) return UNSURE;
  const { line, label } = hits[0]!;
  const m = normalizeMapped(line.text);
  if (m === null) return UNSURE;
  const after = line.start + m.to[label.length - 1]!;
  const rest = doc.text.slice(after, line.end);
  if (field.type === "text") return finish(field, doc, line.text, line);
  if (field.type === "number") {
    const ns = passageNumbers(doc.text, { start: after, end: line.end, text: rest });
    if (ns.length !== 1 || hasQualifier(rest)) return UNSURE;
    return finish(field, doc, ns[0], line);
  }
  if (field.type === "location") {
    let t = whiteSpaceTrim(rest);
    if (t.startsWith(":")) t = whiteSpaceTrim(t.slice(1));
    const state = stateOf(t);
    return finish(field, doc, state === undefined ? { text: t } : { text: t, state }, line);
  }
  return UNSURE;
}

const RUN = String.raw`[0-9](?:[0-9.,]*[0-9])?`;
/** A Range_Candidate (R12.2). The letters after the first amount let "$85k-$120k" form a candidate, so R12.3 sees it. */
export const RANGE_CANDIDATE = new RegExp(
  String.raw`(?<!\p{L})\$(${RUN})\p{L}*\p{White_Space}*(?:-|\u2013|\u2014|[Tt][Oo])\p{White_Space}*\$?(${RUN})`,
  "dgu",
);
const SHAPE = /^[0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?$/;
const LETTER = /\p{L}/u;

interface RangeCandidate {
  readonly min: number;
  readonly max: number;
  readonly period: Period | undefined;
  readonly span: Span;
  readonly letterAfter: boolean;
}

export function rangeCandidates(text: string): RangeCandidate[] {
  const out: RangeCandidate[] = [];
  for (const m of text.matchAll(RANGE_CANDIDATE)) {
    const r1 = m[1]!;
    const r2 = m[2]!;
    if (!SHAPE.test(r1) || !SHAPE.test(r2)) continue;
    const e1 = m.indices![1]![1];
    const e2 = m.indices![2]![1];
    const letterAfter = LETTER.test(text[e1] ?? "") || LETTER.test(text[e2] ?? "");
    const p = letterAfter ? null : periodAt(text, e2);
    const start = m.index;
    const end = p === null ? e2 : p.end;
    out.push({
      min: Number(r1.replaceAll(",", "")),
      max: Number(r2.replaceAll(",", "")),
      period: p?.period,
      span: { start, end, text: text.slice(start, end) },
      letterAfter,
    });
  }
  return out;
}

/** R12. */
function payRangeRule(field: FieldDecl, doc: Document, index: TextIndex): FieldStatus {
  const cs = rangeCandidates(doc.text);
  if (cs.length === 0) return absenceOrUnsure(field, index);
  if (cs.some((c) => c.letterAfter)) return UNSURE;
  const first = cs[0]!;
  if (cs.some((c) => c.min !== first.min || c.max !== first.max || c.period !== first.period)) return UNSURE;
  const value = {
    min: { amount: first.min, currency: "USD" },
    max: { amount: first.max, currency: "USD" },
    ...(first.period === undefined ? {} : { period: first.period }),
  };
  return finish(field, doc, value, first.span);
}

export function applyRule(rule: ExtractionRule, field: FieldDecl, doc: Document, index: TextIndex): FieldStatus {
  switch (rule.kind) {
    case "statement":
      return field.type === "text" ? statementRule(field, rule, doc, index) : UNSURE;
    case "label_line":
      return labelLineRule(field, rule, doc, index);
    case "pay_range":
      return field.type === "money_range" ? payRangeRule(field, doc, index) : UNSURE;
    case "search_only":
      return absenceOrUnsure(field, index);
  }
}