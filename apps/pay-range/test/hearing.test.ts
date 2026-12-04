// Spec 09 R5.3: the hearing's disagreement on the pay-range App (D24, docs/agent-runs/hearing-arbiter-2026-12-04.md),
// as an example test. The fix moves the pass to needs human review, never to possible violation. Synthetic documents.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../../skeleton/browser/check-run.ts";
import type { IsoDate } from "../../../skeleton/src/types.ts";
import { config } from "../src/config.ts";

const docs = (JSON.parse(readFileSync(new URL("../../../docs/hearing/documents.json", import.meta.url), "utf8")) as { documents: { id: string; text: string }[] }).documents;
const state = loadShell(config, "2026-12-04" as IsoDate);
function cards(text: string) {
  const out = runCheckRun(state, text);
  if (out.kind !== "results") throw new Error(out.text);
  return out.screen.sections.flatMap((s) => s.cards);
}

describe("R5.3: the hearing, pay-range", () => {
  it("R5.3 (D24): a range the posting calls last year's pay, after \"Pay range: not shared\", needs human review", () => {
    const text = docs.find((d) => d.id === "D24")!.text;
    const wa = cards(text).find((c) => c.checkId === "wa-pay-range")!;
    expect(wa.verdict).toBe("needs_human_review");
    expect(wa.evidence).toEqual([]);
    expect(wa.reason).toContain("not shared");
  });

  it("R5.3: the same withdrawn range in California gives needs human review too", () => {
    const text = ["[Business name] is hiring a Data Analyst.", "Location: San Francisco, California", "Company size: 250 employees", "Pay range: not disclosed. Last year this role paid $78,000 - $96,000 per year."].join("\n");
    const ca = cards(text).find((c) => c.clauses.some((k) => k.citation.startsWith("Cal. Lab. Code 432.3(c)(3)")))!;
    expect(ca.verdict).toBe("needs_human_review");
  });

  it("R5.3: the pay-range sample keeps its cards", () => {
    const out = runCheckRun(state, config.sampleDocument);
    if (out.kind !== "results") throw new Error(out.text);
    expect(out.screen.summary).toBe("1 possible violation, 1 needs human review, 1 pass, 1 not applicable");
  });
});