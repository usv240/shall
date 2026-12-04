// The pay-range App's Care_Rules (spec 08 R6.4, design "Headline and Care_Notes"). A pay range found near words that
// may mean it is not this job's pay asks the person to look (opposing-counsel D24). None changes a verdict.
import type { CareRule } from "../../../skeleton/browser/app-config.ts";

const OTHER_PAY = /\b(not shared|not disclosed|not listed|not provided|last year|previous|prior|was paid|paid last|used to pay)\b/iu;

const notThisPay: CareRule["note"] = (text, passages) => {
  const p = passages[0];
  if (p === undefined) return null;
  const before = text.slice(Math.max(0, p.start - 160), p.start);
  return OTHER_PAY.test(before) ? "Words near this amount may mean it is not the pay for this job. Read the posting yourself." : null;
};

export const careRules: readonly CareRule[] = ["wa-pay-range", "pay-scale-in-posting", "ny-compensation"].map((checkId) => ({ checkId, note: notThisPay }));
