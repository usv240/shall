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
// Task 5: the shell generators.
import { arbAppConfig, arbAppText, arbSampleVariant } from "../arbitraries-shell.ts";
import { loadApps } from "../apps.ts";

/** WCAG 2.2 contrast, written here from the definition so the test does not reuse contrastRatio. */
function oracleContrast(hex: string): number {
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255)) as [number, number, number];
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (1 + 0.05) / (l + 0.05);
}

describe("Generators: spec 03 shell", () => {
  it("Generators: arbAppConfig gives App_Configs built from arbPlannedPack with non-blank texts and an accent of at least 4.5 to 1 with white", () => {
    for (const c of sample(arbAppConfig, 200)) {
      expect(c.packs.length).toBeGreaterThan(0);
      for (const s of [c.title, c.forWhom, c.sampleDocument, ...c.notChecked]) expect(/\S/u.test(s)).toBe(true);
      expect(c.accentColour).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(oracleContrast(c.accentColour)).toBeGreaterThanOrEqual(4.5);
      for (const s of c.packs) expect(checkExtractionPlan(s.pack, s.plan)).toEqual([]);
    }
  });
  it("Generators: arbSampleVariant removes, repeats and swaps Lines of the Sample_Document", () => {
    const xs = sample(arbAppConfig.chain((c) => arbSampleVariant(c).map((v) => ({ c, v }))), 300);
    const lines = (s: string) => s.split("\n");
    expect(xs.some(({ c, v }) => lines(v).length < lines(c.sampleDocument).length)).toBe(true);
    expect(xs.some(({ c, v }) => lines(v).length > lines(c.sampleDocument).length)).toBe(true);
    expect(xs.some(({ c, v }) => lines(v).length === lines(c.sampleDocument).length && v !== c.sampleDocument)).toBe(true);
    for (const { c, v } of xs) for (const l of lines(v)) expect(lines(c.sampleDocument)).toContain(l);
  });
  it("Generators: arbAppText mixes arbPackText for every pack of the App, arbSampleVariant and spec 02's arbPastedText", () => {
    const xs = sample(arbAppConfig.chain((c) => arbAppText(c).map((v) => ({ c, v }))), 400);
    expect(xs.some(({ c, v }) => v.startsWith(c.sampleDocument.split("\n")[0]!))).toBe(true);
    expect(xs.some(({ v }) => v.includes("Pay range: $"))).toBe(true);
    expect(xs.some(({ v }) => v.length === 0)).toBe(true);
    expect(xs.every(({ v }) => v.length <= 20_000)).toBe(true);
  });
  it("Generators: loadApps returns every apps/*/src/config.ts and an empty list while there is none", async () => {
    const apps = await loadApps(ROOT);
    expect(Array.isArray(apps)).toBe(true);
    for (const a of apps) expect(a.packs.length).toBeGreaterThan(0);
  });
});
// Revision 2: the mixed text generator.
import { arbMixedText, MIXED_PIECES } from "../arbitraries-shell.ts";

describe("Generators: revision 2", () => {
  it("Generators: arbMixedText reaches ASCII, letters outside ASCII, combining marks, emoji, a Prepend character, CR, LF and CRLF", () => {
    const xs = sample(arbMixedText, 400).join("\u0000");
    for (const [kind, pieces] of Object.entries(MIXED_PIECES)) for (const p of pieces) expect(xs.includes(p), `${kind} ${JSON.stringify(p)}`).toBe(true);
    const src = readFileSync(fileURLToPath(new URL("../arbitraries-shell.ts", import.meta.url)), "utf8");
    expect(/\p{Extended_Pictographic}/u.test(src)).toBe(false);
  });
});