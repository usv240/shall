// Washington wage or salary range in job postings (RCW 49.58.110). Each Quoted_Text is taken from
// docs/sources/wa-rcw-49.58.110_2026-11-15.txt, lines 13 and 23. Spec: .kiro/specs/05-pay-range-wa-pack/requirements.md.
import type { CheckDecl, CheckId, CheckInput, CheckProposal, Clause, ClauseId, FieldDecl, FieldId, IsoDate, RemedyId, RulePack } from "../../../../skeleton/src/types.ts";
import { LOCATION, LOCATION_TERMS, scopeRows, SIZE, SIZE_TERMS, withdrawnPay } from "../scope.ts";

const RETRIEVED = "2026-11-15" as IsoDate;
const SOURCE = "docs/sources/wa-rcw-49.58.110_2026-11-15.txt";
const SOURCE_URL = "https://app.leg.wa.gov/RCW/default.aspx?cite=49.58.110";

export const A_I = "wa-rcw-49.58.110-1-a-i" as ClauseId;
export const A_II = "wa-rcw-49.58.110-1-a-ii" as ClauseId;
export const SCOPE = "wa-rcw-49.58.110-3" as ClauseId;

const clause = (id: ClauseId, citation: string, quotedText: string): Clause => ({ id, kind: "law", citation, quotedText, retrievalDate: RETRIEVED, sourcePath: SOURCE, sourceUrl: SOURCE_URL });
const clauses: Clause[] = [
  clause(A_I, "RCW 49.58.110(1)(a)(i)", "The employer must disclose in each posting for each job opening: (i) The wage scale or salary range, except where the employer is offering only a fixed wage amount for the opening, the employer must disclose the fixed wage amount rather than a scale or range"),
  clause(A_II, "RCW 49.58.110(1)(a)(ii)", "(ii) a general description of all of the benefits and other compensation to be offered to the hired applicant."),
  clause(SCOPE, "RCW 49.58.110(3)", "This section only applies to employers with 15 or more employees."),
];

export const PAY = "pay_range" as FieldId;
export const BENEFITS = "benefits" as FieldId;

const fields: FieldDecl[] = [
  { id: PAY, type: "money_range", description: "The wage scale or salary range the text states for the job", absenceSearchTerms: ["wage", "salary", "pay range", "pay scale", "hourly", "per hour", "per year", "$", "dollar", "thousand"] },
  {
    id: BENEFITS,
    type: "text",
    description: "A general description of the benefits and other compensation for the job",
    absenceSearchTerms: ["benefit", "insurance", "401(k)", "401k", "retirement", "pension", "paid time off", "vacation", "sick leave", "parental leave", "holiday", "bonus", "commission", "equity", "stock option", "health", "dental", "tuition", "stipend", "perks", "compensation"],
  },
  { id: SIZE, type: "number", description: "How many employees the employer has", absenceSearchTerms: SIZE_TERMS },
  { id: LOCATION, type: "location", description: "Where the job is done", absenceSearchTerms: LOCATION_TERMS },
];

function payCheck(input: CheckInput): CheckProposal {
  const scoped = scopeRows(input, "WA", "Washington", [A_I, SCOPE]);
  if (scoped !== null) return scoped;
  const pay = input.fields[PAY];
  if (pay?.status === "found") return withdrawnPay(input, pay.passage, [A_I, SCOPE]) ?? { verdict: "pass", clauseIds: [A_I, SCOPE], evidence: [{ type: "passage", span: pay.passage }], reason: "The text states a pay range.", modelJudgment: false };
  if (pay?.status === "absent") return { verdict: "possible_violation", clauseIds: [A_I, SCOPE], evidence: [{ type: "absence", field: PAY }], reason: "No pay range was found in the text.", modelJudgment: false };
  return {
    verdict: "needs_human_review",
    clauseIds: [A_I, SCOPE],
    evidence: [],
    reason: "The pay may be a single amount, a shorthand amount such as \"$85k\", or more than one range. A person needs to check it.",
    modelJudgment: false,
  };
}

function benefitsCheck(input: CheckInput): CheckProposal {
  const scoped = scopeRows(input, "WA", "Washington", [A_II, SCOPE]);
  if (scoped !== null) return scoped;
  if (input.fields[BENEFITS]?.status === "absent") {
    return { verdict: "possible_violation", clauseIds: [A_II, SCOPE], evidence: [{ type: "absence", field: BENEFITS }], reason: "No description of benefits or other compensation was found in the text.", modelJudgment: false };
  }
  return {
    verdict: "needs_human_review",
    clauseIds: [A_II, SCOPE],
    evidence: [],
    reason: "The text mentions benefits or other pay. A person needs to check that it describes all of the benefits and other compensation.",
    modelJudgment: false,
  };
}

const checks: CheckDecl[] = [
  { id: "wa-pay-range" as CheckId, implements: [A_I, SCOPE], cites: [], reads: [PAY, SIZE, LOCATION], scopeFields: [SIZE, LOCATION], canPropose: ["pass", "possible_violation", "needs_human_review", "not_applicable"], run: payCheck },
  { id: "wa-benefits" as CheckId, implements: [A_II, SCOPE], cites: [], reads: [BENEFITS, SIZE, LOCATION], scopeFields: [SIZE, LOCATION], canPropose: ["possible_violation", "needs_human_review", "not_applicable"], run: benefitsCheck },
];

export const waRcw4958110: RulePack = {
  id: "wa-rcw-49-58-110",
  name: "Washington wage or salary range in job postings",
  jurisdiction: "Washington",
  version: "1.0.0",
  specPath: ".kiro/specs/05-pay-range-wa-pack",
  ocrThreshold: 90,
  clauses,
  fields,
  checks,
  remedies: [
    {
      id: "complaint-lni" as RemedyId,
      kind: "complaint_to_agency",
      recipient: "Washington State Department of Labor & Industries",
      reliesOn: [A_I, A_II, SCOPE],
      prefills: [{ from: "report", key: "evidence" }],
    },
  ],
};