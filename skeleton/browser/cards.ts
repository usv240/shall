// The card view model (spec 03 design, "Cards"). Pure: it reads a Report and the Pasted_Text only.
import type { RunResult } from "../src/engine.ts";
import { VERDICT_LINE } from "../src/reasons.ts";
import type { CheckDecl, CheckResult, Clause, ReviewReason, RulePack, Verdict } from "../src/types.ts";
import type { AppFeature, NextStep } from "./app-config.ts";
import { DISCLAIMER, NO_CHECK_RAN, NO_PAY_FOUND, NO_PV_FOUND, PACK_INPUT_ERROR, REASON_LINES, RETRIEVED_PREFIX, SOURCE_PREFIX, type CardReading } from "./shell-text.ts";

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

/** The Headline (R35.1, R35.2). `count` is set only when the tone is possible_violation. */
export interface Headline {
  readonly tone: "possible_violation" | "pass" | "none";
  readonly count: number | null;
  readonly text: string;
}

export interface ResultsScreen {
  /** The Summary_Line (R24.1). */
  readonly summary: string;
  readonly headline: Headline;
  /** The line under the Headline (R35.3), or null when no other Verdict has a card. */
  readonly rest: string | null;
  /** The App_Feature, or null (R49.3, R49.4). */
  readonly feature: FeatureView | null;
  readonly disclaimer: string;
  readonly sections: readonly PackSection[];
}

/** D2. */
export function cardReading(r: CheckResult): CardReading {
  if (r.verdict === "needs_human_review") return "Cannot tell";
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
  };
}

/** D5. */
export const VERDICT_RANK: Readonly<Record<Verdict, number>> = { possible_violation: 0, needs_human_review: 1, pass: 2, not_applicable: 3 };

/** R24.1, D18. */
export function summaryLine(cards: readonly { readonly verdict: Verdict }[]): string {
  const order = (Object.keys(VERDICT_RANK) as Verdict[]).sort((a, b) => VERDICT_RANK[a] - VERDICT_RANK[b]);
  const parts = order.map((v) => [cards.filter((c) => c.verdict === v).length, v] as const).filter(([n]) => n > 0).map(([n, v]) => `${n} ${VERDICT_LINE[v].toLowerCase()}`);
  return parts.length === 0 ? NO_CHECK_RAN : parts.join(", ");
}

/** R35.1 to R35.3. */
export function headlineOf(cards: readonly { readonly verdict: Verdict }[]): { headline: Headline; rest: string | null } {
  const pv = cards.filter((c) => c.verdict === "possible_violation").length;
  const others = cards.filter((c) => c.verdict !== "possible_violation");
  const rest = others.length === 0 ? null : summaryLine(others);
  if (pv > 0) return { headline: { tone: "possible_violation", count: pv, text: `${pv} ${VERDICT_LINE.possible_violation.toLowerCase()}` }, rest };
  if (cards.length > 0) return { headline: { tone: "pass", count: null, text: NO_PV_FOUND }, rest };
  return { headline: { tone: "none", count: null, text: NO_CHECK_RAN }, rest: null };
}

/** What an App adds to its Results_Screen (revision 5). */
export interface ScreenExtras {
  readonly nextSteps?: readonly NextStep[];
  readonly feature?: AppFeature;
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

export function buildResultsScreen(sections: readonly { readonly pack: RulePack; readonly run: RunResult }[], pastedText: string, extras: ScreenExtras = {}): ResultsScreen {
  let n = 0;
  // R36.2: one number per card, in the order the screen shows them.
  // R52.2: most serious first; error sections last; ties keep App_Config order (the sort is stable).
  const built = buildSections(sections, pastedText, extras.nextSteps ?? [])
    .sort((a, b) => sectionRank(a) - sectionRank(b)).map((s) => ({ ...s, cards: s.cards.map((c) => ({ ...c, number: ++n })) }));
  const cards = built.flatMap((s) => s.cards);
  return { summary: summaryLine(cards), ...headlineOf(cards), feature: featureOf(extras.feature, cards), disclaimer: DISCLAIMER, sections: built };
}

/** The D5 rank of the most serious Verdict of a section; 4 for a section with an error or no card. */
export function sectionRank(s: PackSection): number {
  return s.error !== null ? 4 : Math.min(4, ...s.cards.map((c) => VERDICT_RANK[c.verdict]));
}

function buildSections(sections: readonly { readonly pack: RulePack; readonly run: RunResult }[], pastedText: string, nextSteps: readonly NextStep[]): PackSection[] {
  return sections.map(({ pack, run }) => {
      const heading = `${pack.name} (${pack.jurisdiction})`;
      const lawClauses = (pack.clauses ?? []).filter((c) => c.kind === "law").length;
      if (!run.ok) return { packId: pack.id, heading, lawClauses, error: PACK_INPUT_ERROR, cards: [] };
      const cards = run.report.results
        .map((r, i) => ({ card: buildCard(r, pack, pastedText, 0, nextSteps), i }))
        .sort((a, b) => VERDICT_RANK[a.card.verdict] - VERDICT_RANK[b.card.verdict] || a.i - b.i)
        .map((x) => x.card);
      return { packId: pack.id, heading, lawClauses, error: null, cards };
  });
}