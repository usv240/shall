// Spec 03, Verdict_Cards (Requirements 4, 5 and 7, R18.3), on constructed CheckResults.
import { describe, expect, it } from "vitest";
import { buildCard, buildResultsScreen, cardReading } from "../../browser/cards.ts";
import * as TEXT from "../../browser/shell-text.ts";
import type { RunResult } from "../../src/engine.ts";
import { VERDICT_LINE } from "../../src/reasons.ts";
import { containsForbiddenWord } from "../../src/words.ts";
import type { CheckId, CheckResult, Clause, ClauseId, FieldId, IsoDate, RulePack, Verdict } from "../../src/types.ts";

const PASTE = "Intro line\nGENERAL PRICE LIST\nEmbalming: $795\nEnd";
const law: Clause = { id: "c1" as ClauseId, kind: "law", citation: "16 CFR 453.2(b)(4)", quotedText: "\u201CA quoted clause\u201D", retrievalDate: "2026-11-15" as IsoDate, sourcePath: "docs/sources/x_2026-11-15.txt", sourceUrl: "https://example.test" };
const guide: Clause = { ...law, id: "g1" as ClauseId, kind: "guidance", citation: "Agency FAQ", quotedText: "Guidance text." };
const pack = {
  id: "p", name: "Test pack", jurisdiction: "Test place",
  fields: [{ id: "f" as FieldId, type: "text", description: "The statement", absenceSearchTerms: ["x"] }],
} as unknown as RulePack;
const passage = (s: string) => {
  const start = PASTE.indexOf(s);
  return { type: "passage" as const, passage: { span: { start, end: start + s.length, text: s }, boxes: [] } };
};
const absence = { type: "absence" as const, field: "f" as FieldId, fieldDescription: "The statement" };
function result(verdict: Verdict, over: Partial<CheckResult> = {}): CheckResult {
  return { checkId: `c-${verdict}` as CheckId, verdict, verdictLine: VERDICT_LINE[verdict], proposed: verdict, reasons: [], clauses: [law], guidance: [], evidence: [], confirmations: [], reason: `Reason for ${verdict}.`, ...over };
}
const PASS = result("pass", { evidence: [passage("GENERAL PRICE LIST")] });
const PV = result("possible_violation", { evidence: [absence, passage("Embalming: $795")] });
const NHR = result("needs_human_review", { reasons: [{ code: "unsure_field", field: "f" as FieldId }, { code: "missing_or_invalid_evidence" }], guidance: [guide] });
const NA = result("not_applicable", { evidence: [passage("Intro line")] });
const run = (...results: CheckResult[]): RunResult => ({ ok: true, report: { packId: "p", packVersion: "1", origin: "pasted_text", mode: "person", results } });
const allShellText = () => Object.values(TEXT).flatMap((v) => (typeof v === "string" ? [v] : Array.isArray(v) ? v.filter((x) => typeof x === "string") : typeof v === "object" && v !== null ? Object.values(v).filter((x) => typeof x === "string") : [])) as string[];

