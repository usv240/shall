// The packs the pay-range App registers (spec 01 R11, spec 03 R17.5), in display order.
import type { ShippedPack } from "../../../skeleton/browser/app-config.ts";
import type { RulePack } from "../../../skeleton/src/types.ts";
import { caLab4323Plan } from "./ca-lab-432-3/extraction-plan.ts";
import { caLab4323 } from "./ca-lab-432-3/index.ts";
import { waRcw4958110Plan } from "./wa-rcw-49-58-110/extraction-plan.ts";
import { waRcw4958110 } from "./wa-rcw-49-58-110/index.ts";
import { nyLab194bPlan } from "./ny-lab-194-b/extraction-plan.ts";
import { nyLab194b } from "./ny-lab-194-b/index.ts";

export const packs: RulePack[] = [caLab4323, waRcw4958110, nyLab194b];
export const shipped: [ShippedPack, ...ShippedPack[]] = [
  { pack: caLab4323, plan: caLab4323Plan },
  { pack: waRcw4958110, plan: waRcw4958110Plan },
  { pack: nyLab194b, plan: nyLab194bPlan },
];