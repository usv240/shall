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
}
export const ACCENT_RE = /^#[0-9A-Fa-f]{6}$/;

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
  | "bad_link_href";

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
  if (!ACCENT_RE.test(config.accentColour)) out.push({ code: "bad_accent" });
  else if (contrastRatio(config.accentColour, "#FFFFFF") < 4.5) out.push({ code: "low_accent_contrast" });
  return out;
}