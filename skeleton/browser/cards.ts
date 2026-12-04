// The card view model (spec 03 design, "Cards"). Pure: it reads a Report and the Pasted_Text only.
import type { RunResult } from "../src/engine.ts";
import { VERDICT_LINE } from "../src/reasons.ts";
import type { CheckDecl, CheckResult, Clause, ReviewReason, RulePack, Verdict } from "../src/types.ts";
import type { AppFeature, AppModule, CareRule, NextStep, WhyPerson } from "./app-config.ts";
import type { ExtractionPlan } from "../src/extract/plan.ts";
import { wordCheck, type WordCheck } from "./word-check.ts";
import { careLine, DISCLAIMER, lookHeadline, NO_CHECK_RAN, NO_PAY_FOUND, NO_PV_FOUND, PACK_INPUT_ERROR, REASON_LINES, RETRIEVED_PREFIX, SOURCE_PREFIX, type CardReading } from "./shell-text.ts";

export interface ClauseView {
  readonly quotedText: string;
  readonly citation: string;
  readonly retrieved: string;
  readonly source: string;
}

export type EvidenceView =
  | { readonly kind: "passage"; readonly text: string; readonly start: number; readonly end: number }
  | { readonly kind: "absent"; readonly description: string };

export interface VerdictCardView {
  /** The Card_Number, from 1 in display order (R36.2). 0 until the Results_Screen numbers it. */
  readonly number: number;
  readonly checkId: string;
  readonly verdict: Verdict;
  readonly reading: CardReading;
  readonly verdictLabel: string;
  /** The Required_Item (R26.1). */
  readonly required: string;
  readonly reason: string;
  readonly evidence: readonly EvidenceView[];
  readonly reviewLines: readonly string[];
  readonly clauses: readonly ClauseView[];
  readonly guidance: readonly ClauseView[];
  readonly collapsed: boolean;
  /** R51.1: a step the person can take, on a possible violation card only, or null. */
  readonly nextStep: NextStepView | null;
  /** Spec 08 R6: on a pass card, a sentence that asks the person to look, or null. */
  readonly care: string | null;
  /** Spec 08 R13: on a needs human review card whose statement was close, the law's words beside the text's. */
  readonly wordCheck: WordCheck | null;
  /** Spec 09 R5.4: on a needs human review card of the App's own sample, the 2 sides in plain words, or null. */
  readonly whyPerson?: { readonly forYou: string; readonly businessLabel: string; readonly forBusiness: string } | null;
}

export interface NextStepView {
  readonly text: string;
  /** A verbatim part of a law Clause the card quotes (R51.2). */
  readonly quote: string;
  readonly citation: string;
}

export interface PackSection {
  readonly packId: string;
  readonly heading: string;
  /** The number of law Clauses of the pack (R50.2). */
  readonly lawClauses: number;
  readonly error: string | null;
  readonly cards: readonly VerdictCardView[];
}

/** The Headline (R35.1, R35.2; spec 08 R5). `count` is set when the tone is possible_violation or review. */
export interface Headline {
  readonly tone: "possible_violation" | "review" | "pass" | "none";
  readonly count: number | null;
  readonly text: string;
  /** Spec 08 R5.2: "No possible violation found" under a review Headline, else null. */
  readonly sub: string | null;
}

export interface ResultsScreen {
  /** The Summary_Line (R24.1). */
  readonly summary: string;
  readonly headline: Headline;
  /** The line under the Headline (R35.3), or null when no other Verdict has a card. */
  readonly rest: string | null;
  /** The App_Feature, or null (R49.3, R49.4). */
  readonly feature: FeatureView | null;
  /** Spec 08 R10, R11: the App_Module, or null when no card has a line. */
  readonly module: ModuleView | null;
  readonly disclaimer: string;
  readonly sections: readonly PackSection[];
}

/** D2. */
export function cardReading(r: CheckResult): CardReading {
  if (r.verdict === "needs_human_review") return "Needs a look";
  if (r.verdict === "not_applicable") return "Does not apply";
  if (r.verdict === "pass" && r.evidence.some((e) => e.type === "passage")) return "Found";
  if (r.verdict === "possible_violation" && r.evidence.some((e) => e.type === "absence")) return "Missing";
  return "See the clause";
}

