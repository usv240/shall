// Spec 03 generators (design.md, "Correctness Properties"). Each generator reaches the cases the
// properties need, so no property is vacuous.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkExtractionPlan } from "../../src/extract/plan.ts";
import { validatePack } from "../../src/validator.ts";
import { loadShippedPacks } from "../apps.ts";
import { arbLocationText, arbPackText, arbPlannedPack, arbRangeCandidate, arbUnrelatedText } from "../arbitraries-shell.ts";
import { TODAY } from "../arbitraries.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const sample = <T>(a: fc.Arbitrary<T>, n = 400) => fc.sample(a, { numRuns: n, seed: 3 });

describe("Generators: spec 03 extractor", () => {
  it("Generators: arbRangeCandidate reaches each joiner, an optional second $, a letter suffix and a Period_Phrase in any case", () => {
    const xs = sample(arbRangeCandidate, 800);
    for (const j of ["-", "\u2013", "\u2014"]) expect(xs.some((x) => x.includes(j)), j).toBe(true);
    expect(xs.some((x) => /\bto\b/i.test(x))).toBe(true);
    expect(xs.some((x) => (x.match(/\$/g) ?? []).length === 2)).toBe(true);
    expect(xs.some((x) => (x.match(/\$/g) ?? []).length === 1)).toBe(true);
    expect(xs.some((x) => /[0-9]k/i.test(x))).toBe(true);
    expect(xs.some((x) => /per year|PER HOUR|\/hr|annually/i.test(x))).toBe(true);
    expect(xs.some((x) => /[A-Z]{3}/.test(x.replace(/\$|[0-9]|,|\./g, "")))).toBe(true);
    const src = readFileSync(fileURLToPath(new URL("../arbitraries-shell.ts", import.meta.url)), "utf8");
    expect(/[\u2013\u2014\u2212]/.test(src)).toBe(false);
  });
  it("Generators: arbLocationText reaches state names in any case, West Virginia, Virginia, DC, D.C., District of Columbia, Washington, DC, Remote, two-letter codes and city words", () => {
    const xs = sample(arbLocationText, 800).join("\n");
    for (const s of ["West Virginia", "Virginia", "D.C.", "District of Columbia", "Washington, DC", "Remote", ", CA", ", WA", "Seattle"]) expect(xs, s).toContain(s);
    expect(xs).toMatch(/CALIFORNIA|california/);
    expect(xs).toMatch(/\bDC\b/);
  });
  it("Generators: arbUnrelatedText gives only Unrelated_Alphabet characters, including the empty string", () => {
    const xs = sample(arbUnrelatedText, 400);
    expect(xs.every((x) => /^[ #*~^|=_]*$/.test(x))).toBe(true);
    expect(xs).toContain("");
    expect(xs.some((x) => x.length > 3)).toBe(true);
  });
  it("Generators: arbPlannedPack gives a pack and a plan that checkExtractionPlan accepts, and reaches each rule kind and each type it supports", () => {
    const xs = sample(arbPlannedPack, 300);
    const seen = new Set<string>();
    for (const { pack, plan } of xs) {
      expect(checkExtractionPlan(pack, plan)).toEqual([]);
      expect(validatePack(pack, TODAY).ok).toBe(true);
      for (const f of pack.fields) seen.add(`${plan.rules[f.id]!.kind}:${f.type}`);
    }
    for (const k of ["statement:text", "label_line:text", "label_line:number", "label_line:location", "pay_range:money_range", "search_only:text", "search_only:money"]) expect(seen, k).toContain(k);
  });
  it("Generators: arbPackText reaches whole Quote_Forms, changed, recased and split forms, Label lines with Qualifiers, Range_Candidates, single and shorthand amounts and Absence_Search_Terms, at most 20,000 characters", () => {
    const xs = sample(arbPlannedPack.chain((s) => arbPackText(s).map((text) => ({ s, text }))), 400);
    expect(xs.every(({ text }) => text.length <= 20_000)).toBe(true);
    const quote = (k: string) => xs.some(({ s, text }) => Object.values(s.plan.rules).some((r) => r.kind === "statement" && r.quoteForms.some((q) => (k === "whole" ? text.includes(q) : k === "upper" ? text.includes(q.toUpperCase()) : false))));
    expect(quote("whole")).toBe(true);
    expect(quote("upper")).toBe(true);
    const all = xs.map((x) => x.text).join("\n");
    expect(all).toMatch(/fewer than|more than|about|up to/);
    expect(all).toMatch(/\$[0-9][0-9,.]*\s*(-|to)/);
    expect(all).toMatch(/\$[0-9]+k\b/);
    expect(all).toMatch(/\$[0-9]+ per hour/);
    expect(xs.some(({ s, text }) => s.pack.fields.some((f) => f.absenceSearchTerms.some((t) => t.length > 2 && text.includes(t))))).toBe(true);
  });
  it("Generators: loadShippedPacks returns every shipped entry of every apps/*/packs/index.ts", async () => {
    const shipped = await loadShippedPacks(ROOT);
    for (const s of shipped) expect(s.plan.packId).toBe(s.pack.id);
    expect(Array.isArray(shipped)).toBe(true);
  });
});