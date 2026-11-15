// TEST-ONLY rule pack. Not a real pack and not used by any app.
// It exists so the Repository_Check, the engine properties and the 200 ms budget test
// measure a pack built from real saved law text before specs 04 and 05 add real packs.
// Spec: ./spec/requirements.md
import type { CheckDecl, CheckId, CheckInput, CheckProposal, Clause, ClauseId, FieldDecl, FieldId, IsoDate, RemedyId, RulePack } from "../../../../src/types.ts";

const RETRIEVED = "2026-11-15" as IsoDate;
const LAW = "docs/sources/ca-lab-432.3_2026-11-15.txt";
const FAQ = "docs/sources/guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt";

export const C3 = "ca-lab-432.3-c3" as ClauseId;
export const M1 = "ca-lab-432.3-m1" as ClauseId;
export const FAQ_REMOTE = "ca-dlse-faq-remote" as ClauseId;
export const FAQ_LINK = "ca-dlse-faq-link" as ClauseId;

const clauses: Clause[] = [
  {
    id: C3,
    kind: "law",
    citation: "Cal. Lab. Code 432.3(c)(3)",
    quotedText: "(3) An employer with 15 or more employees shall include the pay scale for a position in any job posting.",
    retrievalDate: RETRIEVED,
    sourcePath: LAW,
    sourceUrl: "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=LAB&sectionNum=432.3",
  },
  {
    id: M1,
    kind: "law",
    citation: "Cal. Lab. Code 432.3(m)(1)",
    quotedText:
      "\u201CPay scale\u201D means a good faith estimate of the salary or hourly wage range that the employer reasonably expects to pay for the position upon hire.",
    retrievalDate: RETRIEVED,
    sourcePath: LAW,
    sourceUrl: "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=LAB&sectionNum=432.3",
  },
  {
    id: FAQ_REMOTE,
    kind: "guidance",
    citation: "California Labor Commissioner's Office, Pay Transparency FAQ (Aug 24, 2026)",
    quotedText:
      "The Labor Commissioner\u2019s Office interprets this to mean that the pay scale must be included in the job posting if the position may ever be filled in California, either in-person or remotely.",
    retrievalDate: RETRIEVED,
    sourcePath: FAQ,
    sourceUrl: "https://www.dir.ca.gov/dlse/california_equal_pay_act.htm",
  },
  {
    id: FAQ_LINK,
    kind: "guidance",
    citation: "California Labor Commissioner's Office, Pay Transparency FAQ (Aug 24, 2026)",
    quotedText: "No, the pay scale for a position must be included in a job posting itself.",
    retrievalDate: RETRIEVED,
    sourcePath: FAQ,
    sourceUrl: "https://www.dir.ca.gov/dlse/california_equal_pay_act.htm",
  },
];

export const PAY = "pay_scale" as FieldId;
export const SIZE = "employer_size" as FieldId;
export const LOCATION = "work_location" as FieldId;

export const SIZE_QUESTION = "Does this employer have 15 or more employees?";

const fields: FieldDecl[] = [
  {
    id: PAY,
    type: "money_range",
    description: "The salary or hourly wage range the posting states for the position.",
    absenceSearchTerms: ["pay scale", "pay range", "salary", "hourly", "per hour", "per year", "$"],
  },
  {
    id: SIZE,
    type: "number",
    description: "How many employees the employer has, if the posting says.",
    absenceSearchTerms: ["employees", "headcount", "staff of"],
    confirm: {
      question: SIZE_QUESTION,
      yesStatement: "This employer has 15 or more employees.",
      noStatement: "This employer has fewer than 15 employees.",
    },
  },
  {
    id: LOCATION,
    type: "location",
    description: "Where the job is performed, including whether it is remote.",
    absenceSearchTerms: ["location", "located", "remote", "california"],
  },
];

function inCalifornia(value: unknown): boolean {
  const v = String(value).toLowerCase();
  return v.includes("california") || v.includes("remote") || /(^|[^a-z])ca($|[^a-z])/.test(v);
}

/** Pure and fast: reads at most three Fields and never scans the Document. */
function payScaleInPosting(input: CheckInput): CheckProposal {
  const size = input.fields[SIZE];
  const location = input.fields[LOCATION];
  const pay = input.fields[PAY];
  if (size?.status === "confirmed" && size.answer === "no") {
    return { verdict: "not_applicable", clauseIds: [C3], evidence: [{ type: "confirmation", field: SIZE }], reason: "The rule applies to employers with 15 or more employees.", modelJudgment: false };
  }
  if (location?.status === "found" && !inCalifornia(location.value)) {
    return { verdict: "not_applicable", clauseIds: [C3], evidence: [{ type: "passage", span: location.passage }], reason: "The posting places the job outside California.", modelJudgment: false };
  }
  if (pay?.status === "found") {
    return { verdict: "pass", clauseIds: [C3, M1], evidence: [{ type: "passage", span: pay.passage }], reason: "The posting states a pay scale.", modelJudgment: false };
  }
  if (pay?.status === "absent") {
    return { verdict: "possible_violation", clauseIds: [C3, M1], evidence: [{ type: "absence", field: PAY }], reason: "No pay scale was found in the posting.", modelJudgment: false };
  }
  return { verdict: "needs_human_review", clauseIds: [C3, FAQ_REMOTE, FAQ_LINK], evidence: [], reason: "The pay scale could not be read with confidence.", modelJudgment: false };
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

export const caPayScaleTestPack: RulePack = {
  id: "test-ca-432-3",
  name: "TEST ONLY: California pay scale in job postings",
  jurisdiction: "California (test only)",
  version: "0.0.1-test",
  specPath: "skeleton/test/fixtures/packs/ca-432-3-test/spec",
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
      prefills: [
        { from: "report", key: "evidence" },
        { from: "report", key: "confirmations" },
        { from: "field", field: PAY },
      ],
    },
  ],
};
