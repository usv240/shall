// Spec 03, the App_Config checks (design.md, "App_Config"). R1.1 to R1.3; task 8 and 9 add R1.5.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkAppConfig, contrastRatio, type AppConfig } from "../../browser/app-config.ts";
import { arbAppConfig } from "../arbitraries-shell.ts";

const base = fc.sample(arbAppConfig, { numRuns: 1, seed: 7 })[0]!;
const codes = (c: AppConfig) => checkAppConfig(c).map((p) => p.code);
const BLANKS = ["", " ", "\t", "\u00A0", "\u3000", " \n "];

describe("App_Config", () => {
  it("R1.1: an App_Config has packs, title, sentence, accent, sample and Not_Checked_Lines", () => {
    for (const c of fc.sample(arbAppConfig, { numRuns: 50, seed: 1 })) expect(checkAppConfig(c)).toEqual([]);
    expect(codes({ ...base, packs: [] as unknown as AppConfig["packs"] })).toContain("no_packs");
    expect(codes({ ...base, notChecked: [] as unknown as AppConfig["notChecked"] })).toContain("no_not_checked_lines");
  });
  it("R1.2: a blank title, sentence, sample or Not_Checked_Line is refused", () => {
    for (const b of BLANKS) {
      expect(codes({ ...base, title: b })).toContain("blank_title");
      expect(codes({ ...base, forWhom: b })).toContain("blank_for_whom");
      expect(codes({ ...base, sampleDocument: b })).toContain("blank_sample");
      expect(checkAppConfig({ ...base, notChecked: ["One line.", b] })).toContainEqual({ code: "blank_not_checked_line", index: 1 });
    }
  });
  it("R1.3: a malformed accent or one below 4.5 to 1 with white is refused", () => {
    for (const bad of ["3B5B7A", "#3B5B7", "#3B5B7AA", "#GGGGGG", "red", "#3b5b7a "]) expect(codes({ ...base, accentColour: bad }), bad).toContain("bad_accent");
    expect(codes({ ...base, accentColour: "#3b5b7a" })).toEqual([]);
    expect(codes({ ...base, accentColour: "#777777" })).toContain("low_accent_contrast");
    expect(contrastRatio("#FFFFFF", "#000000")).toBeCloseTo(21, 2);
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 2);
    const listed: [string, number][] = [["#1F1F1F", 16.48], ["#8A5300", 6.33], ["#44546A", 7.71], ["#2E6B30", 6.44], ["#595959", 7.0], ["#005FCC", 5.98], ["#3B5B7A", 7.09], ["#2F5D50", 7.49]];
    for (const [hex, ratio] of listed) expect(Math.round(contrastRatio(hex, "#FFFFFF") * 100) / 100, hex).toBeCloseTo(ratio, 1);
  });
});
// Task 8: the funeral App.
import { fileURLToPath as fileURLToPath8 } from "node:url";
import { loadApps as loadApps8 } from "../apps.ts";

