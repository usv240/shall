// California pay scale in job postings (Cal. Lab. Code 432.3), promoted from spec 01's test-only pack.
// The 4 Clauses are copies of that pack's, with the same IDs,
// Citations, Quoted_Text, paths and source URLs. Spec: .kiro/specs/05-pay-range-ca-pack/requirements.md.
import type { CheckDecl, CheckId, CheckInput, CheckProposal, Clause, ClauseId, FieldDecl, FieldId, IsoDate, RemedyId, RulePack } from "../../../../skeleton/src/types.ts";
import { LOCATION, LOCATION_TERMS, scopeRows, SIZE, SIZE_TERMS, withdrawnPay } from "../scope.ts";

const RETRIEVED = "2026-11-15" as IsoDate;
const LAW = "docs/sources/ca-lab-432.3_2026-11-15.txt";
const FAQ = "docs/sources/guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt";
const LAW_URL = "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=LAB&sectionNum=432.3";
const FAQ_URL = "https://www.dir.ca.gov/dlse/california_equal_pay_act.htm";
const FAQ_CITATION = "California Labor Commissioner's Office, Pay Transparency FAQ (Aug 24, 2026)";

export const C3 = "ca-lab-432.3-c3" as ClauseId;
export const M1 = "ca-lab-432.3-m1" as ClauseId;
export const FAQ_REMOTE = "ca-dlse-faq-remote" as ClauseId;
export const FAQ_LINK = "ca-dlse-faq-link" as ClauseId;

const clauses: Clause[] = [
  { id: C3, kind: "law", citation: "Cal. Lab. Code 432.3(c)(3)", quotedText: "(3) An employer with 15 or more employees shall include the pay scale for a position in any job posting.", retrievalDate: RETRIEVED, sourcePath: LAW, sourceUrl: LAW_URL },
  { id: M1, kind: "law", citation: "Cal. Lab. Code 432.3(m)(1)", quotedText: "\u201CPay scale\u201D means a good faith estimate of the salary or hourly wage range that the employer reasonably expects to pay for the position upon hire.", retrievalDate: RETRIEVED, sourcePath: LAW, sourceUrl: LAW_URL },
  { id: FAQ_REMOTE, kind: "guidance", citation: FAQ_CITATION, quotedText: "The Labor Commissioner\u2019s Office interprets this to mean that the pay scale must be included in the job posting if the position may ever be filled in California, either in-person or remotely.", retrievalDate: RETRIEVED, sourcePath: FAQ, sourceUrl: FAQ_URL },
  { id: FAQ_LINK, kind: "guidance", citation: FAQ_CITATION, quotedText: "No, the pay scale for a position must be included in a job posting itself.", retrievalDate: RETRIEVED, sourcePath: FAQ, sourceUrl: FAQ_URL },
];

export const PAY = "pay_scale" as FieldId;

const fields: FieldDecl[] = [
  { id: PAY, type: "money_range", description: "The salary or hourly wage range the text states for the job", absenceSearchTerms: ["pay scale", "pay range", "salary", "hourly", "per hour", "per year", "$", "dollar", "thousand"] },
  { id: SIZE, type: "number", description: "How many employees the employer has", absenceSearchTerms: SIZE_TERMS },
  { id: LOCATION, type: "location", description: "Where the job is done", absenceSearchTerms: LOCATION_TERMS },
];

const REMOTE_REASON = "The Labor Commissioner's FAQ reads the law to cover remote jobs that may be filled in California. That is guidance, not law, so a person needs to look at this job.";

function payScaleInPosting(input: CheckInput): CheckProposal {
  const remote = (text: string): CheckProposal | null =>
    /\bremote\b/i.test(text) ? { verdict: "needs_human_review", clauseIds: [C3, FAQ_REMOTE], evidence: [], reason: REMOTE_REASON, modelJudgment: false } : null;
  const scoped = scopeRows(input, "CA", "California", [C3], remote);
  if (scoped !== null) return scoped;
  const pay = input.fields[PAY];
  if (pay?.status === "found") return withdrawnPay(input, pay.passage, [C3, M1]) ?? { verdict: "pass", clauseIds: [C3, M1], evidence: [{ type: "passage", span: pay.passage }], reason: "The text states a pay scale.", modelJudgment: false };
  if (pay?.status === "absent") return { verdict: "possible_violation", clauseIds: [C3, M1], evidence: [{ type: "absence", field: PAY }], reason: "No pay scale was found in the text.", modelJudgment: false };
  return { verdict: "needs_human_review", clauseIds: [C3, M1, FAQ_REMOTE, FAQ_LINK], evidence: [], reason: "The pay in the text could not be read as one range. A person needs to check it.", modelJudgment: false };
}

const checks: CheckDecl[] = [
  {
    id: "pay-scale-in-posting" as CheckId,
    implements: [C3, M1],
    cites: [FAQ_REMOTE, FAQ_LINK],
    reads: [PAY, SIZE, LOCATION],
    scopeFields: [SIZE, LOCATION],
    canPropose: ["pass", "possible_violation", "needs_human_review", "not_applicable"],
    run: payScaleInPosting,
  },
];

export const caLab4323: RulePack = {
  id: "ca-lab-432-3",
  name: "California pay scale in job postings",
  jurisdiction: "California",
  version: "1.0.0",
  specPath: ".kiro/specs/05-pay-range-ca-pack",
  ocrThreshold: 90,
  clauses,
  fields,
  checks,
  remedies: [
    {
      id: "complaint-labor-commissioner" as RemedyId,
      kind: "complaint_to_agency",
      recipient: "California Labor Commissioner's Office",
      reliesOn: [C3],
      prefills: [{ from: "report", key: "evidence" }, { from: "field", field: PAY }],
    },
  ],
};