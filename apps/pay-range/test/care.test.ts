// Spec 08 R6.4, R6.5 and R11: the pay-range Care_Rule on opposing-counsel's recorded wrong pass D24
// (docs/agent-runs/opposing-counsel-2026-12-03.md), the questions to ask and the pay bar.
//
// | Requirement | Test |
// |---|---|
// | R6.4, R6.5 | "R6.5: D24 ..." |
// | R11.1 | "R11.1: what to ask" |
// | R11.3 | "R11.3: the pay bar" |
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../../skeleton/browser/check-run.ts";
import type { ResultsScreen } from "../../../skeleton/browser/cards.ts";
import { payAmounts, renderPayBar } from "../../../skeleton/browser/render.ts";
import type { IsoDate } from "../../../skeleton/src/types.ts";
import { config } from "../src/config.ts";

const state = loadShell(config, "2026-12-03" as IsoDate);
function check(text: string): ResultsScreen {
  const out = runCheckRun(state, text);
  if (out.kind !== "results") throw new Error(out.text);
  return out.screen;
}
const card = (s: ResultsScreen, id: string) => s.sections.flatMap((x) => x.cards).find((c) => c.checkId === id)!;

const D24 = [
  "[Business name] is hiring a Data Analyst.",
  "Location: Seattle, Washington",
  "Company size: 250 employees",
  "Pay range: not shared. Last year this role paid $78,000 - $96,000 per year.",
  "Benefits: health insurance, 401(k) and 12 days paid leave.",
  "Send your application through [Application link].",
].join("\n");

describe("Pay-range Care_Rule and module", () => {
  // Changed in spec 09 R5.3: after the hearing of Dec 4, 2026, D24 needs human review with the words as its reason.
  it("R6.5, spec 09 R5.3: D24: the Washington pay card needs human review, and the Headline is not the pass tone", () => {
    const s = check(D24);
    const c = card(s, "wa-pay-range");
    expect(c.verdict).toBe("needs_human_review");
    expect(c.reason).toContain("not shared");
    expect(s.headline.tone).not.toBe("pass");
  });

  it("R6.2: the sample keeps its verdicts and gets no Care_Note", () => {
    const s = check(config.sampleDocument);
    expect(s.summary).toBe("1 possible violation, 1 needs human review, 1 pass, 1 not applicable");
    for (const c of s.sections.flatMap((x) => x.cards)) expect(c.care, c.checkId).toBeNull();
  });

  it("R11.1: what to ask: one line per card that needs something, in card order, with no quote", () => {
    const s = check(config.sampleDocument);
    expect(s.module?.kind).toBe("ask");
    expect(s.module?.lines.map((l) => l.text)).toEqual([
      "Can you describe all of the benefits and other pay that come with this job?",
      "Does this job report to a site in New York State, and what is its pay range?",
    ]);
    for (const l of s.module!.lines) expect(l.quote).toBeNull();
  });

  it("R11.3: the pay bar reads the first 2 amounts and draws them on a scale from $0", () => {
    expect(payAmounts("$78,000 - $96,000 per year")).toEqual([78000, 96000]);
    expect(payAmounts("$40.50 to $55 per hour")).toEqual([40.5, 55]);
    expect(payAmounts("$96,000 - $78,000")).toBeNull();
    expect(payAmounts("$85k")).toBeNull();
    const [bar] = renderPayBar("$78,000 - $96,000 per year");
    const json = JSON.stringify(bar);
    expect(json).toContain('"data-left":"65"');
    expect(json).toContain('"data-width":"15"');
    expect(json).toContain("The top of the range is 23% above the bottom.");
    expect(json).toContain("$78,000");
    expect(renderPayBar("no amounts")).toEqual([]);
  });
});
