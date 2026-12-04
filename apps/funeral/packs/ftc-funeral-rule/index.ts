// The FTC Funeral Rule pack: 4 required statements of a general price list (16 CFR Part 453).
// Spec: .kiro/specs/04-funeral-pack/requirements.md. Each Quoted_Text is a whole line of
// docs/sources/16-cfr-453_2026-11-15.txt (the caption line without its last "; and"), with every
// non-ASCII character written as an escape. The Quote_Forms in extraction-plan.ts are cut from
// these same constants, so the law text is typed once.
import type { CheckDecl, CheckId, CheckInput, CheckProposal, Clause, ClauseId, FieldDecl, FieldId, IsoDate, RemedyId, RulePack } from "../../../../skeleton/src/types.ts";
import { afterFirstPrice, blankContainers, captionInLine, deniesCremation, farFromPrice, firstSign, nearCremation, nearEmbalming, type At } from "./layout.ts";

const RETRIEVED = "2026-11-15" as IsoDate;
const SOURCE = "docs/sources/16-cfr-453_2026-11-15.txt";
const SOURCE_URL = "https://www.ecfr.gov/api/versioner/v1/full/2026-11-12/title-16.xml?part=453";

export const TEXT_CAPTION = "(2) A caption describing the list as a \u201Cgeneral price list\u201D";
export const TEXT_CHOOSE_ONLY =
  "(A) Place the following disclosure in the general price list, immediately above the prices required by \u00A7 453.2(b)(4) (ii) and (iii): \u201CThe goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected.\u201D Provided, however, that if the charge for \u201Cservices of funeral director and staff\u201D cannot be declined by the purchaser, the statement shall include the sentence: \u201CHowever, any funeral arrangements you select will include a charge for our basic services\u201D between the second and third sentences of the statement specified above herein. The statement may include the phrase \u201Cand overhead\u201D after the word \u201Cservices\u201D if the fee includes a charge for the recovery of unallocated funeral provider overhead;";
export const TEXT_EMBALMING =
  "(ii) Place the following disclosure on the general price list, required by \u00A7 453.2(b)(4), in immediate conjunction with the price shown for embalming: \u201CExcept in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial.\u201D The phrase \u201Cexcept in certain special cases\u201D need not be included in this disclosure if state or local law in the area(s) where the provider does business does not require embalming under any circumstances.";
export const TEXT_CONTAINER =
  "(2) Preventive requirements. To prevent these deceptive acts or practices, as well as the unfair or deceptive acts or practices defined in \u00A7 453.4(a)(1), funeral providers must place the following disclosure in immediate conjunction with the price range shown for direct cremations: \u201CIf you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition materials (with or without an outside covering). The containers we provide are (specify containers).\u201D This disclosure only has to be placed on the general price list if the funeral provider arranges direct cremations.";

export const C_CAPTION = "16-cfr-453.2-b-4-i-c-2" as ClauseId;
export const C_CHOOSE_ONLY = "16-cfr-453.4-b-2-i-a" as ClauseId;
export const C_EMBALMING = "16-cfr-453.3-a-2-ii" as ClauseId;
export const C_CONTAINER = "16-cfr-453.3-b-2" as ClauseId;

const clause = (id: ClauseId, citation: string, quotedText: string): Clause => ({
  id, kind: "law", citation, quotedText, retrievalDate: RETRIEVED, sourcePath: SOURCE, sourceUrl: SOURCE_URL,
});
const clauses: Clause[] = [
  clause(C_CAPTION, "16 CFR 453.2(b)(4)(i)(C)(2)", TEXT_CAPTION),
  clause(C_CHOOSE_ONLY, "16 CFR 453.4(b)(2)(i)(A)", TEXT_CHOOSE_ONLY),
  clause(C_EMBALMING, "16 CFR 453.3(a)(2)(ii)", TEXT_EMBALMING),
  clause(C_CONTAINER, "16 CFR 453.3(b)(2)", TEXT_CONTAINER),
];

export const CAPTION = "caption" as FieldId;
export const CHOOSE_ONLY = "choose_only_statement" as FieldId;
export const EMBALMING = "embalming_statement" as FieldId;
export const CONTAINER = "alternative_container_statement" as FieldId;
export const EMBALMING_PRICE = "embalming_price_line" as FieldId;
export const CREMATION_PRICE = "direct_cremation_price_line" as FieldId;

const fields: FieldDecl[] = [
  { id: CAPTION, type: "text", description: "A caption that calls the list a \"general price list\"", absenceSearchTerms: ["general price list", "price list"] },
  { id: CHOOSE_ONLY, type: "text", description: "The statement that you may choose only the items you desire", absenceSearchTerms: ["you may choose only", "choose only the items", "goods and services shown below"] },
  { id: EMBALMING, type: "text", description: "The statement that embalming is not required by law except in certain special cases", absenceSearchTerms: ["embalming is not required", "not required by law", "embalming may be necessary"] },
  { id: CONTAINER, type: "text", description: "The statement that you can use an alternative container for a direct cremation", absenceSearchTerms: ["you can use an alternative container", "alternative containers encase", "the containers we provide"] },
  { id: EMBALMING_PRICE, type: "text", description: "A line that gives the price of embalming", absenceSearchTerms: ["embalming $", "embalming: $", "embalming fee", "embalming charge", "price of embalming", "cost of embalming"] },
  { id: CREMATION_PRICE, type: "text", description: "A line that gives the price of a direct cremation", absenceSearchTerms: ["direct cremation $", "direct cremation: $", "direct cremation fee", "direct cremation charge", "price of direct cremation", "cost of direct cremation"] },
];

