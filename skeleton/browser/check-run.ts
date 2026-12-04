// One Check_Run (spec 03 design, "Check run"). Pure and deterministic: no storage, no network, no log.
import { runPack } from "../src/engine.ts";
import { extractFields } from "../src/extract/extract.ts";
import type { ExtractionPlan } from "../src/extract/plan.ts";
import { indexText } from "../src/extract/text-index.ts";
import { intakeError } from "../src/intake/intake-errors.ts";
import { MAX_DOCUMENT_CHARS, type Document, type IsoDate, type ValidatedPack } from "../src/types.ts";
import { validatePack } from "../src/validator.ts";
import type { AppConfig } from "./app-config.ts";
import { buildResultsScreen, type ResultsScreen, type ScreenExtras } from "./cards.ts";
import { EMPTY_PASTE, LOAD_FAILED } from "./shell-text.ts";

export interface LoadedPack {
  readonly pack: ValidatedPack;
  readonly plan: ExtractionPlan;
}

/** Revision 5: the ready state also keeps what the App adds to its Results_Screen (R51). */
export type ShellState = { readonly kind: "ready"; readonly packs: readonly LoadedPack[]; readonly extras?: ScreenExtras } | { readonly kind: "load_failed" };

export type CheckOutcome = { readonly kind: "message"; readonly text: string } | { readonly kind: "results"; readonly screen: ResultsScreen };

/** The browser's local calendar date (R3.1). */
export function localIsoDate(now: Date): IsoDate {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}` as IsoDate;
}

/** R3.1, R3.2. */
export function loadShell(config: AppConfig, today: IsoDate): ShellState {
  const packs: LoadedPack[] = [];
  for (const s of config.packs) {
    const v = validatePack(s.pack, today);
    if (!v.ok) return { kind: "load_failed" };
    packs.push({ pack: v.pack, plan: s.plan });
  }
  return { kind: "ready", packs, extras: { nextSteps: config.nextSteps, feature: config.feature, ...(config.careRules === undefined ? {} : { careRules: config.careRules }), ...(config.module === undefined ? {} : { module: config.module }), ...(config.whyPerson === undefined ? {} : { whyPerson: config.whyPerson, sample: config.sampleDocument }) } };
}

export interface CheckRunDeps {
  readonly runPack: typeof runPack;
}

/** R3.3 to R3.8. */
export function runCheckRun(state: ShellState, pastedText: string, deps: CheckRunDeps = { runPack }): CheckOutcome {
  if (state.kind === "load_failed") return { kind: "message", text: LOAD_FAILED };
  if (!/\S/u.test(pastedText)) return { kind: "message", text: EMPTY_PASTE };
  if (pastedText.length > MAX_DOCUMENT_CHARS) return { kind: "message", text: intakeError("document_too_long").message };
  const doc: Document = { origin: "pasted_text", text: pastedText };
  const index = indexText(pastedText);
  const sections = state.packs.map(({ pack, plan }) => ({
    pack,
    plan,
    run: deps.runPack(pack, doc, extractFields(doc, pack, plan, index), { mode: "person" }),
  }));
  return { kind: "results", screen: buildResultsScreen(sections, pastedText, state.extras) };
}