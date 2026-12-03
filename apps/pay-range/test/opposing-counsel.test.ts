// Spec 07 R5.4: wrong verdicts that opposing-counsel found on the pay-range App
// (docs/agent-runs/opposing-counsel-2026-12-03.md), kept as example tests. Each fix moves the verdict
// toward needs human review. The documents are the agent's own, synthetic.
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../../skeleton/browser/check-run.ts";
import type { IsoDate } from "../../../skeleton/src/types.ts";
import { config } from "../src/config.ts";

const state = loadShell(config, "2026-12-03" as IsoDate);
function verdicts(lines: string[]): Record<string, { verdict: string; reason: string }> {
  const out = runCheckRun(state, lines.join("\n"));
  if (out.kind !== "results") throw new Error(out.text);
  return Object.fromEntries(out.screen.sections.flatMap((s) => s.cards).map((c) => [c.checkId, { verdict: c.verdict, reason: c.reason }]));
}
const HEAD = "[Business name] is hiring a Data Analyst.";
const SIZE = "Company size: 250 employees";
const BENEFITS = "Benefits: health insurance, 401(k) and 12 days paid leave.";
const APPLY = "Send your application through [Application link].";

describe("R5.4: opposing-counsel, pay-range", () => {
  it("R5.4 (D23): a remote job that reports to an office in New York is not shown to be outside Washington or California", () => {
    const v = verdicts([HEAD, "", "Location: Remote. You will report to our office in New York, New York.", SIZE, "", BENEFITS, "", APPLY]);
    expect(v["wa-pay-range"]).toEqual({ verdict: "needs_human_review", reason: "The text does not show whether the job is in Washington." });
    expect(v["wa-benefits"]!.verdict).toBe("needs_human_review");
    expect(v["pay-scale-in-posting"]!.verdict).toBe("needs_human_review");
    expect(v["ny-compensation"]!.verdict).toBe("possible_violation");
  });

  it("R5.4 (D16): pay written in words is not reported as no pay range found", () => {
    const v = verdicts([HEAD, "", "Location: Seattle, Washington", SIZE, "", "Pay: seventy to ninety thousand dollars a year", BENEFITS, "", APPLY]);
    expect(v["wa-pay-range"]).toEqual({ verdict: "needs_human_review", reason: "The pay may be a single amount, a shorthand amount such as \"$85k\", or more than one range. A person needs to check it." });
  });

  it("R5.4: the pay-range sample still gives the same cards", () => {
    const v = verdicts(config.sampleDocument.split("\n"));
    expect(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.verdict]))).toEqual({ "wa-benefits": "possible_violation", "wa-pay-range": "pass", "ny-compensation": "needs_human_review", "pay-scale-in-posting": "not_applicable" });
  });
});