describe("App_Config of the Apps", () => {
  it("R1.5: the funeral App lists exactly the funeral pack", async () => {
    const apps = await loadApps8(fileURLToPath8(new URL("../../../", import.meta.url)));
    const funeral = apps.find((a) => a.packs.some((s) => s.pack.id === "ftc-funeral-rule"));
    expect(funeral).toBeDefined();
    expect(funeral!.packs.map((s) => s.pack.id)).toEqual(["ftc-funeral-rule"]);
    expect(checkAppConfig(funeral!)).toEqual([]);
  });
});
describe("App_Config of the pay-range App", () => {
  it("R1.5: the pay-range App lists the California pack, then the Washington pack, then (spec 07 R4.1) the New York pack", async () => {
    const apps = await loadApps8(fileURLToPath8(new URL("../../../", import.meta.url)));
    const payRange = apps.find((a) => a.packs.some((s) => s.pack.id === "ca-lab-432-3"));
    expect(payRange).toBeDefined();
    expect(payRange!.packs.map((s) => s.pack.id)).toEqual(["ca-lab-432-3", "wa-rcw-49-58-110", "ny-lab-194-b"]);
    expect(checkAppConfig(payRange!)).toEqual([]);
  });
});
describe("App_Config links, revision 2", () => {
  it("R29.2: an App_Config link needs text and a relative address", () => {
    expect(checkAppConfig({ ...base, links: [{ text: " ", href: "../" }] })).toContainEqual({ code: "blank_link_text", index: 0 });
    for (const href of ["https://example.test/", "//example.test/", "javascript:x", ""]) expect(checkAppConfig({ ...base, links: [{ text: "Other", href }] }), href).toContainEqual({ code: "bad_link_href", index: 0 });
    expect(checkAppConfig({ ...base, links: [{ text: "Other", href: "../pay-range/" }] })).toEqual([]);
  });
  it("R29.2: each App links to the other App and to the root page", async () => {
    const apps = await loadApps8(fileURLToPath8(new URL("../../../", import.meta.url)));
    const hrefs = (id: string) => apps.find((a) => a.packs[0].pack.id === id)!.links.map((l) => l.href);
    expect(hrefs("ftc-funeral-rule")).toEqual(["../pay-range/", "../"]);
    expect(hrefs("ca-lab-432-3")).toEqual(["../funeral/", "../"]);
  });
});
describe("Featured clauses, revision 3", () => {
  const lawOf = (c: AppConfig) => c.packs[0].pack.clauses.find((x) => x.kind === "law")!;
  it("R38.2: one Featured_Clause per pack, by the Clause_Id of a law Clause, with a verbatim excerpt that says shall or must", () => {
    expect(checkAppConfig(base)).toEqual([]);
    const law = lawOf(base);
    const one = { ...base, packs: [base.packs[0]] as unknown as AppConfig["packs"] };
    expect(checkAppConfig({ ...one, featured: [] as unknown as AppConfig["featured"] })).toContainEqual({ code: "featured_count" });
    expect(checkAppConfig({ ...one, featured: [{ clauseId: "no-such-clause" }] })).toContainEqual({ code: "featured_unknown_clause", index: 0 });
    const guidance = base.packs[0].pack.clauses.find((x) => x.kind === "guidance");
    if (guidance !== undefined) expect(checkAppConfig({ ...one, featured: [{ clauseId: guidance.id }] })).toContainEqual({ code: "featured_not_law", index: 0 });
    expect(checkAppConfig({ ...one, featured: [{ clauseId: law.id, excerpt: "words that are not in the clause shall" }] })).toContainEqual({ code: "featured_not_verbatim", index: 0 });
    const plain = law.quotedText.replace(/\b(shall|must)\b/gi, "x").slice(0, 12);
    const withoutObligation = law.quotedText.includes(plain) && !/\b(shall|must)\b/i.test(plain) && plain.trim() !== "";
    // Spec 08 R10.4: an excerpt must keep "shall" or "must" only when its clause has one.
    const clauseHasDuty = /\b(shall|must)\b/i.test(law.quotedText);
    if (withoutObligation && clauseHasDuty) expect(checkAppConfig({ ...one, featured: [{ clauseId: law.id, excerpt: plain }] })).toContainEqual({ code: "featured_no_obligation", index: 0 });
    if (withoutObligation && !clauseHasDuty) expect(checkAppConfig({ ...one, featured: [{ clauseId: law.id, excerpt: plain }] })).not.toContainEqual({ code: "featured_no_obligation", index: 0 });
    expect(checkAppConfig({ ...one, featured: [{ clauseId: law.id, excerpt: "" }] })).toContainEqual({ code: "featured_not_verbatim", index: 0 });
  });
  it("R38.2, spec 08 R10.4: each App features one law clause per pack, and each featured text says shall or must when its clause does", async () => {
    const apps = await loadApps8(fileURLToPath8(new URL("../../../", import.meta.url)));
    expect(apps).toHaveLength(2);
    for (const a of apps) {
      expect(checkAppConfig(a)).toEqual([]);
      expect(a.featured).toHaveLength(a.packs.length);
      a.featured.forEach((f, i) => {
        const clause = a.packs[i]!.pack.clauses.find((c) => c.id === f.clauseId)!;
        expect(clause.kind).toBe("law");
        const shown = f.excerpt ?? clause.quotedText;
        expect(clause.quotedText.includes(shown)).toBe(true);
        if (/\b(shall|must)\b/i.test(clause.quotedText)) expect(shown).toMatch(/\b(shall|must)\b/i);
      });
    }
  });
});
// Revision 5.
import { appWords, sentencesOf } from "../../browser/app-config.ts";
import { readFileSync as readFileSync5 } from "node:fs";

