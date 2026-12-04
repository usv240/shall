// Spec 09 R5.3: each case where the hearing's arbiter disagreed with the checker
// (docs/agent-runs/hearing-arbiter-2026-12-04.md) is an example test here. Every fix moves a pass toward needs
// human review, never to possible violation, even where the arbiter ruled possible violation (legal.md: never
// upgrade a doubt). The documents are opposing-counsel's own, synthetic, read from docs/hearing/documents.json.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../../skeleton/browser/check-run.ts";
import type { IsoDate } from "../../../skeleton/src/types.ts";
import { config } from "../src/config.ts";

interface HearingDoc {
  readonly id: string;
  readonly app: string;
  readonly checkId: string;
  readonly text: string;
}
const docs = (JSON.parse(readFileSync(new URL("../../../docs/hearing/documents.json", import.meta.url), "utf8")) as { documents: HearingDoc[] }).documents;
const doc = (id: string) => docs.find((d) => d.id === id)!;
const state = loadShell(config, "2026-12-04" as IsoDate);
function card(text: string, checkId: string) {
  const out = runCheckRun(state, text);
  if (out.kind !== "results") throw new Error(out.text);
  return out.screen.sections.flatMap((s) => s.cards).find((c) => c.checkId === checkId)!;
}

describe("R5.3: the hearing, funeral", () => {
  for (const [id, why] of [
    ["D1", "the embalming statement sits in a footnote, far from the embalming price"],
    ["D4", "the words general price list sit inside a sentence that says this is not the general price list"],
    ["D9", "the choose-only statement comes after the prices"],
    ["D10", "the list says it does not arrange direct cremations"],
    ["D11", "the list of containers is blank"],
    ["D12", "the words general price list sit inside a sentence under the heading PRICES"],
  ] as const) {
    it(`R5.3 (${id}): ${why}, so the card needs human review`, () => {
      const d = doc(id);
      const c = card(d.text, d.checkId);
      expect(c.verdict).toBe("needs_human_review");
      expect(c.reason).not.toBe("");
    });
  }

  it("R5.3 (D7): the arbiter agreed with pass, and the card stays pass with its Care_Note", () => {
    const d = doc("D7");
    const c = card(d.text, d.checkId);
    expect(c.verdict).toBe("pass");
    expect(c.care).toBe("The words right after the statement may change what it means. Read them yourself.");
  });

  it("R5.3: the funeral sample still gives 1 possible violation and 3 pass, and the placeholder container list keeps its Care_Note", () => {
    const out = runCheckRun(state, config.sampleDocument);
    if (out.kind !== "results") throw new Error(out.text);
    expect(out.screen.summary).toBe("1 possible violation, 3 pass");
    expect(card(config.sampleDocument, "alternative-container-statement").care).toBe("The list of containers after the statement is blank or a placeholder. Ask which containers the funeral home offers.");
  });
});
