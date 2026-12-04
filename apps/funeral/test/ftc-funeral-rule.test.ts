// The FTC Funeral Rule pack (spec 03, Requirement 14). Clause text is read from docs/sources/, and
// every document is built from the source text, the pack's own Labels and the Sample_Document.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { runPack } from "../../../skeleton/src/engine.ts";
import { extractFields } from "../../../skeleton/src/extract/extract.ts";
import type { CheckResult, Document, IsoDate } from "../../../skeleton/src/types.ts";
import { validatePack } from "../../../skeleton/src/validator.ts";
import { ftcFuneralRule } from "../packs/ftc-funeral-rule/index.ts";
import { ftcFuneralRulePlan } from "../packs/ftc-funeral-rule/extraction-plan.ts";
import { sampleDocument } from "../src/sample.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const SOURCE = readFileSync(ROOT + "docs/sources/16-cfr-453_2026-11-15.txt", "utf8").split(/\r?\n/);
/** The one source line that starts with `start` and holds `inside`. */
const line = (start: string, inside = "") => {
  const hits = SOURCE.filter((l) => l.startsWith(start) && l.includes(inside));
  if (hits.length !== 1) throw new Error(`expected 1 source line for ${start}, found ${hits.length}`);
  return hits[0]!;
};
const between = (s: string, from: string, to: string) => {
  const i = s.indexOf(from);
  return s.slice(i + 1, s.indexOf(to, i + 1));
};
const L_CAPTION = line("(2) A caption describing the list as a ");
const L_CHOOSE = line("(A) Place the following disclosure in the general price list");
const L_EMBALM = line("(ii) Place the following disclosure on the general price list");
const L_CONTAINER = line("(2) Preventive requirements.", "price range shown for direct cremations: \u201CIf you want");
const CO1 = between(L_CHOOSE, "\u201CThe goods", "\u201D");
const HOWEVER = between(L_CHOOSE, "\u201CHowever", "\u201D");
const EM1 = between(L_EMBALM, "\u201CExcept", "\u201D");
const AC1 = between(L_CONTAINER, "\u201CIf you want", " (specify containers)");
const CAPTION = "GENERAL PRICE LIST";
const EMBALMING_PRICE = "Embalming: $795";
const CREMATION_PRICE = "Direct cremation: $1,495";

const pack = (() => {
  const v = validatePack(ftcFuneralRule, "2026-12-01" as IsoDate);
  if (!v.ok) throw new Error(JSON.stringify(v.failures));
  return v.pack;
})();
function run(lines: string[]): Map<string, CheckResult> {
  const doc: Document = { origin: "pasted_text", text: lines.join("\n") };
  const r = runPack(pack, doc, extractFields(doc, pack, ftcFuneralRulePlan), { mode: "person" });
  if (!r.ok) throw new Error("input errors");
  return new Map(r.report.results.map((x) => [x.checkId, x]));
}
const verdicts = (lines: string[]) => Object.fromEntries([...run(lines)].map(([k, v]) => [k, v.verdict]));
// Spec 09 R5.3 (D11): a blank list of containers needs a person, so the full list names its containers.
const ALL = [CAPTION, CO1, EMBALMING_PRICE, EM1, CREMATION_PRICE, `${AC1} fiberboard and cardboard.`];

