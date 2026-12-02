// The Extraction_Plan (spec 03 design, "Extraction plan"). It sits beside a Rule_Pack and is not
// part of spec 01's pack format (D1).
import { whiteSpaceTrim } from "../intake/address-policy.ts";
import { foldForSearch } from "../normalize.ts";
import type { FieldType, RulePack } from "../types.ts";

export type ExtractionRule =
  | { readonly kind: "statement"; readonly quoteForms: readonly [string, ...string[]] }
  | { readonly kind: "label_line"; readonly labels: readonly [string, ...string[]]; readonly needsAmount: boolean }
  | { readonly kind: "pay_range" }
  | { readonly kind: "search_only" };

export interface ExtractionPlan {
  /** Equals RulePack.id. */
  readonly packId: string;
  /** Keyed by FieldId. */
  readonly rules: Readonly<Record<string, ExtractionRule>>;
}

/** R9.2, R10.1, R11.1, R12.1, R13.1. */
export const RULE_TYPES: Readonly<Record<ExtractionRule["kind"], readonly FieldType[] | "any">> = {
  statement: ["text"],
  label_line: ["text", "number", "location"],
  pay_range: ["money_range"],
  search_only: "any",
};

/** The Unrelated_Alphabet without U+0020 (P3). */
export const UNRELATED_CHARACTER = /[#*~^|=_]/;

export type PlanProblemCode =
  | "plan_pack_mismatch"
  | "rule_missing"
  | "rule_extra"
  | "rule_type_unsupported"
  | "empty_quote_form"
  | "empty_label"
  | "quote_form_not_searched"
  | "unrelated_character";

export interface PlanProblem {
  readonly code: PlanProblemCode;
  readonly field?: string;
}

const words = (s: string) => foldForSearch(s).split(" ").filter((w) => w !== "");

/** R10.5: some Absence_Search_Term of 3 or more words appears in the Quote_Form as whole words. */
function isSearched(quoteForm: string, terms: readonly string[]): boolean {
  const q = ` ${foldForSearch(quoteForm)} `;
  return terms.some((t) => words(t).length >= 3 && q.includes(` ${foldForSearch(t)} `));
}

/** Pure. An empty list means the plan fits its pack. */
export function checkExtractionPlan(pack: RulePack, plan: ExtractionPlan): readonly PlanProblem[] {
  const out: PlanProblem[] = [];
  if (plan.packId !== pack.id) out.push({ code: "plan_pack_mismatch" });
  const declared = new Set(pack.fields.map((f) => f.id as string));
  for (const key of Object.keys(plan.rules)) if (!declared.has(key)) out.push({ code: "rule_extra", field: key });
  for (const f of pack.fields) {
    for (const t of f.absenceSearchTerms) if (UNRELATED_CHARACTER.test(t)) out.push({ code: "unrelated_character", field: f.id });
    const rule = Object.hasOwn(plan.rules, f.id) ? plan.rules[f.id] : undefined;
    if (rule === undefined) {
      out.push({ code: "rule_missing", field: f.id });
      continue;
    }
    const types = RULE_TYPES[rule.kind];
    if (types !== "any" && !types.includes(f.type)) out.push({ code: "rule_type_unsupported", field: f.id });
    if (rule.kind === "statement") {
      for (const q of rule.quoteForms) {
        if (whiteSpaceTrim(q) === "") out.push({ code: "empty_quote_form", field: f.id });
        else if (!isSearched(q, f.absenceSearchTerms)) out.push({ code: "quote_form_not_searched", field: f.id });
        if (UNRELATED_CHARACTER.test(q)) out.push({ code: "unrelated_character", field: f.id });
      }
    }
    if (rule.kind === "label_line") {
      for (const b of rule.labels) {
        if (whiteSpaceTrim(b) === "") out.push({ code: "empty_label", field: f.id });
        if (UNRELATED_CHARACTER.test(b)) out.push({ code: "unrelated_character", field: f.id });
      }
    }
  }
  return out;
}