const NOT_A_GPL = "The text does not show that it is a general price list, so this rule may not apply.";
const SHOWN = "The price list shows this statement.";
const CLOSE = "Some words in the text are close to this statement but do not match it exactly.";

function review(ids: ClauseId[], reason: string): CheckProposal {
  return { verdict: "needs_human_review", clauseIds: ids, evidence: [], reason, modelJudgment: false };
}

function captionCheck(input: CheckInput): CheckProposal {
  const c = input.fields[CAPTION];
  if (c?.status === "found") {
    // Spec 09 R5.3 (D4, D12): the caption inside a sentence does not show that the list is titled this way.
    const sign = captionInLine(input.document.text, c.passage);
    if (sign !== null) return review([C_CAPTION], sign);
    return { verdict: "pass", clauseIds: [C_CAPTION], evidence: [{ type: "passage", span: c.passage }], reason: "The text shows the caption \"general price list\".", modelJudgment: false };
  }
  return review([C_CAPTION], "The text does not show that it is a general price list.");
}

function chooseOnlyCheck(input: CheckInput): CheckProposal {
  if (input.fields[CAPTION]?.status !== "found") return review([C_CHOOSE_ONLY], NOT_A_GPL);
  const s = input.fields[CHOOSE_ONLY];
  if (s?.status === "found") {
    // Spec 09 R5.3 (D9).
    const sign = afterFirstPrice(input.document.text, s.passage);
    if (sign !== null) return review([C_CHOOSE_ONLY], sign);
    return { verdict: "pass", clauseIds: [C_CHOOSE_ONLY], evidence: [{ type: "passage", span: s.passage }], reason: SHOWN, modelJudgment: false };
  }
  if (s?.status === "absent") return { verdict: "possible_violation", clauseIds: [C_CHOOSE_ONLY], evidence: [{ type: "absence", field: CHOOSE_ONLY }], reason: "This statement was not found in the price list.", modelJudgment: false };
  return review([C_CHOOSE_ONLY], CLOSE);
}

type Sign = (text: string, p: At) => string | null;

/** Checks 3 and 4: a statement required next to a price, once that price is shown. Spec 09 R5.3: `signs` turn a pass into needs human review. */
function statementNextToPrice(id: ClauseId, statement: FieldId, price: FieldId, what: string, signs: readonly Sign[]): (input: CheckInput) => CheckProposal {
  return (input) => {
    if (input.fields[CAPTION]?.status !== "found") return review([id], NOT_A_GPL);
    const s = input.fields[statement];
    if (s?.status === "found") {
      const sign = firstSign(input.document.text, s.passage, signs);
      if (sign !== null) return review([id], sign);
      return { verdict: "pass", clauseIds: [id], evidence: [{ type: "passage", span: s.passage }], reason: SHOWN, modelJudgment: false };
    }
    if (s?.status !== "absent") return review([id], CLOSE);
    const p = input.fields[price];
    if (p?.status === "found") {
      return {
        verdict: "possible_violation",
        clauseIds: [id],
        evidence: [{ type: "absence", field: statement }, { type: "passage", span: p.passage }],
        reason: `The price list shows a price for ${what}, and this statement was not found.`,
        modelJudgment: false,
      };
    }
    return review([id], `The price list does not show a price for ${what}.`);
  };
}

const EMBALMING_SIGNS: readonly Sign[] = [farFromPrice(/\bembalming\b/, "embalming", nearEmbalming)];
const CONTAINER_SIGNS: readonly Sign[] = [(text) => deniesCremation(text), blankContainers, farFromPrice(/\bdirect cremation\b/, "a direct cremation", nearCremation)];
const checks: CheckDecl[] = [
  { id: "gpl-caption" as CheckId, implements: [C_CAPTION], cites: [], reads: [CAPTION], scopeFields: [], canPropose: ["pass", "needs_human_review"], run: captionCheck },
  { id: "choose-only-statement" as CheckId, implements: [C_CHOOSE_ONLY], cites: [], reads: [CAPTION, CHOOSE_ONLY], scopeFields: [CAPTION], canPropose: ["pass", "possible_violation", "needs_human_review"], run: chooseOnlyCheck },
  { id: "embalming-statement" as CheckId, implements: [C_EMBALMING], cites: [], reads: [CAPTION, EMBALMING, EMBALMING_PRICE], scopeFields: [CAPTION], canPropose: ["pass", "possible_violation", "needs_human_review"], run: statementNextToPrice(C_EMBALMING, EMBALMING, EMBALMING_PRICE, "embalming", EMBALMING_SIGNS) },
  { id: "alternative-container-statement" as CheckId, implements: [C_CONTAINER], cites: [], reads: [CAPTION, CONTAINER, CREMATION_PRICE], scopeFields: [CAPTION], canPropose: ["pass", "possible_violation", "needs_human_review"], run: statementNextToPrice(C_CONTAINER, CONTAINER, CREMATION_PRICE, "direct cremation", CONTAINER_SIGNS) },
];

export const ftcFuneralRule: RulePack = {
  id: "ftc-funeral-rule",
  name: "FTC Funeral Rule: general price list",
  jurisdiction: "United States, federal",
  version: "1.0.0",
  specPath: ".kiro/specs/04-funeral-pack",
  ocrThreshold: 90,
  clauses,
  fields,
  checks,
  remedies: [
    {
      id: "request-to-funeral-home" as RemedyId,
      kind: "request_to_business",
      recipient: "The funeral home",
      reliesOn: [C_CAPTION, C_CHOOSE_ONLY, C_EMBALMING, C_CONTAINER],
      prefills: [{ from: "report", key: "pack_name" }, { from: "report", key: "citations" }, { from: "report", key: "evidence" }],
    },
  ],
};