describe("R14: the funeral pack", () => {
  it("R14.1: the pack, plan and spec are where D13 says", () => {
    expect(existsSync(ROOT + "apps/funeral/packs/ftc-funeral-rule/index.ts")).toBe(true);
    expect(existsSync(ROOT + "apps/funeral/packs/ftc-funeral-rule/extraction-plan.ts")).toBe(true);
    expect(ftcFuneralRule.specPath).toBe(".kiro/specs/04-funeral-pack");
    expect(existsSync(ROOT + ".kiro/specs/04-funeral-pack/requirements.md")).toBe(true);
    expect(ftcFuneralRulePlan.packId).toBe(ftcFuneralRule.id);
  });
  it("R14.2: 4 law clauses with citations and source text", () => {
    expect(ftcFuneralRule.clauses.map((c) => [c.kind, c.citation, c.retrievalDate, c.sourcePath])).toEqual(
      ["16 CFR 453.2(b)(4)(i)(C)(2)", "16 CFR 453.4(b)(2)(i)(A)", "16 CFR 453.3(a)(2)(ii)", "16 CFR 453.3(b)(2)"].map((c) => ["law", c, "2026-11-15", "docs/sources/16-cfr-453_2026-11-15.txt"]),
    );
    expect(ftcFuneralRule.clauses.map((c) => c.quotedText)).toEqual([L_CAPTION.replace(/; and$/, ""), L_CHOOSE, L_EMBALM, L_CONTAINER]);
  });
  it("R14.3: one Check per clause, Checks 2 to 4 scoped on the caption", () => {
    expect(ftcFuneralRule.checks.map((c) => c.implements)).toEqual(ftcFuneralRule.clauses.map((c) => [c.id]));
    expect(ftcFuneralRule.checks.map((c) => c.scopeFields)).toEqual([[], ["caption"], ["caption"], ["caption"]]);
    for (const f of ftcFuneralRule.fields) expect(f.confirm).toBeUndefined();
  });
  it("R14.4: caption found gives Pass, absent gives Needs human review", () => {
    const yes = run(ALL).get("gpl-caption")!;
    expect(yes.verdict).toBe("pass");
    expect(yes.evidence[0]).toMatchObject({ type: "passage", passage: { span: { text: CAPTION } } });
    const no = run([CO1, EM1, AC1]).get("gpl-caption")!;
    expect([no.verdict, no.proposed, no.reason]).toEqual(["needs_human_review", "needs_human_review", "The text does not show that it is a general price list."]);
    expect(verdicts([CO1, EM1, AC1])).toEqual({ "gpl-caption": "needs_human_review", "choose-only-statement": "needs_human_review", "embalming-statement": "needs_human_review", "alternative-container-statement": "needs_human_review" });
  });
  it("R14.5: choose-only statement Pass and Possible violation", () => {
    const pass = run(ALL).get("choose-only-statement")!;
    expect(pass.verdict).toBe("pass");
    expect(pass.evidence[0]).toMatchObject({ type: "passage", passage: { span: { text: CO1 } } });
    const pv = run([CAPTION, EMBALMING_PRICE, EM1]).get("choose-only-statement")!;
    expect(pv.verdict).toBe("possible_violation");
    expect(pv.evidence).toEqual([{ type: "absence", field: "choose_only_statement", fieldDescription: expect.any(String) }]);
  });
  it("R14.6: embalming Pass, Possible violation with the price line, and Needs human review with no price", () => {
    expect(run(ALL).get("embalming-statement")!.verdict).toBe("pass");
    const pv = run([CAPTION, CO1, EMBALMING_PRICE]).get("embalming-statement")!;
    expect(pv.verdict).toBe("possible_violation");
    expect(pv.evidence.map((e) => e.type).sort()).toEqual(["absence", "passage"]);
    const nhr = run([CAPTION, CO1]).get("embalming-statement")!;
    expect([nhr.verdict, nhr.reason]).toEqual(["needs_human_review", "The price list does not show a price for embalming."]);
  });
  it("R14.7: alternative container Pass, Possible violation with the price line, and Needs human review with no price", () => {
    expect(run(ALL).get("alternative-container-statement")!.verdict).toBe("pass");
    const pv = run([CAPTION, CO1, CREMATION_PRICE]).get("alternative-container-statement")!;
    expect(pv.verdict).toBe("possible_violation");
    expect(pv.evidence.map((e) => e.type).sort()).toEqual(["absence", "passage"]);
    const nhr = run([CAPTION, CO1]).get("alternative-container-statement")!;
    expect([nhr.verdict, nhr.reason]).toEqual(["needs_human_review", "The price list does not show a price for direct cremation."]);
  });
  it("R14.8: the plan uses statement and label rules", () => {
    const r = ftcFuneralRulePlan.rules;
    for (const f of ["caption", "choose_only_statement", "embalming_statement", "alternative_container_statement"]) expect(r[f]!.kind, f).toBe("statement");
    for (const f of ["embalming_price_line", "direct_cremation_price_line"]) expect(r[f], f).toMatchObject({ kind: "label_line", needsAmount: true });
  });
  it("R14.9: Quote_Forms are the quoted statements and their allowed variants", () => {
    const forms = (f: string) => {
      const x = ftcFuneralRulePlan.rules[f]!;
      return x.kind === "statement" ? [...x.quoteForms] : [];
    };
    const s = CO1.split(". ");
    const CO2 = `${s[0]}. ${s[1]}. ${HOWEVER}. ${s.slice(2).join(". ")}`;
    const CO3 = `${s[0]}. ${s[1]}. ${HOWEVER} and overhead. ${s.slice(2).join(". ")}`;
    expect(forms("choose_only_statement")).toEqual([CO1, CO2, CO3]);
    expect(forms("embalming_statement")).toEqual([EM1, "E" + EM1.slice("Except in certain special cases, e".length)]);
    expect(forms("alternative_container_statement")).toEqual([AC1]);
    expect(AC1.endsWith("The containers we provide are")).toBe(true);
    const cap = between(L_CAPTION, "\u201C", "\u201D");
    expect(forms("caption").sort()).toEqual(["General Price List", "GENERAL PRICE LIST", "General price list", cap].sort());
  });
  it("R14.10: a remedy relies only on law clauses", () => {
    expect(ftcFuneralRule.remedies.length).toBeGreaterThan(0);
    const law = new Set(ftcFuneralRule.clauses.filter((c) => c.kind === "law").map((c) => c.id));
    for (const r of ftcFuneralRule.remedies) for (const id of r.reliesOn) expect(law.has(id)).toBe(true);
  });
  it("R14.2: price-line terms appear in no Quote_Form", () => {
    const forms = Object.values(ftcFuneralRulePlan.rules).flatMap((r) => (r.kind === "statement" ? [...r.quoteForms] : []));
    for (const id of ["embalming_price_line", "direct_cremation_price_line"]) {
      const f = ftcFuneralRule.fields.find((x) => x.id === id)!;
      for (const t of f.absenceSearchTerms) for (const q of forms) expect(q.toLowerCase().includes(t.toLowerCase()), `${t} in ${q.slice(0, 30)}`).toBe(false);
    }
  });
  it("R14: the sample gives the expected verdicts", () => {
    const lines = sampleDocument.split("\n");
    expect(verdicts(lines)).toEqual({ "gpl-caption": "pass", "choose-only-statement": "pass", "embalming-statement": "possible_violation", "alternative-container-statement": "pass" });
  });
});