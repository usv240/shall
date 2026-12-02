// Spec 03, the Period_Phrase table (design.md, "Period_Phrase table"). R12.2.
import { describe, expect, it } from "vitest";
import { PERIOD_PHRASES, periodAt } from "../../src/extract/period.ts";

const TABLE: Record<string, string[]> = {
  hour: ["per hour", "an hour", "per hr", "/hour", "/hr", "hourly"],
  day: ["per day", "a day", "/day", "daily"],
  week: ["per week", "a week", "/week", "/wk", "weekly"],
  month: ["per month", "a month", "/month", "/mo", "monthly"],
  year: ["per year", "a year", "per annum", "/year", "/yr", "annually", "yearly", "annual"],
};

describe("Period_Phrases", () => {
  it("R12.2: each Period_Phrase maps to its period in any case and not inside a longer word", () => {
    const listed = Object.entries(TABLE).flatMap(([p, phrases]) => phrases.map((ph) => [ph, p] as const));
    expect([...PERIOD_PHRASES].map(([ph, p]) => `${ph}=${p}`).sort()).toEqual(listed.map(([ph, p]) => `${ph}=${p}`).sort());
    for (const [ph, p] of listed) {
      const s = `$10 ${ph} more`;
      expect(periodAt(s, 3), ph)?.toMatchObject({ period: p });
      expect(periodAt(`$10 ${ph.toUpperCase()}`, 3)?.period, ph).toBe(p);
      expect(periodAt(`$10${ph}x`, 3), ph).toBeNull();
    }
    const m = periodAt("$10 /month", 3);
    expect(m?.period).toBe("month");
    expect(m?.end).toBe(10);
    expect(periodAt("$10 per\n  year", 3)?.period).toBe("year");
    expect(periodAt("$10 once", 3)).toBeNull();
    expect(new Set(PERIOD_PHRASES.map(([, p]) => p)).has("once" as never)).toBe(false);
  });
});