/** R6.1, R6.2. */
export function reasonLine(reason: ReviewReason, pack: RulePack): string {
  const line = REASON_LINES[reason.code];
  if (!line.includes("<description>")) return line;
  const field = reason.field === undefined ? undefined : pack.fields.find((f) => f.id === reason.field);
  if (field === undefined) return `${line.slice(0, line.indexOf(": "))}.`;
  return line.replace("<description>", field.description);
}

const clauseView = (c: Clause): ClauseView => ({
  quotedText: c.quotedText,
  citation: c.citation,
  retrieved: `${RETRIEVED_PREFIX}${c.retrievalDate}`,
  source: `${SOURCE_PREFIX}${c.sourcePath}`,
});

/** R26.2: the first Field the Check reads that is not a Scope_Field, or else the first Field it reads. */
export function requiredItem(check: Pick<CheckDecl, "reads" | "scopeFields">, pack: Pick<RulePack, "fields">): string {
  const id = check.reads.find((f) => !check.scopeFields.includes(f)) ?? check.reads[0];
  return pack.fields.find((f) => f.id === id)?.description ?? "";
}

export function buildCard(r: CheckResult, pack: RulePack, pastedText: string, number = 0, nextSteps: readonly NextStep[] = []): VerdictCardView {
  const check = (pack.checks ?? []).find((c) => c.id === r.checkId);
  // R51.1, R51.3: only on a possible violation, and only with a quote that a law Clause of the card holds.
  const step = r.verdict === "possible_violation" ? nextSteps.find((s) => s.checkId === r.checkId) : undefined;
  const from = step === undefined ? undefined : r.clauses.find((c) => c.kind === "law" && c.quotedText.includes(step.quote));
  return {
    number,
    checkId: r.checkId,
    verdict: r.verdict,
    reading: cardReading(r),
    verdictLabel: r.verdictLine,
    required: check === undefined ? "" : requiredItem(check, pack),
    reason: r.reason,
    evidence: r.evidence.map((e): EvidenceView => {
      if (e.type === "absence") return { kind: "absent", description: e.fieldDescription };
      const { start, end } = e.passage.span;
      return { kind: "passage", text: pastedText.slice(start, end), start, end };
    }),
    reviewLines: r.reasons.map((x) => reasonLine(x, pack)),
    clauses: r.clauses.map(clauseView),
    guidance: r.guidance.map(clauseView),
    collapsed: r.verdict === "not_applicable",
    nextStep: step === undefined || from === undefined ? null : { text: step.text, quote: step.quote, citation: from.citation },
    care: null,
    wordCheck: null,
  };
}

/** Spec 08 R13.1: the Word_Check of a needs human review card, from the first unsure statement Field it names. */
export function wordCheckOf(r: CheckResult, plan: ExtractionPlan | undefined, pastedText: string): WordCheck | null {
  if (plan === undefined || r.verdict !== "needs_human_review") return null;
  for (const reason of r.reasons) {
    if (reason.code !== "unsure_field" || reason.field === undefined) continue;
    const rule = plan.rules[reason.field];
    if (rule === undefined || rule.kind !== "statement") continue;
    const form = [...rule.quoteForms].sort((a, b) => b.length - a.length)[0];
    const w = form === undefined ? null : wordCheck(form, pastedText);
    if (w !== null) return w;
  }
  return null;
}

/** Spec 08 R6.1, R6.2: the Care_Note of a pass card. A rule that throws adds nothing. */
export function careOf(c: VerdictCardView, rules: readonly CareRule[], pastedText: string): string | null {
  if (c.verdict !== "pass") return null;
  const passages = c.evidence.flatMap((e) => (e.kind === "passage" ? [{ start: e.start, end: e.end, text: e.text }] : []));
  for (const rule of rules) {
    if (rule.checkId !== c.checkId) continue;
    try {
      const n = rule.note(pastedText, passages);
      if (n !== null && n.trim() !== "") return n;
    } catch {
      // A Care_Rule is a sign, not a check: one that fails says nothing.
    }
  }
  return null;
}

/** D5. */
export const VERDICT_RANK: Readonly<Record<Verdict, number>> = { possible_violation: 0, needs_human_review: 1, pass: 2, not_applicable: 3 };

