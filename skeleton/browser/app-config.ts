// The App_Config (spec 03 design, "App_Config"). An App gives the Shell one of these. Task 6 adds the checks.
import type { ExtractionPlan } from "../src/extract/plan.ts";
import { containsForbiddenWord } from "../src/words.ts";
import type { RulePack } from "../src/types.ts";
import type { InfoTerm } from "./info.ts";

export interface ShippedPack {
  readonly pack: RulePack;
  readonly plan: ExtractionPlan;
}

/** A footer link to another page of the site (R29.2). `href` is a relative path. */
export interface AppLink {
  readonly text: string;
  readonly href: string;
}

/** One law Clause per Shipped_Pack for the Root_Page, with an optional verbatim excerpt (R38.2). */
export interface FeaturedClause {
  readonly clauseId: string;
  readonly excerpt?: string;
}

export interface AppConfig {
  /** Display order (R1.1). */
  readonly packs: readonly [ShippedPack, ...ShippedPack[]];
  readonly title: string;
  /** One sentence on who the App is for. */
  readonly forWhom: string;
  /** "#" and 6 hexadecimal digits. */
  readonly accentColour: string;
  readonly sampleDocument: string;
  /** Not_Checked_Lines (D11). */
  readonly notChecked: readonly [string, ...string[]];
  /** Footer links: the other App and the Root_Page (R29.2). */
  readonly links: readonly AppLink[];
  /** One Featured_Clause per pack, in pack order (R38.2). */
  readonly featured: readonly [FeaturedClause, ...FeaturedClause[]];
  /** The App's own Info_Terms, each in the App_Config sentence, in the order they appear there (R41.9). */
  readonly infoTerms: readonly InfoTerm[];
  // ---------- Revision 5 (R49.1). Every word the Shell shows for one App comes from here. ----------
  /** The Header_Band's heading and Moment in the law serif or the UI sans (R49.2). */
  readonly voice: "law" | "ui";
  /** The Moment: 1 or 2 sentences in second person (R48, D36). */
  readonly moment: readonly [string, ...string[]];
  /** An optional figure, with its source from docs/brief.md or docs/sources.md (R48.4). */
  readonly fact?: Fact;
  readonly pasteLabel: string;
  readonly pasteHint: string;
  readonly samplePrompt: string;
  readonly checkLabel: string;
  /** A step the person can take on a possible violation card, with a verbatim excerpt of the clause (R51). */
  readonly nextSteps: readonly NextStep[];
  /** The one App_Feature (R49.3, R49.4). */
  readonly feature: AppFeature;
  /** The App's Panel on the Root_Page (R54.1). */
  readonly rootPanel: RootPanel;
  // ---------- Spec 08. ----------
  /** The figure the App page opens with: its own Field_Study count (spec 08 R4.3). */
  readonly lead?: LeadFigure;
  /** Spec 08 R6: signs that a pass may rest on a wrong reading. They run after the engine and change no verdict. */
  readonly careRules?: readonly CareRule[];
  /** Spec 09 R5.4: shown only when the pasted text is the App's sampleDocument, on needs human review cards. */
  readonly whyPerson?: readonly WhyPerson[];
  /** Spec 08 R10, R11: the App's own result section. */
  readonly module?: AppModule;
  /** Spec 08 R12: the clause and synthetic example of the Root_Sequence, on one App only. */
  readonly sequence?: SequenceConfig;
}

/** Spec 08 R4: a figure at display size, with the sentence that says what it counts and where it comes from. */
export interface LeadFigure {
  /** The figure itself, such as "16 of 77". */
  readonly figure: string;
  /** One sentence that says what the figure counts. */
  readonly text: string;
  /** The "needs a look" share or another plain line beside it. */
  readonly beside: string;
  readonly source: string;
  /** An https:// address that docs/sources.md holds. */
  readonly sourceHref: string;
  /** The date of the figure, as the page shows it. */
  readonly date: string;
}

/** Spec 08 R6. `note` reads only the Pasted_Text and the card's own passages, and returns a sentence or null. */
/** Spec 09 R5.4: the 2 sides of a needs human review card on the App's own sample, from a hearing record. */
export interface WhyPerson {
  readonly checkId: string;
  /** For the person reading the card. */
  readonly forYou: string;
  /** For the business, under its own label, which the App names. */
  readonly businessLabel: string;
  readonly forBusiness: string;
}

