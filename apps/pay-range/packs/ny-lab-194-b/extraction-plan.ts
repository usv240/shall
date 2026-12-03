// The Extraction_Plan of the New York pack (spec 05-pay-range-ny-pack).
import type { ExtractionPlan } from "../../../../skeleton/src/extract/plan.ts";
import { LOCATION_LABELS, SIZE_LABELS } from "../scope.ts";

export const nyLab194bPlan: ExtractionPlan = {
  packId: "ny-lab-194-b",
  rules: {
    pay_range: { kind: "pay_range" },
    employer_size: { kind: "label_line", labels: SIZE_LABELS, needsAmount: false },
    work_location: { kind: "label_line", labels: LOCATION_LABELS, needsAmount: false },
  },
};
