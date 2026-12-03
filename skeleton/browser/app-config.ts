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
    else if (!OBLIGATION_RE.test(f.excerpt)) out.push({ code: "featured_no_obligation", index });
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
  ];
}

/** The number of law Clauses of the App's Shipped_Packs (R50.3). */
export function lawClauseCount(config: Pick<AppConfig, "packs">): number {
  return config.packs.reduce((s, { pack }) => s + pack.clauses.filter((c) => c.kind === "law").length, 0);
}
