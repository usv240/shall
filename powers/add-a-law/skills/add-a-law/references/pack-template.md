# Pack module template

A trimmed copy of the shape every Shall pack module has. Replace each `<...>`. Paths are from `apps/<app>/packs/<pack-id>/index.ts`.

```ts
import type { CheckDecl, CheckId, CheckInput, CheckProposal, Clause, ClauseId, FieldDecl, FieldId, IsoDate, RemedyId, RulePack } from "../../../../skeleton/src/types.ts";

const RETRIEVED = "<YYYY-MM-DD>" as IsoDate;
const SOURCE = "docs/sources/<file>.txt";
const SOURCE_URL = "<the URL in the file's header>";

export const A = "<clause-id>" as ClauseId;

const clauses: Clause[] = [
  { id: A, kind: "law", citation: "<citation>", quotedText: "<word for word from SOURCE>", retrievalDate: RETRIEVED, sourcePath: SOURCE, sourceUrl: SOURCE_URL },
];

export const PAY = "<field-id>" as FieldId;
const fields: FieldDecl[] = [
  // absenceSearchTerms: words whose absence lets the engine say plainly that the item is not there.
  { id: PAY, type: "money_range", description: "<what the field is, in plain words>", absenceSearchTerms: ["<term>"] },
];

function run(input: CheckInput): CheckProposal {
  const f = input.fields[PAY];
  if (f?.status === "found") return { verdict: "pass", clauseIds: [A], evidence: [{ type: "passage", span: f.passage }], reason: "<what the text shows>", modelJudgment: false };
  if (f?.status === "absent") return { verdict: "possible_violation", clauseIds: [A], evidence: [{ type: "absence", field: PAY }], reason: "<what was not found>", modelJudgment: false };
  return { verdict: "needs_human_review", clauseIds: [A], evidence: [], reason: "<why a person needs to look>", modelJudgment: false };
}

const checks: CheckDecl[] = [
  { id: "<check-id>" as CheckId, implements: [A], cites: [], reads: [PAY], scopeFields: [], canPropose: ["pass", "possible_violation", "needs_human_review"], run },
];

export const pack: RulePack = {
  id: "<pack-id>",
  name: "<plain name>",
  jurisdiction: "<jurisdiction>",
  version: "1.0.0",
  specPath: ".kiro/specs/<NN>-<app>-<short>-pack",
  ocrThreshold: 90,
  clauses,
  fields,
  checks,
  remedies: [{ id: "<remedy-id>" as RemedyId, kind: "complaint_to_agency", recipient: "<agency>", reliesOn: [A], prefills: [{ from: "report", key: "evidence" }] }],
};
```

Rules the validator enforces (spec 01): every clause is implemented or cited by a check; every check names only declared clauses and fields; a guidance clause is only ever cited, never implemented; no text holds a forbidden word.