/** R24.1, D18. */
export function summaryLine(cards: readonly { readonly verdict: Verdict }[]): string {
  const order = (Object.keys(VERDICT_RANK) as Verdict[]).sort((a, b) => VERDICT_RANK[a] - VERDICT_RANK[b]);
  const parts = order.map((v) => [cards.filter((c) => c.verdict === v).length, v] as const).filter(([n]) => n > 0).map(([n, v]) => `${n} ${VERDICT_LINE[v].toLowerCase()}`);
  return parts.length === 0 ? NO_CHECK_RAN : parts.join(", ");
}

/** R35.1 to R35.3, spec 08 R5: the pass tone only when every card is settled and none asks the person to look. */
export function headlineOf(cards: readonly { readonly verdict: Verdict; readonly care?: string | null }[]): { headline: Headline; rest: string | null } {
  const pv = cards.filter((c) => c.verdict === "possible_violation").length;
  const cared = cards.filter((c) => c.verdict === "pass" && c.care != null).length;
  const look = cards.filter((c) => c.verdict === "needs_human_review").length + cared;
  const others = cards.filter((c) => c.verdict !== "possible_violation");
  const counts = others.length === 0 ? null : summaryLine(others);
  const rest = cared === 0 ? counts : `${counts}. ${careLine(cared)}`;
  if (pv > 0) return { headline: { tone: "possible_violation", count: pv, text: `${pv} ${VERDICT_LINE.possible_violation.toLowerCase()}`, sub: null }, rest };
  if (look > 0) return { headline: { tone: "review", count: look, text: lookHeadline(look), sub: NO_PV_FOUND }, rest };
  if (cards.some((c) => c.verdict === "pass")) return { headline: { tone: "pass", count: null, text: NO_PV_FOUND, sub: null }, rest };
  if (cards.length > 0) return { headline: { tone: "none", count: null, text: NO_PV_FOUND, sub: null }, rest };
  return { headline: { tone: "none", count: null, text: NO_CHECK_RAN, sub: null }, rest: null };
}

/** One line of the App_Module, tied to its card. */
export interface ModuleLineView {
  readonly card: number;
  readonly text: string;
  /** Questions only: the clause's own words and citation, from the App's Next_Step for the Check. */
  readonly quote: string | null;
  readonly citation: string | null;
}
export interface ModuleView {
  readonly kind: "questions" | "ask";
  readonly heading: string;
  readonly intro: string;
  readonly label: string;
  readonly lines: readonly ModuleLineView[];
}

/** Spec 08 R10.1, R11.1: one line per card that needs something from the person, in card order. */
export function moduleOf(m: AppModule | undefined, cards: readonly VerdictCardView[], nextSteps: readonly NextStep[]): ModuleView | null {
  if (m === undefined) return null;
  const lines: ModuleLineView[] = [];
  for (const c of cards) {
    const needs = c.verdict === "possible_violation" || c.verdict === "needs_human_review" || (m.kind === "questions" && c.care !== null);
    if (!needs) continue;
    const line = m.lines.find((l) => l.checkId === c.checkId && (l.when === undefined || l.when === c.verdict));
    if (line === undefined || lines.some((l) => l.text === line.text)) continue;
    const step = m.kind === "questions" ? nextSteps.find((s) => s.checkId === c.checkId) : undefined;
    const clause = step === undefined ? undefined : c.clauses.find((k) => k.quotedText.includes(step.quote));
    lines.push({ card: c.number, text: line.text, quote: clause === undefined || step === undefined ? null : step.quote, citation: clause?.citation ?? null });
  }
  if (lines.length === 0) return null;
  return { kind: m.kind, heading: m.heading, intro: m.intro, label: m.kind === "questions" ? m.printLabel : m.copyLabel, lines };
}

/** What an App adds to its Results_Screen (revision 5). */
export interface ScreenExtras {
  readonly nextSteps?: readonly NextStep[];
  readonly feature?: AppFeature;
  readonly careRules?: readonly CareRule[];
  readonly module?: AppModule;
  readonly whyPerson?: readonly WhyPerson[];
  /** The App's sampleDocument, so whyPerson shows on the sample only. */
  readonly sample?: string;
}

/** The Lead's words (R49.4): the first passage of a pass card, or one line. */
export type LeadView = { readonly kind: "quote"; readonly text: string; readonly card: number } | { readonly kind: "line"; readonly text: string };

/** The App_Feature as the Results_Screen shows it (R49.3, R49.4). */
export type FeatureView =
  | { readonly kind: "print"; readonly label: string }
  | { readonly kind: "lead"; readonly heading: string; readonly info: string; readonly lead: LeadView };

