// Runs one pay-range pack on a document built from lines, the same way the Shell does.
import { buildCard, type VerdictCardView } from "../../../skeleton/browser/cards.ts";
import { runPack } from "../../../skeleton/src/engine.ts";
import { extractFields } from "../../../skeleton/src/extract/extract.ts";
import type { ExtractionPlan } from "../../../skeleton/src/extract/plan.ts";
import type { CheckResult, Document, IsoDate, RulePack } from "../../../skeleton/src/types.ts";
import { validatePack } from "../../../skeleton/src/validator.ts";

export function runner(raw: RulePack, plan: ExtractionPlan) {
  const v = validatePack(raw, "2026-12-01" as IsoDate);
  if (!v.ok) throw new Error(JSON.stringify(v.failures));
  const pack = v.pack;
  return (lines: string[]): Map<string, { result: CheckResult; card: VerdictCardView }> => {
    const text = lines.join("\n");
    const doc: Document = { origin: "pasted_text", text };
    const r = runPack(pack, doc, extractFields(doc, pack, plan), { mode: "person" });
    if (!r.ok) throw new Error("input errors");
    return new Map(r.report.results.map((x) => [x.checkId, { result: x, card: buildCard(x, pack, text) }]));
  };
}