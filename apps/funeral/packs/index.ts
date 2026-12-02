// The packs the funeral App registers (spec 01 R11, spec 03 R17.5).
import type { ShippedPack } from "../../../skeleton/browser/app-config.ts";
import type { RulePack } from "../../../skeleton/src/types.ts";
import { ftcFuneralRulePlan } from "./ftc-funeral-rule/extraction-plan.ts";
import { ftcFuneralRule } from "./ftc-funeral-rule/index.ts";

export const packs: RulePack[] = [ftcFuneralRule];
export const shipped: [ShippedPack, ...ShippedPack[]] = [{ pack: ftcFuneralRule, plan: ftcFuneralRulePlan }];