/** R49.4: the first listed Check whose card is not not applicable gives the Lead. */
export function leadOf(cards: readonly VerdictCardView[], checkIds: readonly string[]): LeadView | null {
  for (const id of checkIds) {
    const c = cards.find((x) => x.checkId === id);
    if (c === undefined || c.verdict === "not_applicable") continue;
    const first = c.evidence.find((e) => e.kind === "passage");
    if (c.verdict === "pass" && first !== undefined && first.kind === "passage") return { kind: "quote", text: first.text, card: c.number };
    if (c.verdict === "possible_violation") return { kind: "line", text: NO_PAY_FOUND };
    return { kind: "line", text: c.reason };
  }
  return null;
}

function featureOf(f: AppFeature | undefined, cards: readonly VerdictCardView[]): FeatureView | null {
  if (f === undefined) return null;
  if (f.kind === "print") return { kind: "print", label: f.label };
  const lead = leadOf(cards, f.checkIds);
  return lead === null ? null : { kind: "lead", heading: f.heading, info: f.info, lead };
}

export type ScreenSection = { readonly pack: RulePack; readonly run: RunResult; readonly plan?: ExtractionPlan };

export function buildResultsScreen(sections: readonly ScreenSection[], pastedText: string, extras: ScreenExtras = {}): ResultsScreen {
  let n = 0;
  const rules = extras.careRules ?? [];
  // R36.2: one number per card, in the order the screen shows them.
  // R52.2: most serious first; error sections last; ties keep App_Config order (the sort is stable).
  // Spec 08: the Care_Notes and Word_Checks are added after the engine and the order, so they change neither.
  const built = buildSections(sections, pastedText, extras.nextSteps ?? [])
    .sort((a, b) => sectionRank(a) - sectionRank(b))
    .map((s) => ({ ...s, cards: s.cards.map((c) => { const card = { ...c, number: ++n }; const why = whyOf(card, extras, pastedText);
      // Spec 09 R5.4 (judge round 3): where the 2 sides are shown, they take the place of the generic reason lines.
      return { ...card, care: careOf(card, rules, pastedText), whyPerson: why, ...(why === null ? {} : { reviewLines: [] }) }; }) }));
  const cards = built.flatMap((s) => s.cards);
  return { summary: summaryLine(cards), ...headlineOf(cards), feature: featureOf(extras.feature, cards), module: moduleOf(extras.module, cards, extras.nextSteps ?? []), disclaimer: DISCLAIMER, sections: built };
}

/** Spec 09 R5.4: the 2 sides, only on the App's own sample and only on a needs human review card. */
function whyOf(c: VerdictCardView, extras: ScreenExtras, pastedText: string): { forYou: string; businessLabel: string; forBusiness: string } | null {
  if (c.verdict !== "needs_human_review" || extras.sample === undefined || pastedText !== extras.sample) return null;
  const w = (extras.whyPerson ?? []).find((x) => x.checkId === c.checkId);
  return w === undefined ? null : { forYou: w.forYou, businessLabel: w.businessLabel, forBusiness: w.forBusiness };
}

/** The D5 rank of the most serious Verdict of a section; 4 for a section with an error or no card. */
export function sectionRank(s: PackSection): number {
  return s.error !== null ? 4 : Math.min(4, ...s.cards.map((c) => VERDICT_RANK[c.verdict]));
}

function buildSections(sections: readonly ScreenSection[], pastedText: string, nextSteps: readonly NextStep[]): PackSection[] {
  return sections.map(({ pack, run, plan }) => {
      const heading = `${pack.name} (${pack.jurisdiction})`;
      const lawClauses = (pack.clauses ?? []).filter((c) => c.kind === "law").length;
      if (!run.ok) return { packId: pack.id, heading, lawClauses, error: PACK_INPUT_ERROR, cards: [] };
      const cards = run.report.results
        .map((r, i) => ({ card: { ...buildCard(r, pack, pastedText, 0, nextSteps), wordCheck: wordCheckOf(r, plan, pastedText) }, i }))
        .sort((a, b) => VERDICT_RANK[a.card.verdict] - VERDICT_RANK[b.card.verdict] || a.i - b.i)
        .map((x) => x.card);
      return { packId: pack.id, heading, lawClauses, error: null, cards };
  });
}