describe("Verdict_Cards", () => {
  it("R4.1: one card per Check result, ordered by D5", () => {
    const s = buildResultsScreen([{ pack, run: run(NA, PASS, NHR, PV) }], PASTE);
    expect(s.sections[0]!.cards.map((c) => c.verdict)).toEqual(["possible_violation", "needs_human_review", "pass", "not_applicable"]);
    const two = buildResultsScreen([{ pack, run: run({ ...PASS, checkId: "a" as CheckId }, { ...PASS, checkId: "b" as CheckId }) }], PASTE);
    expect(two.sections[0]!.cards.map((c) => c.checkId)).toEqual(["a", "b"]);
  });
  // Changed in revision 5 (R51.1): a card also carries its Next_Step, or null.
  it("R4.2: a card shows its parts in order", () => {
    const c = buildCard(PV, pack, PASTE);
    expect(Object.keys(c)).toEqual(["number", "checkId", "verdict", "reading", "verdictLabel", "required", "reason", "evidence", "reviewLines", "clauses", "guidance", "collapsed", "nextStep", "care", "wordCheck"]);
    expect(c.evidence.map((e) => e.kind)).toEqual(["absent", "passage"]);
  });
  it("R4.3: each law clause shows text, citation, retrieval date and source file", () => {
    expect(buildCard(PASS, pack, PASTE).clauses).toEqual([{ quotedText: law.quotedText, citation: law.citation, retrieved: "Text retrieved 2026-11-15", source: "Source file: docs/sources/x_2026-11-15.txt" }]);
  });
  it("R4.4: a passage shows the paste between its offsets", () => {
    const e = buildCard(PASS, pack, PASTE).evidence[0]!;
    expect(e).toEqual({ kind: "passage", text: "GENERAL PRICE LIST", start: 11, end: 29 });
    expect(TEXT.FROM_DOCUMENT).toBe("From the document");
  });
  it("R4.5: an absence shows Not found in the document and the Field description", () => {
    expect(buildCard(PV, pack, PASTE).evidence[0]).toEqual({ kind: "absent", description: "The statement" });
    expect(TEXT.NOT_FOUND).toBe("Not found in the document:");
  });
  it("R4.6: a review card shows one reason line per reason", () => {
    expect(buildCard(NHR, pack, PASTE).reviewLines).toEqual([
      "The text does not show this item clearly enough to decide: The statement",
      "There are no exact words in the text that settle this item.",
    ]);
  });
  it("R4.7: guidance is labelled Agency guidance, not law", () => {
    const c = buildCard(NHR, pack, PASTE);
    expect(c.guidance).toEqual([{ quotedText: "Guidance text.", citation: "Agency FAQ", retrieved: "Text retrieved 2026-11-15", source: "Source file: docs/sources/x_2026-11-15.txt" }]);
    expect(TEXT.GUIDANCE_LABEL).toBe("Agency guidance, not law");
  });
  it("R4.8: a Not applicable card is collapsed and shows its reading and label", () => {
    const c = buildCard(NA, pack, PASTE);
    expect(c.collapsed).toBe(true);
    expect([c.reading, c.verdictLabel]).toEqual(["Does not apply", "Not applicable"]);
    expect(buildCard(PASS, pack, PASTE).collapsed).toBe(false);
  });
  it("R4.9: the Verdict_Label is the verdictLine", () => {
    expect(buildCard({ ...PASS, verdictLine: "Pass" }, pack, PASTE).verdictLabel).toBe("Pass");
    expect(buildCard({ ...NA, verdictLine: "Not applicable, because you said: x" }, pack, PASTE).verdictLabel).toBe("Not applicable, because you said: x");
  });
  it("R5.1: Found", () => expect(cardReading(PASS)).toBe("Found"));
  it("R5.2: Missing", () => expect(cardReading(PV)).toBe("Missing"));
  it("R5.3: Needs a look", () => expect(cardReading(NHR)).toBe("Needs a look"));
  it("R5.4: Does not apply", () => expect(cardReading(NA)).toBe("Does not apply"));
  it("R5.5: See the clause", () => {
    expect(cardReading(result("pass"))).toBe("See the clause");
    expect(cardReading(result("possible_violation", { evidence: [passage("Intro line")] }))).toBe("See the clause");
  });
  it("R5.6: violation appears only after possible", () => {
    for (const s of allShellText()) for (const m of s.matchAll(/violation/gi)) expect(s.slice(Math.max(0, m.index - 9), m.index).toLowerCase(), s).toBe("possible ");
  });
  it("R5.7: no Forbidden_Word outside quotes", () => {
    for (const s of allShellText()) expect(containsForbiddenWord(s), s).toBe(false);
  });
  it("R7.2: one section per pack, in order, headed by name and jurisdiction", () => {
    const other = { ...pack, id: "q", name: "Other pack", jurisdiction: "Elsewhere" } as RulePack;
    const s = buildResultsScreen([{ pack, run: run(PASS) }, { pack: other, run: { ok: false, errors: [{ code: "field_status_missing", message: "x" }] } }], PASTE);
    expect(s.sections.map((x) => [x.packId, x.heading, x.error])).toEqual([["p", "Test pack (Test place)", null], ["q", "Other pack (Elsewhere)", TEXT.PACK_INPUT_ERROR]]);
    expect(s.sections[1]!.cards).toEqual([]);
    expect(s.disclaimer).toBe("This is information, not legal advice.");
  });
  it("R7.3: no Shell text speaks of what a court or agency may decide", () => {
    for (const s of allShellText()) expect(/\bcourt\b|\bdecide[sd]?\b.*\bagency\b|\bagency\b.*\b(decide|rule|find)s?\b|\byou will win\b|\bjudge\b/i.test(s), s).toBe(false);
  });
  it("R18.3: verdicts are named only by their 4 names and the 5 readings", () => {
    const readings = [PASS, PV, NHR, NA, result("pass")].map(cardReading);
    expect(new Set(readings)).toEqual(new Set(["Found", "Missing", "Needs a look", "Does not apply", "See the clause"]));
    for (const s of allShellText()) expect(/\b(fail(ed|s)?|violat(es|ed|ing)|compliant|illegal|unlawful)\b/i.test(s), s).toBe(false);
  });
});
// Revision 2.
import { requiredItem } from "../../browser/cards.ts";
import type { CheckDecl } from "../../src/types.ts";

