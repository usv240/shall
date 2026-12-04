// Spec 09 R5.4: "Why this needs a person" on the needs human review card of an App's own sample, with the 2 sides
// the hearing's arbiter wrote (docs/agent-runs/hearing-arbiter-2026-12-04.md). Never on pasted text.
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../../skeleton/browser/check-run.ts";
import { renderResults } from "../../../skeleton/browser/render.ts";
import { toHtml } from "../../../skeleton/browser/view.ts";
import type { IsoDate } from "../../../skeleton/src/types.ts";
import { config } from "../src/config.ts";

const state = loadShell(config, "2026-12-04" as IsoDate);
const screen = (text: string) => {
  const out = runCheckRun(state, text);
  if (out.kind !== "results") throw new Error(out.text);
  return out.screen;
};

describe("R5.4: Why this needs a person", () => {
  it("R5.4: the sample's needs human review card has the 2 sides, and no other card has any", () => {
    const cards = screen(config.sampleDocument).sections.flatMap((s) => s.cards);
    const ny = cards.find((c) => c.checkId === "ny-compensation")!;
    expect(ny.verdict).toBe("needs_human_review");
    expect(ny.whyPerson).toEqual({
      businessLabel: "For the employer:",
      forYou: "the post shows a pay range, but it does not say whether this Seattle job reports to a boss or an office in New York.",
      forBusiness: "the post says the job is in Seattle, and the New York rule only covers a job outside the state if it reports to someone or somewhere in New York.",
    });
    // Judge round 3: the 2 sides take the place of the generic reason lines.
    expect(ny.reviewLines).toEqual([]);
    for (const c of cards.filter((x) => x !== ny)) expect(c.whyPerson, c.checkId).toBeNull();
  });

  it("R5.4: the same card on pasted text that is not the sample has no panel", () => {
    const cards = screen(config.sampleDocument.replace("Data Analyst", "Data Engineer")).sections.flatMap((s) => s.cards);
    expect(cards.find((c) => c.checkId === "ny-compensation")!.whyPerson).toBeNull();
  });

  it("R5.4: the page shows the panel under its heading, with both sides", () => {
    const html = toHtml(renderResults(runCheckRun(state, config.sampleDocument)));
    expect(html).toContain("Why this needs a person");
    expect(html).toContain("For you:");
    expect(html).toContain("For the employer:");
  });
});