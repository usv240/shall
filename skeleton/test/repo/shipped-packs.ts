// Shared helpers for the spec 03 repository tests on Shipped_Packs.
import { fileURLToPath } from "node:url";
import { loadShell, localIsoDate, runCheckRun } from "../../browser/check-run.ts";
import type { AppConfig } from "../../browser/app-config.ts";
import type { VerdictCardView } from "../../browser/cards.ts";
import { loadApps, loadShippedPacks } from "../apps.ts";

export const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
export const shipped = await loadShippedPacks(ROOT);
export const apps = await loadApps(ROOT);
export const TODAY = localIsoDate(new Date());

export function cardsFor(app: AppConfig, text: string): VerdictCardView[] {
  const out = runCheckRun(loadShell(app, TODAY), text);
  if (out.kind !== "results") throw new Error(`no results: ${out.text}`);
  return out.screen.sections.flatMap((s) => s.cards);
}

/** Copy problems of Requirement 18 for one string, or null. */
export function copyProblem(s: string): string | null {
  if (/\p{Extended_Pictographic}/u.test(s)) return "emoji";
  if (/[\u2013\u2014\u2212]/.test(s)) return "dash or minus sign";
  if (s.includes("!")) return "exclamation mark";
  return null;
}