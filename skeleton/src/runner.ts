// Check runner. See design.md, "Check runner". No worker thread in this version: a Check that never
// returns cannot be stopped, so the 200 ms budget test (R10.6) keeps every registered Check far under the limit.
import type { CheckDecl, CheckInput, CheckProposal } from "./types.ts";

export const CHECK_TIME_LIMIT_MS = 2000; // R10.3
export const CHECK_BUDGET_MS = 200; // R10.6, test only

export type RunOutcome =
  | { readonly ok: true; readonly proposal: CheckProposal; readonly ms: number }
  | { readonly ok: false; readonly failure: "throw" | "late"; readonly ms: number };

export interface CheckRunner {
  run(check: CheckDecl, input: CheckInput): RunOutcome;
}

export function inlineRunner(now: () => number = () => performance.now()): CheckRunner {
  return {
    run(check, input) {
      const t0 = now();
      let proposal: unknown;
      try {
        proposal = check.run(input);
      } catch {
        return { ok: false, failure: "throw", ms: now() - t0 };
      }
      const ms = now() - t0;
      if (proposal === null || typeof proposal !== "object") return { ok: false, failure: "throw", ms };
      if (ms > CHECK_TIME_LIMIT_MS) return { ok: false, failure: "late", ms };
      return { ok: true, proposal: proposal as CheckProposal, ms };
    },
  };
}
