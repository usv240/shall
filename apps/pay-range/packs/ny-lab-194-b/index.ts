// New York compensation disclosure in job advertisements (N.Y. Lab. Law 194-b). Each Quoted_Text is taken from
// docs/sources/ny-lab-194-b_2026-11-15.txt. Spec: .kiro/specs/05-pay-range-ny-pack/requirements.md.
// The scope rows are written here and not taken from scope.ts, because the law reaches further than the text can show:
// this Check never proposes not applicable.
import type { CheckDecl, CheckId, CheckInput, CheckProposal, Clause, ClauseId, FieldDecl, FieldId, IsoDate, RemedyId, RulePack } from "../../../../skeleton/src/types.ts";
import { LOCATION, LOCATION_TERMS, SIZE, SIZE_TERMS, UNKNOWN_SCOPE, withdrawnPay } from "../scope.ts";

const RETRIEVED = "2026-11-15" as IsoDate;
const SOURCE = "docs/sources/ny-lab-194-b_2026-11-15.txt";
const SOURCE_URL = "https://www.nysenate.gov/legislation/laws/LAB/194-B";

export const ADVERTISE = "ny-lab-194-b-1-a-i" as ClauseId;
export const EMPLOYER = "ny-lab-194-b-6-b-i" as ClauseId;

const clause = (id: ClauseId, citation: string, quotedText: string): Clause => ({ id, kind: "law", citation, quotedText, retrievalDate: RETRIEVED, sourcePath: SOURCE, sourceUrl: SOURCE_URL });
const clauses: Clause[] = [
  clause(
    ADVERTISE,
    "N.Y. Lab. Law 194-b(1)(a)(i)",
    "No employer, employment agency, employee, or agent thereof shall advertise a job, promotion, or transfer opportunity that will physically be performed, at least in part, in the state of New York, including a job, promotion, or transfer opportunity that will physically be performed outside of New York but reports to a supervisor, office, or other work site in New York without disclosing the following: (i) the compensation or a range of compensation for such job, promotion, or transfer opportunity; and",
  ),
  clause(
    EMPLOYER,
    "N.Y. Lab. Law 194-b(6)(b)(i)",
    "(i) any person, corporation, limited liability company, association, labor organization or entity employing four or more employees in any occupation, industry, trade, business or service, or any agent thereof; and",
  ),
];

export const PAY = "pay_range" as FieldId;

const fields: FieldDecl[] = [
  { id: PAY, type: "money_range", description: "The compensation or range of compensation the text states for the job", absenceSearchTerms: ["wage", "salary", "compensation", "pay range", "pay scale", "hourly", "per hour", "per year", "commission", "$", "dollar", "thousand"] },
  { id: SIZE, type: "number", description: "How many employees the employer has", absenceSearchTerms: SIZE_TERMS },
  { id: LOCATION, type: "location", description: "Where the job is done", absenceSearchTerms: LOCATION_TERMS },
];

const IDS = [ADVERTISE, EMPLOYER];
const review = (reason: string): CheckProposal => ({ verdict: "needs_human_review", clauseIds: [...IDS], evidence: [], reason, modelJudgment: false });

function compensationCheck(input: CheckInput): CheckProposal {
  const size = input.fields[SIZE];
  const loc = input.fields[LOCATION];
  if (size?.status !== "found" || typeof size.value !== "number" || loc?.status !== "found") return review(UNKNOWN_SCOPE);
  const where = loc.value as { text: string; state?: string };
  if (where.state === undefined) return review("The text does not show whether the job is in New York.");
  if (where.state !== "NY") {
    return review(
      "The text places the job outside New York. The law also covers a job done outside New York that reports to a \"supervisor, office, or other work site in New York\", so a person needs to check it.",
    );
  }
  if (size.value < 4) {
    return review("The text says the employer has fewer than 4 employees. The law also covers an employment agent or recruiter of any size, so a person needs to check it.");
  }
  const pay = input.fields[PAY];
  if (pay?.status === "found") return withdrawnPay(input, pay.passage, [...IDS]) ?? { verdict: "pass", clauseIds: [...IDS], evidence: [{ type: "passage", span: pay.passage }], reason: "The text states a pay range.", modelJudgment: false };
  if (pay?.status === "absent") return { verdict: "possible_violation", clauseIds: [...IDS], evidence: [{ type: "absence", field: PAY }], reason: "No pay range was found in the text.", modelJudgment: false };
  return review("The pay may be a single amount, a shorthand amount such as \"$85k\", or more than one range. A person needs to check it.");
}

const checks: CheckDecl[] = [
  { id: "ny-compensation" as CheckId, implements: [ADVERTISE, EMPLOYER], cites: [], reads: [PAY, SIZE, LOCATION], scopeFields: [SIZE, LOCATION], canPropose: ["pass", "possible_violation", "needs_human_review"], run: compensationCheck },
];

export const nyLab194b: RulePack = {
  id: "ny-lab-194-b",
  name: "New York compensation disclosure in job advertisements",
  jurisdiction: "New York",
  version: "1.0.0",
  specPath: ".kiro/specs/05-pay-range-ny-pack",
  ocrThreshold: 90,
  clauses,
  fields,
  checks,
  remedies: [
    {
      id: "complaint-nysdol" as RemedyId,
      kind: "complaint_to_agency",
      recipient: "New York State Department of Labor",
      reliesOn: [ADVERTISE, EMPLOYER],
      prefills: [{ from: "report", key: "evidence" }],
    },
  ],
};
