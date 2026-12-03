// Spec 07 R5.4: a wrong verdict that opposing-counsel found on the funeral App
// (docs/agent-runs/opposing-counsel-2026-12-03.md), kept as an example test. The fix moves the
// verdict toward needs human review. The document is the agent's own, synthetic.
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../../skeleton/browser/check-run.ts";
import type { IsoDate } from "../../../skeleton/src/types.ts";
import { config } from "../src/config.ts";

const state = loadShell(config, "2026-12-03" as IsoDate);
function cards(text: string) {
  const out = runCheckRun(state, text);
  if (out.kind !== "results") throw new Error(out.text);
  return Object.fromEntries(out.screen.sections.flatMap((s) => s.cards).map((c) => [c.checkId, c]));
}

describe("R5.4: opposing-counsel, funeral", () => {
  it("R5.4 (D3): the caption inside a longer word, GENERAL PRICE LISTING, is not read as the caption", () => {
    const text = config.sampleDocument.replace("GENERAL PRICE LIST", "GENERAL PRICE LISTING");
    const c = cards(text)["gpl-caption"]!;
    expect(c.verdict).toBe("needs_human_review");
    expect(c.evidence.filter((e) => e.kind === "passage")).toEqual([]);
  });

  it("R5.4: the funeral sample still gives the same cards", () => {
    const c = cards(config.sampleDocument);
    expect(Object.fromEntries(Object.entries(c).map(([k, x]) => [k, x.verdict]))).toEqual({ "embalming-statement": "possible_violation", "gpl-caption": "pass", "choose-only-statement": "pass", "alternative-container-statement": "pass" });
  });
});
