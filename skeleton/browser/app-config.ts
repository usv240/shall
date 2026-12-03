// The App_Config (spec 03 design, "App_Config"). An App gives the Shell one of these. Task 6 adds the checks.
import type { ExtractionPlan } from "../src/extract/plan.ts";
import type { RulePack } from "../src/types.ts";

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
  | "featured_no_obligation";

export interface ConfigProblem {
  readonly code: ConfigProblemCode;
  readonly index?: number;
}

const blank = (s: string) => !/[^\p{White_Space}]/u.test(s);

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
  if (!ACCENT_RE.test(config.accentColour)) out.push({ code: "bad_accent" });
  else if (contrastRatio(config.accentColour, "#FFFFFF") < 4.5) out.push({ code: "low_accent_contrast" });
  return out;
}