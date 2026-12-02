// The Period_Phrase table (spec 03 design, "Period_Phrase table"; R12.2). No phrase maps to "once".
export type Period = "hour" | "day" | "week" | "month" | "year";

export const PERIOD_PHRASES: readonly (readonly [phrase: string, period: Period])[] = [
  ["per hour", "hour"], ["an hour", "hour"], ["per hr", "hour"], ["/hour", "hour"], ["/hr", "hour"], ["hourly", "hour"],
  ["per day", "day"], ["a day", "day"], ["/day", "day"], ["daily", "day"],
  ["per week", "week"], ["a week", "week"], ["/week", "week"], ["/wk", "week"], ["weekly", "week"],
  ["per month", "month"], ["a month", "month"], ["/month", "month"], ["/mo", "month"], ["monthly", "month"],
  ["per year", "year"], ["a year", "year"], ["per annum", "year"], ["/year", "year"], ["/yr", "year"],
  ["annually", "year"], ["yearly", "year"], ["annual", "year"],
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const MATCHERS = PERIOD_PHRASES.map(
  ([phrase, period]) => [new RegExp(String.raw`\p{White_Space}*` + phrase.split(" ").map(escape).join(String.raw`\p{White_Space}+`) + String.raw`(?![\p{L}\p{N}])`, "iuy"), period] as const,
);

/** The first Period_Phrase that starts at `at`, after optional White_Space, and where it ends. */
export function periodAt(text: string, at: number): { readonly period: Period; readonly end: number } | null {
  for (const [re, period] of MATCHERS) {
    re.lastIndex = at;
    if (re.test(text)) return { period, end: re.lastIndex };
  }
  return null;
}