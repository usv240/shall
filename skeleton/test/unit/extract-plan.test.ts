// Spec 03, the Extraction_Plan (design.md, "Extraction plan"). R9.2, R10.1, R10.5, R11.1, R12.1, R13.1.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkExtractionPlan, type ExtractionPlan, type ExtractionRule } from "../../src/extract/plan.ts";
import type { FieldDecl, FieldId, FieldType, RulePack } from "../../src/types.ts";
import { arbValidPack } from "../arbitraries.ts";

const field = (id: string, type: FieldType, terms: [string, ...string[]] = ["some term here"]): FieldDecl => ({
  id: id as FieldId,
  type,
  description: `the ${id}`,
  absenceSearchTerms: terms,
});
const packOf = (...fields: FieldDecl[]): RulePack => ({
  id: "p",
  name: "P",
  jurisdiction: "J",
  version: "1",
  specPath: "x",
  ocrThreshold: 90,
  clauses: [],
  fields,
  checks: [],
  remedies: [],
});
const plan = (rules: Record<string, ExtractionRule>, packId = "p"): ExtractionPlan => ({ packId, rules });
const codes = (pack: RulePack, p: ExtractionPlan) => checkExtractionPlan(pack, p).map((x) => x.code);
const ALL_TYPES: FieldType[] = ["text", "money", "money_range", "boolean", "location", "number", "list"];

describe("Extraction_Plan checks", () => {
  it("R9.2: a plan missing a rule, with an extra rule or with an unsupported type is refused", () => {
    fc.assert(
      fc.property(arbValidPack, (pack) => {
        const rules: Record<string, ExtractionRule> = Object.fromEntries(pack.fields.map((f) => [f.id, { kind: "search_only" }]));
        expect(codes(pack, plan(rules, pack.id))).not.toContain("rule_missing");
        expect(codes(pack, plan(rules, pack.id))).not.toContain("rule_extra");
        expect(codes(pack, plan(rules, pack.id + "x"))).toContain("plan_pack_mismatch");
        const first = pack.fields[0]!;
        const { [first.id]: _dropped, ...fewer } = rules;
        expect(codes(pack, plan(fewer, pack.id))).toContain("rule_missing");
        expect(codes(pack, plan({ ...rules, not_declared: { kind: "search_only" } }, pack.id))).toContain("rule_extra");
        const wrong: ExtractionRule = first.type === "money_range" ? { kind: "statement", quoteForms: ["a b c"] } : { kind: "pay_range" };
        expect(codes(pack, plan({ ...rules, [first.id]: wrong }, pack.id))).toContain("rule_type_unsupported");
      }),
    );
  });

  it("R10.1: a statement rule applies only to text and needs a Quote_Form", () => {
    const ok = field("s", "text", ["you may choose"]);
    expect(codes(packOf(ok), plan({ s: { kind: "statement", quoteForms: ["You may choose only"] } }))).toEqual([]);
    for (const t of ALL_TYPES.filter((x) => x !== "text")) {
      expect(codes(packOf(field("s", t, ["you may choose"])), plan({ s: { kind: "statement", quoteForms: ["You may choose only"] } }))).toContain("rule_type_unsupported");
    }
    expect(codes(packOf(ok), plan({ s: { kind: "statement", quoteForms: [" \u00A0\u3000"] } }))).toContain("empty_quote_form");
  });

  it("R10.5: every Quote_Form has a searched run of 3 words", () => {
    const rule: ExtractionRule = { kind: "statement", quoteForms: ["You may choose only the items you desire."] };
    expect(codes(packOf(field("s", "text", ["choose only the"])), plan({ s: rule }))).toEqual([]);
    expect(codes(packOf(field("s", "text", ["may choose"])), plan({ s: rule }))).toContain("quote_form_not_searched");
    expect(codes(packOf(field("s", "text", ["the goods and"])), plan({ s: rule }))).toContain("quote_form_not_searched");
    // "ay choose only" only matches inside the word "may".
    expect(codes(packOf(field("s", "text", ["ay choose only"])), plan({ s: rule }))).toContain("quote_form_not_searched");
  });

  it("R11.1: a label rule applies to text, number and location only", () => {
    for (const t of ALL_TYPES) {
      const c = codes(packOf(field("l", t)), plan({ l: { kind: "label_line", labels: ["Location"], needsAmount: false } }));
      if (t === "text" || t === "number" || t === "location") expect(c).toEqual([]);
      else expect(c).toContain("rule_type_unsupported");
    }
    expect(codes(packOf(field("l", "text")), plan({ l: { kind: "label_line", labels: ["\t"], needsAmount: false } }))).toContain("empty_label");
  });

  it("R12.1: a pay range rule applies to money_range only", () => {
    for (const t of ALL_TYPES) {
      const c = codes(packOf(field("r", t)), plan({ r: { kind: "pay_range" } }));
      if (t === "money_range") expect(c).toEqual([]);
      else expect(c).toContain("rule_type_unsupported");
    }
  });

  it("R13.1: a search only rule applies to any type", () => {
    for (const t of ALL_TYPES) expect(codes(packOf(field("q", t)), plan({ q: { kind: "search_only" } }))).toEqual([]);
  });

  it("R9.2: checkExtractionPlan reports unrelated_character for each of the characters # * ~ ^ | = _ in a Quote_Form, Label or Absence_Search_Term", () => {
    for (const ch of ["#", "*", "~", "^", "|", "=", "_"]) {
      expect(codes(packOf(field("s", "text", [`choose only the${ch}`])), plan({ s: { kind: "search_only" } }))).toContain("unrelated_character");
      expect(codes(packOf(field("s", "text", ["choose only the"])), plan({ s: { kind: "statement", quoteForms: [`You may choose only the ${ch}`] } }))).toContain("unrelated_character");
      expect(codes(packOf(field("l", "text")), plan({ l: { kind: "label_line", labels: [`Loc${ch}`], needsAmount: false } }))).toContain("unrelated_character");
    }
  });
});
// Task 8: the plans of the Shipped_Packs.
import { fileURLToPath as fileURLToPath8 } from "node:url";
import { loadShippedPacks as loadShippedPacks8 } from "../apps.ts";

describe("Extraction_Plans of the Shipped_Packs", () => {
  it("R9.2: every Shipped_Pack's plan passes", async () => {
    const shipped = await loadShippedPacks8(fileURLToPath8(new URL("../../../", import.meta.url)));
    expect(shipped.length).toBeGreaterThan(0);
    for (const s of shipped) expect(checkExtractionPlan(s.pack, s.plan), s.pack.id).toEqual([]);
  });
});