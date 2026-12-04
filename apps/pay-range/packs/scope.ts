// Shared scope rows for the pay-range packs (spec 03 design, "California pack" and "Washington pack").
// Only the text decides scope here: no pack asks a scope question in this version (D4).
import type { CheckInput, CheckProposal, ClauseId, FieldId } from "../../../skeleton/src/types.ts";

export const SIZE = "employer_size" as FieldId;
export const LOCATION = "work_location" as FieldId;

export const SIZE_LABELS: [string, ...string[]] = ["Company size", "Company Size", "Employer size", "Number of employees", "Number of Employees", "Employees", "Headcount"];
export const LOCATION_LABELS: [string, ...string[]] = ["Location", "Work location", "Work Location", "Job location", "Job Location", "Office location", "Office Location"];
export const SIZE_TERMS: [string, ...string[]] = ["employees", "headcount", "company size", "employer size", "staff of"];
export const LOCATION_TERMS: [string, ...string[]] = ["location", "located", "remote", "on-site", "onsite", "hybrid"];

export const UNKNOWN_SCOPE = "The text does not show the employer's size and where the job is, so a person needs to check whether this rule applies.";

export interface Scope {
  readonly decided: CheckProposal | null;
  readonly locationText: string | null;
}

/** Rows 1, 2, 4 and 5 of the California table, and rows 1 to 4 of the Washington table. */
export function scopeRows(input: CheckInput, state: string, stateName: string, ids: readonly ClauseId[], remote?: (text: string) => CheckProposal | null): CheckProposal | null {
  const size = input.fields[SIZE];
  const loc = input.fields[LOCATION];
  const na = (span: { start: number; end: number; text: string }, reason: string): CheckProposal => ({
    verdict: "not_applicable", clauseIds: [...ids], evidence: [{ type: "passage", span }], reason, modelJudgment: false,
  });
  const review = (reason: string): CheckProposal => ({ verdict: "needs_human_review", clauseIds: [...ids], evidence: [], reason, modelJudgment: false });
  if (size?.status === "found" && typeof size.value === "number" && size.value < 15) return na(size.passage, "The text says the employer has fewer than 15 employees.");
  if (loc?.status === "found") {
    const v = loc.value as { text: string; state?: string };
    // Spec 07 R5.4 (opposing-counsel D23): a remote job is not shown to be outside the state, even when
    // the line names an office elsewhere, so it is read as a location with no state.
    const remoteJob = /\bremote\b/i.test(v.text);
    if (v.state !== undefined && v.state !== state && !remoteJob) return na(loc.passage, `The text places the job outside ${stateName}.`);
    if (v.state === undefined || (remoteJob && v.state !== state)) {
      const r = remote?.(v.text) ?? null;
      return r ?? review(`The text does not show whether the job is in ${stateName}.`);
    }
  }
  if (size?.status !== "found" || loc?.status !== "found") return review(UNKNOWN_SCOPE);
  return null;
}
/**
 * Spec 09 R5.3 (the hearing, D24): a pay range the posting itself takes back, such as "Pay range: not shared." before
 * "Last year this role paid ...". Returns a needs human review proposal, never a possible violation, or null.
 */
export function withdrawnPay(input: CheckInput, passage: { start: number; end: number }, ids: readonly ClauseId[]): CheckProposal | null {
  const text = input.document.text;
  const lineStart = text.lastIndexOf("\n", passage.start - 1) + 1;
  const prevStart = text.lastIndexOf("\n", Math.max(0, lineStart - 2)) + 1;
  const before = text.slice(lineStart === 0 ? 0 : prevStart, passage.start);
  const denied = /\b(not (shared|disclosed|provided|available|listed|public)|undisclosed|withheld)\b/iu.exec(before);
  const past = /\b(last year|previously|in the past|used to)\b/iu.exec(before);
  if (denied === null && past === null) return null;
  const words = (denied ?? past)![0];
  return {
    verdict: "needs_human_review",
    clauseIds: [...ids],
    evidence: [],
    reason: `The text says "${words}" before the figures, so they may not be the pay for this opening. A person needs to check it.`,
    modelJudgment: false,
  };
}
