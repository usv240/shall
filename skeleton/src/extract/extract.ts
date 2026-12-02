// The Deterministic_Extractor (spec 03 design, "Deterministic_Extractor"). Pure: no model, no clock,
// no randomness, no I/O (R9.8, R9.9).
import type { Document, ExtractionResult, FieldStatus, RulePack } from "../types.ts";
import type { ExtractionPlan } from "./plan.ts";
import { applyRule, UNSURE } from "./rules.ts";
import { indexText, type TextIndex } from "./text-index.ts";

/** One status for every declared Field and no other key (R9.1). */
export function extractFields(doc: Document, pack: RulePack, plan: ExtractionPlan, index: TextIndex = indexText(doc.text)): ExtractionResult {
  const idx = index.text === doc.text ? index : indexText(doc.text);
  const out: Record<string, FieldStatus> = {};
  for (const field of pack.fields) {
    const rule = Object.hasOwn(plan.rules, field.id) ? plan.rules[field.id] : undefined;
    out[field.id] = rule === undefined ? UNSURE : applyRule(rule, field, doc, idx);
  }
  return out;
}