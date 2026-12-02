// The Extraction_Plan of the FTC Funeral Rule pack (spec 03 design, "Funeral pack"). Every Quote_Form
// is cut from the Clause text in index.ts, so no law text is typed twice.
import type { ExtractionPlan } from "../../../../skeleton/src/extract/plan.ts";
import { TEXT_CAPTION, TEXT_CHOOSE_ONLY, TEXT_CONTAINER, TEXT_EMBALMING } from "./index.ts";

/** The text after `from` (without its first character, the opening quotation mark) up to `to`. */
function between(s: string, from: string, to: string): string {
  const i = s.indexOf(from);
  const j = s.indexOf(to, i + 1);
  if (i < 0 || j < 0) throw new Error("extraction plan: quoted statement not found in its clause");
  return s.slice(i + 1, j);
}

const CAPTION = between(TEXT_CAPTION, "\u201C", "\u201D");
const CO1 = between(TEXT_CHOOSE_ONLY, "\u201CThe goods", "\u201D");
const HOWEVER = between(TEXT_CHOOSE_ONLY, "\u201CHowever", "\u201D");
const [S1, S2, ...REST] = CO1.split(". ");
/** The sentence the Clause adds between the second and third sentences, ended with a full stop. */
const CO2 = `${S1}. ${S2}. ${HOWEVER}. ${REST.join(". ")}`;
/** CO2 with "and overhead" after "basic services". */
const CO3 = `${S1}. ${S2}. ${HOWEVER} and overhead. ${REST.join(". ")}`;
const EM1 = between(TEXT_EMBALMING, "\u201CExcept", "\u201D");
const LEFT_OUT = "Except in certain special cases, e";
/** EM1 with "except in certain special cases" left out, as the Clause allows. */
const EM2 = `E${EM1.slice(LEFT_OUT.length)}`;
/** Ends before the part the funeral home fills in, "(specify containers)". */
const AC1 = between(TEXT_CONTAINER, "\u201CIf you want", " (specify containers)");

export const ftcFuneralRulePlan: ExtractionPlan = {
  packId: "ftc-funeral-rule",
  rules: {
    caption: { kind: "statement", quoteForms: ["General Price List", "GENERAL PRICE LIST", "General price list", CAPTION] },
    choose_only_statement: { kind: "statement", quoteForms: [CO1, CO2, CO3] },
    embalming_statement: { kind: "statement", quoteForms: [EM1, EM2] },
    alternative_container_statement: { kind: "statement", quoteForms: [AC1] },
    embalming_price_line: { kind: "label_line", labels: ["Embalming", "EMBALMING"], needsAmount: true },
    direct_cremation_price_line: { kind: "label_line", labels: ["Direct cremation", "Direct Cremation", "DIRECT CREMATION"], needsAmount: true },
  },
};