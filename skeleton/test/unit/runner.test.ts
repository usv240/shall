import { describe, expect, it } from "vitest";
import { CHECK_TIME_LIMIT_MS, inlineRunner } from "../../src/runner.ts";
import type { CheckDecl, CheckInput, CheckProposal } from "../../src/types.ts";

const proposal: CheckProposal = { verdict: "pass", clauseIds: [], evidence: [], reason: "ok", modelJudgment: false };
const input: CheckInput = { document: { text: "", origin: "pasted_text" }, fields: {} };
const checkThat = (run: CheckDecl["run"]) => ({ id: "c", implements: ["l"], cites: [], reads: [], scopeFields: [], canPropose: ["pass"], run }) as unknown as CheckDecl;

/** A clock that advances by the given steps on each call. */
const clock = (...times: number[]) => {
  let i = 0;
  return () => times[Math.min(i++, times.length - 1)]!;
};

describe("inline runner (R10.3)", () => {
  it("R10.3: returns the proposal and the elapsed time", () => {
    expect(inlineRunner(clock(100, 112.5)).run(checkThat(() => proposal), input)).toEqual({ ok: true, proposal, ms: 12.5 });
  });

  it("R10.3: a Check that throws is a failure, not a crash", () => {
    const r = inlineRunner(clock(0, 1)).run(
      checkThat(() => {
        throw new Error("boom");
      }),
      input,
    );
    expect(r).toEqual({ ok: false, failure: "throw", ms: 1 });
  });

  it("R10.3: a Check that returns after more than 2 seconds is late; exactly 2 seconds is not", () => {
    expect(inlineRunner(clock(0, CHECK_TIME_LIMIT_MS + 0.001)).run(checkThat(() => proposal), input)).toEqual({ ok: false, failure: "late", ms: CHECK_TIME_LIMIT_MS + 0.001 });
    expect(inlineRunner(clock(0, CHECK_TIME_LIMIT_MS)).run(checkThat(() => proposal), input).ok).toBe(true);
  });

  it("R10.3: a non-object return value is treated as a throw", () => {
    expect(inlineRunner(clock(0, 1)).run(checkThat(() => undefined as unknown as CheckProposal), input)).toEqual({ ok: false, failure: "throw", ms: 1 });
  });
});
