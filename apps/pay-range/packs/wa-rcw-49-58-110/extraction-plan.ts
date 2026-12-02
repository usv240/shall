// The Extraction_Plan of the Washington pack (spec 03 design, "Washington pack").
import type { ExtractionPlan } from "../../../../skeleton/src/extract/plan.ts";
import { LOCATION_LABELS, SIZE_LABELS } from "../scope.ts";

export const waRcw4958110Plan: ExtractionPlan = {
  packId: "wa-rcw-49-58-110",
  rules: {
    pay_range: { kind: "pay_range" },
    benefits: { kind: "search_only" },
    employer_size: { kind: "label_line", labels: SIZE_LABELS, needsAmount: false },
    work_location: { kind: "label_line", labels: LOCATION_LABELS, needsAmount: false },
  },
};