export interface CareRule {
  readonly checkId: string;
  readonly note: (text: string, passages: readonly { readonly start: number; readonly end: number; readonly text: string }[]) => string | null;
}

export interface ModuleLine {
  readonly checkId: string;
  /** The verdict this line is for; a line with none is for any card that needs something. */
  readonly when?: "possible_violation" | "needs_human_review" | "pass";
  readonly text: string;
}
export type AppModule =
  | { readonly kind: "questions"; readonly heading: string; readonly intro: string; readonly printLabel: string; readonly lines: readonly ModuleLine[] }
  | { readonly kind: "ask"; readonly heading: string; readonly intro: string; readonly copyLabel: string; readonly lines: readonly ModuleLine[] };

export interface SequenceConfig {
  readonly clauseId: string;
  readonly checkId: string;
  /** A short synthetic document; the page labels it as one. */
  readonly example: string;
}

export interface Fact {
  readonly text: string;
  readonly source: string;
  /** An https:// address that docs/brief.md or docs/sources.md holds. */
  readonly sourceHref: string;
}
export interface NextStep {
  readonly checkId: string;
  readonly text: string;
  readonly quote: string;
}
export type AppFeature =
  | { readonly kind: "print"; readonly label: string }
  | { readonly kind: "lead"; readonly heading: string; readonly info: string; readonly checkIds: readonly [string, ...string[]] };
export interface RootPanel {
  /** The App's document as the Root_Page's lead sentence names it, such as "a <document>" (R54.1, R1.6). */
  readonly document: string;
  readonly heading: string;
  readonly moment: string;
  readonly action: string;
  /** Spec 08 R4.1: the Root_Page opens with the Lead_Figure of the first App that sets one. */
  readonly figure?: LeadFigure;
  /** Spec 08 R4.2: how many people face this each year, from an official source. */
  readonly scale?: Fact;
  /** Spec 09 R6.2: the owner's own line, quoted from submission/personal-lines.md, with the source it rests on. It opens the Root_Page. */
  readonly personal?: Fact;
}
export const ACCENT_RE = /^#[0-9A-Fa-f]{6}$/;
/** The words the Root_Page marks in a Featured_Clause (D25). */
export const OBLIGATION_RE = /\b(shall|must)\b/i;

