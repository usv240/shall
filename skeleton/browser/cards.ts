// The card view model (spec 03 design, "Cards"). Pure: it reads a Report and the Pasted_Text only.
import type { RunResult } from "../src/engine.ts";
import type { CheckResult, Clause, ReviewReason, RulePack, Verdict } from "../src/types.ts";
import { DISCLAIMER, PACK_INPUT_ERROR, REASON_LINES, RETRIEVED_PREFIX, SOURCE_PREFIX, type CardReading } from "./shell-text.ts";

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
  readonly checkId: string;
  readonly verdict: Verdict;
  readonly reading: CardReading;
  readonly verdictLabel: string;
  readonly reason: string;
  readonly evidence: readonly EvidenceView[];
  readonly reviewLines: readonly string[];
  readonly clauses: readonly ClauseView[];
  readonly guidance: readonly ClauseView[];
  readonly collapsed: boolean;
}

export interface PackSection {
  readonly packId: string;
  readonly heading: string;
  readonly error: string | null;
  readonly cards: readonly VerdictCardView[];
}

export interface ResultsScreen {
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

export function buildCard(r: CheckResult, pack: RulePack, pastedText: string): VerdictCardView {
  return {
    checkId: r.checkId,
    verdict: r.verdict,
    reading: cardReading(r),
    verdictLabel: r.verdictLine,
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
  };
}

/** D5. */
export const VERDICT_RANK: Readonly<Record<Verdict, number>> = { possible_violation: 0, needs_human_review: 1, pass: 2, not_applicable: 3 };

export function buildResultsScreen(sections: readonly { readonly pack: RulePack; readonly run: RunResult }[], pastedText: string): ResultsScreen {
  return {
    disclaimer: DISCLAIMER,
    sections: sections.map(({ pack, run }) => {
      const heading = `${pack.name} (${pack.jurisdiction})`;
      if (!run.ok) return { packId: pack.id, heading, error: PACK_INPUT_ERROR, cards: [] };
      const cards = run.report.results
        .map((r, i) => ({ card: buildCard(r, pack, pastedText), i }))
        .sort((a, b) => VERDICT_RANK[a.card.verdict] - VERDICT_RANK[b.card.verdict] || a.i - b.i)
        .map((x) => x.card);
      return { packId: pack.id, heading, error: null, cards };
    }),
  };
}