const check = (id: string, reads: string[], scope: string[]) => ({ id, reads, scopeFields: scope }) as unknown as CheckDecl;
const pack2 = {
  ...pack,
  fields: [
    { id: "scope" as FieldId, type: "text", description: "Where the job is", absenceSearchTerms: ["x"] },
    { id: "f" as FieldId, type: "text", description: "The statement", absenceSearchTerms: ["x"] },
  ],
  checks: [check("c-pass", ["scope", "f"], ["scope"]), check("c-scope-only", ["scope"], ["scope"])],
} as unknown as RulePack;

describe("Verdict_Cards, revision 2", () => {
  it("R26.1: a card leads with what the law asks for", () => {
    expect(buildCard(PASS, pack2, PASTE).required).toBe("The statement");
  });
  it("R26.2: the Required_Item is the first read Field that is not a Scope_Field, or the first read Field", () => {
    expect(requiredItem(pack2.checks[0]!, pack2)).toBe("The statement");
    expect(requiredItem(pack2.checks[1]!, pack2)).toBe("Where the job is");
    expect(buildCard({ ...PASS, checkId: "missing-check" as CheckId }, pack2, PASTE).required).toBe("");
  });
  it("R24.1: the Summary_Line counts verdicts in the order of D5", () => {
    const s = buildResultsScreen([{ pack, run: run(PASS, NA, PV, NHR, { ...PASS, checkId: "x" as CheckId }) }], PASTE);
    expect(s.summary).toBe("1 possible violation, 1 needs human review, 2 pass, 1 not applicable");
    expect(buildResultsScreen([{ pack, run: run(PASS) }], PASTE).summary).toBe("1 pass");
    expect(buildResultsScreen([{ pack, run: { ok: false, errors: [{ code: "field_status_missing", message: "x" }] } }], PASTE).summary).toBe("No check could run.");
  });
});

