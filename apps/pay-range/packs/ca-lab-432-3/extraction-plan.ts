// The Extraction_Plan of the California pack (spec 03 design, "California pack").
import type { ExtractionPlan } from "../../../../skeleton/src/extract/plan.ts";
import { LOCATION_LABELS, SIZE_LABELS } from "../scope.ts";

export const caLab4323Plan: ExtractionPlan = {
  packId: "ca-lab-432-3",
  rules: {
    pay_scale: { kind: "pay_range" },
    employer_size: { kind: "label_line", labels: SIZE_LABELS, needsAmount: false },
    work_location: { kind: "label_line", labels: LOCATION_LABELS, needsAmount: false },
  },
};