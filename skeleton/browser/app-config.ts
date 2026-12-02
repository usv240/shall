// The App_Config (spec 03 design, "App_Config"). An App gives the Shell one of these. Task 6 adds the checks.
import type { ExtractionPlan } from "../src/extract/plan.ts";
import type { RulePack } from "../src/types.ts";

export interface ShippedPack {
  readonly pack: RulePack;
  readonly plan: ExtractionPlan;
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
}