describe("Verdict_Cards, revision 3", () => {
  const screen = (...rs: CheckResult[]) => buildResultsScreen([{ pack, run: run(...rs) }], PASTE);
  it("R35.1: with a possible violation the Headline is its count and the words possible violation", () => {
    expect(screen(PASS, PV, { ...PV, checkId: "y" as CheckId }).headline).toEqual({ tone: "possible_violation", count: 2, text: "2 possible violation", sub: null });
    expect(screen(PV).headline).toEqual({ tone: "possible_violation", count: 1, text: "1 possible violation", sub: null });
  });
  it("R35.2, spec 08 R5.2, R5.3: with no possible violation the Headline leads with the cards a person must look at, is No possible violation found only when all is settled, and with no card No check could run.", () => {
    expect(screen(PASS, NHR).headline).toEqual({ tone: "review", count: 1, text: "1 needs a person to look", sub: "No possible violation found" });
    expect(screen(PASS, NHR, { ...NHR, checkId: "z" as CheckId }).headline.text).toBe("2 need a person to look");
    expect(screen(PASS).headline).toEqual({ tone: "pass", count: null, text: "No possible violation found", sub: null });
    expect(screen(NA).headline).toEqual({ tone: "none", count: null, text: "No possible violation found", sub: null });
    expect(buildResultsScreen([{ pack, run: { ok: false, errors: [{ code: "field_status_missing", message: "x" }] } }], PASTE).headline).toEqual({ tone: "none", count: null, text: "No check could run.", sub: null });
  });
  it("R35.3: the line under the Headline lists the other verdicts in the order of D5, and is absent when there are none", () => {
    expect(screen(PASS, NA, PV, NHR, { ...PASS, checkId: "x" as CheckId }).rest).toBe("1 needs human review, 2 pass, 1 not applicable");
    expect(screen(PV).rest).toBeNull();
    expect(screen(PASS).rest).toBe("1 pass");
    for (const s of [TEXT.NO_PV_FOUND, TEXT.NO_CHECK_RAN]) expect(containsForbiddenWord(s)).toBe(false);
  });
});

// Revision 5.
const STEP = { checkId: "c-possible_violation", text: "You can ask for the list.", quote: "A quoted" };
describe("Verdict_Cards, revision 5: next steps", () => {
  it("R51.1: a possible violation card with a next step carries its text, quote and citation", () => {
    expect(buildCard(PV, pack, PASTE, 1, [STEP]).nextStep).toEqual({ text: STEP.text, quote: STEP.quote, citation: law.citation });
    const s = buildResultsScreen([{ pack, run: run(PV, PASS) }], PASTE, { nextSteps: [STEP] });
    expect(s.sections[0]!.cards.map((c) => c.nextStep)).toEqual([{ text: STEP.text, quote: STEP.quote, citation: law.citation }, null]);
    // A step for another Check, or a quote no clause of the card holds, gives none.
    expect(buildCard(PV, pack, PASTE, 1, [{ ...STEP, checkId: "other" }]).nextStep).toBeNull();
    expect(buildCard(PV, pack, PASTE, 1, [{ ...STEP, quote: "Not in the clause" }]).nextStep).toBeNull();
    expect(buildCard(PV, pack, PASTE).nextStep).toBeNull();
    expect(TEXT.NEXT_STEP_LABEL).toBe("What you can do");
  });
  it("R51.3: no next step on any other verdict", () => {
    for (const r of [PASS, NHR, NA]) expect(buildCard({ ...r, checkId: STEP.checkId as CheckId }, pack, PASTE, 1, [STEP]).nextStep, r.verdict).toBeNull();
  });
});

describe("Verdict_Cards, revision 5: results order", () => {
  const packOf = (id: string) => ({ ...pack, id, name: `Pack ${id}` }) as unknown as RulePack;
  const failed: RunResult = { ok: false, errors: [] } as unknown as RunResult;
  it("R52.2: pack sections are ordered by their most serious verdict, error sections last", () => {
    const s = buildResultsScreen(
      [
        { pack: packOf("a"), run: run(PASS, NA) },
        { pack: packOf("e"), run: failed },
        { pack: packOf("b"), run: run(NA, PV) },
        { pack: packOf("c"), run: run(PASS) },
        { pack: packOf("d"), run: run(NHR) },
      ],
      PASTE,
    );
    expect(s.sections.map((x) => x.packId)).toEqual(["b", "d", "a", "c", "e"]);
    expect(s.sections.flatMap((x) => x.cards.map((c) => c.number))).toEqual([1, 2, 3, 4, 5, 6]);
    expect(s.sections[0]!.cards.map((c) => c.verdict)).toEqual(["possible_violation", "not_applicable"]);
  });
});