function luminance(hex: string): number {
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const ch = (i: number) => lin(parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * ch(1) + 0.7152 * ch(3) + 0.0722 * ch(5);
}

/** WCAG 2.2 contrast ratio: (L1 + 0.05) / (L2 + 0.05), with L1 the lighter colour. */
export function contrastRatio(hexA: string, hexB: string): number {
  const [a, b] = [luminance(hexA), luminance(hexB)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export type ConfigProblemCode =
  | "no_packs"
  | "blank_title"
  | "blank_for_whom"
  | "blank_sample"
  | "no_not_checked_lines"
  | "blank_not_checked_line"
  | "bad_accent"
  | "low_accent_contrast"
  | "blank_link_text"
  | "bad_link_href"
  | "featured_count"
  | "featured_unknown_clause"
  | "featured_not_law"
  | "featured_not_verbatim"
  | "featured_no_obligation"
  | "info_term_blank"
  | "info_term_not_in_sentence"
  | "info_text_rules"
  | "blank_moment"
  | "moment_too_long"
  | "bad_fact"
  | "blank_paste_label"
  | "blank_paste_hint"
  | "blank_sample_prompt"
  | "blank_check_label"
  | "next_step_unknown_check"
  | "next_step_not_verbatim"
  | "blank_next_step"
  | "bad_feature"
  | "blank_root_panel"
  | "clause_count_mismatch";

export interface ConfigProblem {
  readonly code: ConfigProblemCode;
  readonly index?: number;
}

const blank = (s: string) => !/[^\p{White_Space}]/u.test(s);

const BAD_CHARS = /[\u2013\u2014\u2212!]|\p{Extended_Pictographic}/u;
/** R41.6: null when an Info_Text is 1 or 2 plain sentences of fewer than 30 words with no accusing word, else why not. */
export function infoTextProblem(text: string): string | null {
  if (blank(text)) return "blank";
  const words = text.trim().split(/\s+/u).length;
  if (words >= 30) return `${words} words`;
  const sentences = text.trim().split(/(?<=[.?])\s+/u).length;
  if (!/[.?]$/u.test(text.trim()) || sentences > 2) return `${sentences} sentences`;
  if (containsForbiddenWord(text)) return "forbidden word";
  if (BAD_CHARS.test(text)) return "dash, emoji or exclamation mark";
  for (const m of text.matchAll(/violation/giu)) if (text.slice(Math.max(0, m.index - 9), m.index).toLowerCase() !== "possible ") return "violation";
  return null;
}

/** Pure. An empty list means the config is usable (R1.1 to R1.3). */
export function checkAppConfig(config: AppConfig): readonly ConfigProblem[] {
  const out: ConfigProblem[] = [];
  if (config.packs.length === 0) out.push({ code: "no_packs" });
  if (blank(config.title)) out.push({ code: "blank_title" });
  if (blank(config.forWhom)) out.push({ code: "blank_for_whom" });
  if (blank(config.sampleDocument)) out.push({ code: "blank_sample" });
  if (config.notChecked.length === 0) out.push({ code: "no_not_checked_lines" });
  config.notChecked.forEach((l, index) => {
    if (blank(l)) out.push({ code: "blank_not_checked_line", index });
  });
  config.links.forEach((l, index) => {
    if (blank(l.text)) out.push({ code: "blank_link_text", index });
    if (l.href === "" || l.href.includes(":") || l.href.startsWith("//") || /\s/.test(l.href)) out.push({ code: "bad_link_href", index });
  });
  if (config.featured.length !== config.packs.length) out.push({ code: "featured_count" });
  config.featured.forEach((f, index) => {
    const clause = config.packs[index]?.pack.clauses.find((c) => c.id === f.clauseId);
    if (clause === undefined) return void out.push({ code: "featured_unknown_clause", index });
    if (clause.kind !== "law") out.push({ code: "featured_not_law", index });
    if (f.excerpt === undefined) return;
    if (blank(f.excerpt) || !clause.quotedText.includes(f.excerpt)) out.push({ code: "featured_not_verbatim", index });
    // Spec 08 R10.4: an excerpt keeps a "shall" or "must" only when its clause has one.
    else if (OBLIGATION_RE.test(clause.quotedText) && !OBLIGATION_RE.test(f.excerpt)) out.push({ code: "featured_no_obligation", index });
  });
  config.infoTerms.forEach((t, index) => {
    if (blank(t.term)) out.push({ code: "info_term_blank", index });
    else if (!config.forWhom.includes(t.term)) out.push({ code: "info_term_not_in_sentence", index });
    if (infoTextProblem(t.text) !== null) out.push({ code: "info_text_rules", index });
  });
  if (!ACCENT_RE.test(config.accentColour)) out.push({ code: "bad_accent" });
  else if (contrastRatio(config.accentColour, "#FFFFFF") < 4.5) out.push({ code: "low_accent_contrast" });
  out.push(...checkAppWords(config));
  return out;
}

/** The sentences of a line, split after "." or "?" and a space. */
export function sentencesOf(line: string): string[] {
  return line.trim().split(/(?<=[.?])\s+/u).filter((s) => s !== "");
}
const tooLong = (line: string) => sentencesOf(line).some((s) => s.split(/\s+/u).length >= 30);

/** Revision 5 (R48.4, R49.1): the App's own words. */
function checkAppWords(config: AppConfig): ConfigProblem[] {
  const out: ConfigProblem[] = [];
  if (config.moment.length === 0) out.push({ code: "blank_moment" });
  config.moment.forEach((l, index) => {
    if (blank(l)) out.push({ code: "blank_moment", index });
    else if (tooLong(l)) out.push({ code: "moment_too_long", index });
  });
  if (config.moment.flatMap(sentencesOf).length > 2) out.push({ code: "moment_too_long" });
  const f = config.fact;
  if (f !== undefined && (blank(f.text) || blank(f.source) || !f.sourceHref.startsWith("https://") || /\s/.test(f.sourceHref) || tooLong(f.text))) out.push({ code: "bad_fact" });
  const l = config.lead;
  if (l !== undefined && ([l.figure, l.text, l.beside, l.source, l.date].some(blank) || !l.sourceHref.startsWith("https://") || /\s/.test(l.sourceHref) || tooLong(l.text) || tooLong(l.beside))) out.push({ code: "bad_fact" });
  const m = config.module;
  if (m !== undefined) {
    const label = m.kind === "questions" ? m.printLabel : m.kind === "ask" ? m.copyLabel : "";
    const checkIds = new Set(config.packs.flatMap(({ pack }) => (pack.checks ?? []).map((c) => c.id as string)));
    if (blank(m.heading) || blank(m.intro) || blank(label) || m.lines.length === 0 || m.lines.some((x) => blank(x.text) || !checkIds.has(x.checkId))) out.push({ code: "bad_feature" });
  }
  if (blank(config.pasteLabel)) out.push({ code: "blank_paste_label" });
  if (blank(config.pasteHint)) out.push({ code: "blank_paste_hint" });
  if (blank(config.samplePrompt)) out.push({ code: "blank_sample_prompt" });
  if (blank(config.checkLabel)) out.push({ code: "blank_check_label" });
  const checks = new Set(config.packs.flatMap(({ pack }) => (pack.checks ?? []).map((c) => c.id as string)));
  const ft = config.feature;
  const badFeature =
    (config.voice !== "law" && config.voice !== "ui") ||
    (ft.kind === "print" ? blank(ft.label) : ft.kind === "lead" ? blank(ft.heading) || infoTextProblem(ft.info) !== null || ft.checkIds.length === 0 || ft.checkIds.some((id) => !checks.has(id)) : true);
  if (badFeature) out.push({ code: "bad_feature" });
  // R51.2: each Next_Step names a Check and quotes, word for word, a law Clause that Check implements.
  config.nextSteps.forEach((s, index) => {
    if (blank(s.text) || blank(s.quote)) return void out.push({ code: "blank_next_step", index });
    const pack = config.packs.find(({ pack }) => (pack.checks ?? []).some((c) => c.id === s.checkId))?.pack;
    const check = pack?.checks?.find((c) => c.id === s.checkId);
    if (pack === undefined || check === undefined) return void out.push({ code: "next_step_unknown_check", index });
    if (!pack.clauses.some((c) => c.kind === "law" && check.implements.includes(c.id) && c.quotedText.includes(s.quote))) out.push({ code: "next_step_not_verbatim", index });
  });  // R50.3: the sentence states the number of law Clauses of the Shipped_Packs.
  const n = lawClauseCount(config);
  const stated = [...config.forWhom.matchAll(/\b(\d+) clauses?\b/gu)].map((m) => Number(m[1]));
  if (stated.length !== 1 || stated[0] !== n || !config.forWhom.includes(n === 1 ? "1 clause" : `${n} clauses`)) out.push({ code: "clause_count_mismatch" });
  const p = config.rootPanel;
  if (blank(p.document) || blank(p.heading) || blank(p.moment) || blank(p.action)) out.push({ code: "blank_root_panel" });
  else if (tooLong(p.moment)) out.push({ code: "moment_too_long" });
  return out;
}

/** Every App word of an App_Config, for the copy checks (P7, R48.3). */
export function appWords(c: AppConfig): string[] {
  const ft = c.feature;
  return [
    c.title, c.forWhom, ...c.notChecked, ...c.moment, c.pasteLabel, c.pasteHint, c.samplePrompt, c.checkLabel,
    ...(c.fact === undefined ? [] : [c.fact.text, c.fact.source]),
    ...(ft.kind === "print" ? [ft.label] : [ft.heading, ft.info]),
    c.rootPanel.document, c.rootPanel.heading, c.rootPanel.moment, c.rootPanel.action,
    ...c.nextSteps.map((s) => s.text),
    ...c.infoTerms.map((t) => t.text),
    ...(c.lead === undefined ? [] : [c.lead.figure, c.lead.text, c.lead.beside, c.lead.source, c.lead.date]),
    ...(c.module === undefined ? [] : [c.module.heading, c.module.intro, c.module.kind === "questions" ? c.module.printLabel : c.module.copyLabel, ...c.module.lines.map((x) => x.text)]),
  ];
}

/** The number of law Clauses of the App's Shipped_Packs (R50.3). */
export function lawClauseCount(config: Pick<AppConfig, "packs">): number {
  return config.packs.reduce((s, { pack }) => s + pack.clauses.filter((c) => c.kind === "law").length, 0);
}