describe("App_Config, revision 5", () => {
  const ROOT5 = fileURLToPath8(new URL("../../../", import.meta.url));
  it("R49.1: checkAppConfig reports blank App words, a bad feature and a blank root panel", () => {
    expect(checkAppConfig(base)).toEqual([]);
    for (const b of BLANKS) {
      expect(codes({ ...base, pasteLabel: b })).toContain("blank_paste_label");
      expect(codes({ ...base, pasteHint: b })).toContain("blank_paste_hint");
      expect(codes({ ...base, samplePrompt: b })).toContain("blank_sample_prompt");
      expect(codes({ ...base, checkLabel: b })).toContain("blank_check_label");
      expect(codes({ ...base, feature: { kind: "print", label: b } })).toContain("bad_feature");
      expect(codes({ ...base, rootPanel: { ...base.rootPanel, heading: b } })).toContain("blank_root_panel");
      expect(codes({ ...base, rootPanel: { ...base.rootPanel, moment: b } })).toContain("blank_root_panel");
      expect(codes({ ...base, rootPanel: { ...base.rootPanel, action: b } })).toContain("blank_root_panel");
    }
    const check = base.packs[0].pack.checks![0]!.id;
    expect(codes({ ...base, feature: { kind: "lead", heading: "Pay", info: "The words about pay.", checkIds: [check] } })).toEqual([]);
    expect(codes({ ...base, feature: { kind: "lead", heading: " ", info: "The words about pay.", checkIds: [check] } })).toContain("bad_feature");
    expect(codes({ ...base, feature: { kind: "lead", heading: "Pay", info: "This is illegal.", checkIds: [check] } })).toContain("bad_feature");
    expect(codes({ ...base, feature: { kind: "lead", heading: "Pay", info: "The words about pay.", checkIds: ["no-such-check"] } })).toContain("bad_feature");
    expect(codes({ ...base, feature: { kind: "lead", heading: "Pay", info: "The words about pay.", checkIds: [] as unknown as [string] } })).toContain("bad_feature");
    expect(codes({ ...base, voice: "loud" as never })).toContain("bad_feature");
  });
  it("R48.4: checkAppConfig reports a blank or long moment and a bad fact", () => {
    for (const b of BLANKS) {
      expect(checkAppConfig({ ...base, moment: ["You are here.", b] })).toContainEqual({ code: "blank_moment", index: 1 });
      expect(codes({ ...base, fact: { text: b, source: "A report", sourceHref: "https://example.test/" } })).toContain("bad_fact");
      expect(codes({ ...base, fact: { text: "A figure.", source: b, sourceHref: "https://example.test/" } })).toContain("bad_fact");
    }
    expect(codes({ ...base, moment: [] as unknown as AppConfig["moment"] })).toContain("blank_moment");
    expect(codes({ ...base, moment: ["One.", "Two.", "Three."] as unknown as AppConfig["moment"] })).toContain("moment_too_long");
    const long = `You ${Array.from({ length: 29 }, () => "wait").join(" ")}.`;
    expect(checkAppConfig({ ...base, moment: [long] })).toContainEqual({ code: "moment_too_long", index: 0 });
    expect(codes({ ...base, moment: [`You wait. ${long}`] })).toContain("moment_too_long");
    expect(codes({ ...base, rootPanel: { ...base.rootPanel, moment: long } })).toContain("moment_too_long");
    expect(codes({ ...base, fact: { text: "A figure.", source: "A report", sourceHref: "http://example.test/" } })).toContain("bad_fact");
    expect(codes({ ...base, fact: { text: "A figure.", source: "A report", sourceHref: "example.test" } })).toContain("bad_fact");
    expect(codes({ ...base, fact: { text: long, source: "A report", sourceHref: "https://example.test/" } })).toContain("bad_fact");
    expect(codes({ ...base, fact: { text: "A figure.", source: "A report", sourceHref: "https://example.test/" } })).toEqual([]);
    expect(sentencesOf("One. Two? Three.")).toEqual(["One.", "Two?", "Three."]);
  });
  it("R48.4, spec 08 R4.5: each fact and figure address appears in docs/brief.md or docs/sources.md", async () => {
    const apps = await loadApps8(ROOT5);
    const docs = readFileSync5(ROOT5 + "docs/brief.md", "utf8") + readFileSync5(ROOT5 + "docs/sources.md", "utf8");
    const facts = apps.flatMap((a) => [a.fact, a.lead, a.rootPanel.figure, a.rootPanel.scale].filter((f) => f !== undefined));
    expect(facts.length).toBeGreaterThan(0);
    for (const f of facts) {
      expect(f.sourceHref.startsWith("https://")).toBe(true);
      expect(docs, f.sourceHref).toContain(f.sourceHref);
      expect(readFileSync5(ROOT5 + "docs/sources.md", "utf8"), f.sourceHref).toContain(f.sourceHref);
    }
    // Spec 08 R10.3: the FTC's call finding, as p. 20 of the report and docs/sources.md give it.
    const funeral = apps.find((a) => a.packs[0].pack.id === "ftc-funeral-rule")!;
    expect(funeral.fact?.text).toBe("In 2023, FTC staff called 278 funeral homes. 221 of them did not tell the caller about at least one extra fee until the caller asked.");
    expect(readFileSync5(ROOT5 + "docs/sources.md", "utf8")).toContain("A total of 221 funeral providers (79.5% of all funeral providers called) did not tell the caller about at least one additional fee until the caller asked");
  });
  it("R48.3: every moment, fact and panel line is plain and each sentence has fewer than 30 words", async () => {
    const apps = await loadApps8(ROOT5);
    for (const a of apps) {
      expect(checkAppConfig(a)).toEqual([]);
      const lines = [...a.moment, a.rootPanel.moment, ...(a.fact === undefined ? [] : [a.fact.text])];
      for (const l of lines) for (const s of sentencesOf(l)) expect(s.split(/\s+/u).length, s).toBeLessThan(30);
      // Second person, and never a testimonial: no quotation marks and no "I" or "my".
      for (const l of [...a.moment, a.rootPanel.moment]) {
        expect(l, l).toMatch(/\byou\b/i);
        expect(l, l).not.toMatch(/["\u201C\u201D]|\bI\b|\bmy\b/);
      }
      for (const s of appWords(a)) expect(/[\u2013\u2014\u2212!]|\p{Extended_Pictographic}/u.test(s), s).toBe(false);
    }
  });
});
describe("App_Config, revision 5: the clause count", () => {
  it("R50.3: checkAppConfig reports a sentence that does not state the clause count", async () => {
    const n = base.packs.reduce((s, { pack }) => s + pack.clauses.filter((c) => c.kind === "law").length, 0);
    expect(base.forWhom).toContain(n === 1 ? "1 clause" : `${n} clauses`);
    expect(codes(base)).not.toContain("clause_count_mismatch");
    expect(codes({ ...base, forWhom: "A sentence with no count." })).toContain("clause_count_mismatch");
    expect(codes({ ...base, forWhom: `It checks ${n + 1} clauses.` })).toContain("clause_count_mismatch");
    const apps = await loadApps8(fileURLToPath8(new URL("../../../", import.meta.url)));
    const by = (id: string) => apps.find((a) => a.packs[0].pack.id === id)!;
    expect(by("ftc-funeral-rule").forWhom).toContain("4 clauses");
    expect(by("ca-lab-432-3").forWhom).toContain("7 clauses"); // spec 07 R4.4: 5, plus 2 New York clauses
    for (const a of apps) expect(codes(a)).toEqual([]);
  });
});
describe("App_Config, revision 5: next steps", () => {
  it("R51.2: checkAppConfig reports a next step with an unknown check, a quote not in its clauses, or blank words", async () => {
    const check = base.packs[0].pack.checks![0]!;
    const clause = base.packs[0].pack.clauses.find((c) => check.implements.includes(c.id) && c.kind === "law")!;
    const quote = clause.quotedText.slice(0, 8);
    expect(codes({ ...base, nextSteps: [{ checkId: check.id, text: "You can ask.", quote }] })).toEqual([]);
    expect(checkAppConfig({ ...base, nextSteps: [{ checkId: "no-such-check", text: "You can ask.", quote }] })).toContainEqual({ code: "next_step_unknown_check", index: 0 });
    expect(checkAppConfig({ ...base, nextSteps: [{ checkId: check.id, text: "You can ask.", quote: "words in no clause" }] })).toContainEqual({ code: "next_step_not_verbatim", index: 0 });
    for (const b of BLANKS) {
      expect(checkAppConfig({ ...base, nextSteps: [{ checkId: check.id, text: b, quote }] })).toContainEqual({ code: "blank_next_step", index: 0 });
      expect(checkAppConfig({ ...base, nextSteps: [{ checkId: check.id, text: "You can ask.", quote: b }] })).toContainEqual({ code: "blank_next_step", index: 0 });
    }
    const apps = await loadApps8(fileURLToPath8(new URL("../../../", import.meta.url)));
    for (const a of apps) {
      // Spec 07 R4.4: the pay-range App gains a next step for the New York check.
      expect(a.nextSteps.length, a.title).toBe(a.packs.some((s) => s.pack.id === "ny-lab-194-b") ? 4 : 3);
      expect(codes(a)).toEqual([]);
    }
  });
});