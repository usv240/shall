# Design: 01-rule-pack-format

Status: draft for requirements revision 1 (approval pending). Requirement and property IDs refer to `requirements.md`.

## Overview

The skeleton package `@shall/skeleton` holds four pure parts and one test-time part:

| Part | File | Runs | Covers |
|---|---|---|---|
| Normalization | `src/normalize.ts` | everywhere | Verbatim, P13 |
| Evidence checking | `src/evidence.ts`, `src/absence.ts` | everywhere | R3.4, R7.3 to R7.7 |
| Pack_Validator | `src/validator.ts` | everywhere | R1, R2.3, R2.4, R3.2, R5.4, R9 |
| Check_Engine | `src/engine.ts`, `src/runner/*.ts` | server (Node) | R3.3 to R3.5, R6, R7, R8, R10 |
| Repository_Check | `repo-check/*.ts` | tests only (Node) | R2.2, R2.5 to R2.7, R11 |

`src/` has no runtime dependencies and no I/O. Only `src/runner/worker.ts` and `repo-check/` import Node modules. Packs live with their apps, in `apps/<app>/packs/<pack-id>/index.ts`, and each app exports its packs from `apps/<app>/packs/index.ts`. The skeleton never imports an app at runtime. Its repository tests find the app pack registries with a glob.

```
skeleton/
  src/  types.ts normalize.ts evidence.ts absence.ts validator.ts engine.ts
        reasons.ts words.ts index.ts runner/{runner.ts,inline.ts,worker.ts}
  repo-check/  manifest.ts sources.ts pack-spec.ts repo-reader.ts index.ts
  test/  arbitraries.ts  unit/*.test.ts  property/*.property.test.ts  repo/*.test.ts
```

Data flow for one document:

```
Document + Extraction_Result --> Check_Engine(ValidatedPack)
   for each Check, in order:
     runner.run(check, input) --> CheckProposal | CheckFailure
     evaluate(proposal) --> CheckResult (final Verdict, reasons, evidence, clauses)
   --> Report
```

## Types

All types are in `src/types.ts`. IDs are branded strings so that a Field ID cannot be passed where a Clause_Id is expected.

```ts
type Brand<T, B> = T & { readonly __brand: B };
export type ClauseId = Brand<string, "ClauseId">;   // /^[a-z0-9][a-z0-9.-]*$/
export type FieldId = Brand<string, "FieldId">;
export type CheckId = Brand<string, "CheckId">;
export type RemedyId = Brand<string, "RemedyId">;
export type IsoDate = Brand<string, "IsoDate">;     // YYYY-MM-DD

export type Verdict = "pass" | "possible_violation" | "needs_human_review" | "not_applicable";
export type ClauseKind = "law" | "guidance";

export interface Clause {
  id: ClauseId; kind: ClauseKind; citation: string; quotedText: string;
  retrievalDate: IsoDate;
  sourcePath: string;   // repo-relative, under docs/sources/, ends in .txt
  sourceUrl: string;
}

export type FieldType = "text" | "money" | "money_range" | "boolean" | "location" | "list";
export interface FieldDecl {
  id: FieldId; type: FieldType; description: string;
  absenceSearchTerms: readonly [string, ...string[]];
}

export interface CheckDecl {
  id: CheckId;
  implements: readonly [ClauseId, ...ClauseId[]];  // law clauses
  cites: readonly ClauseId[];                      // guidance clauses
  reads: readonly FieldId[];
  scopeFields: readonly FieldId[];                 // subset of reads
  canPropose: readonly Verdict[];
  run: (input: CheckInput) => CheckProposal;       // pure, synchronous
}

export type ReportKey = "pack_name" | "possible_violations" | "review_items" | "citations" | "evidence";
export interface RemedyDecl {
  id: RemedyId; kind: "request_to_business" | "complaint_to_agency";
  recipient: string; reliesOn: readonly ClauseId[];
  prefills: readonly ({ from: "field"; field: FieldId } | { from: "report"; key: ReportKey })[];
  officialFormUrl?: string;
}   // There is no send, submit or endpoint property (R5.3).

export interface RulePack {
  id: string; name: string; jurisdiction: string; version: string;
  specPath: string;            // e.g. ".kiro/specs/04-funeral-pack"
  ocrThreshold: number;        // 0..100, Textract confidence scale
  clauses: readonly Clause[]; fields: readonly FieldDecl[];
  checks: readonly CheckDecl[]; remedies: readonly RemedyDecl[];
}
export type ValidatedPack = Brand<RulePack, "ValidatedPack">;

export type Origin = "pasted_text" | "html" | "pdf_text_layer" | "ocr";
export interface OcrWord {
  text: string; page: number; confidence: number;
  box: { left: number; top: number; width: number; height: number }; // page ratios 0..1
  start: number; end: number;  // offsets in Document.text, UTF-16 code units
}
export type Document =
  | { origin: Exclude<Origin, "ocr">; text: string }
  | { origin: "ocr"; text: string; words: readonly OcrWord[] };

export type FieldStatus =
  | { status: "found"; value: unknown; passage: Span }
  | { status: "absent" }
  | { status: "unsure" };
export interface Span { start: number; end: number; text: string }
export type ExtractionResult = Readonly<Record<string, FieldStatus>>;

export interface CheckInput {
  document: Pick<Document, "text" | "origin">;
  fields: Readonly<Record<string, FieldStatus>>;   // only the Fields in `reads`
}

export type EvidenceProposal =
  | { type: "passage"; span: Span }
  | { type: "absence"; field: FieldId };
export interface CheckProposal {
  verdict: Verdict;
  clauseIds: readonly ClauseId[];   // which implemented or cited Clauses it relies on
  evidence: readonly EvidenceProposal[];
  reason: string;                   // plain text by the pack author
  modelJudgment: boolean;
}

export type ReviewReason =
  | "unsure_field" | "model_judgment_only" | "missing_or_invalid_evidence"
  | "scope_not_confirmed" | "low_ocr_confidence" | "absence_contradicted"
  | "guidance_only" | "check_error";

export interface AcceptedPassage { span: Span; boxes: readonly { page: number; box: OcrWord["box"] }[] }
export type AcceptedEvidence =
  | { type: "passage"; passage: AcceptedPassage }
  | { type: "absence"; field: FieldId; fieldDescription: string };

export interface CheckResult {
  checkId: CheckId;
  verdict: Verdict;
  proposed: Verdict | null;         // null when the Check failed
  reasons: readonly ReviewReason[]; // non-empty iff verdict is needs_human_review
  clauses: readonly Clause[];       // copied from the pack, never from the proposal
  guidance: readonly Clause[];      // cited guidance quoted for review results
  evidence: readonly AcceptedEvidence[];
  reason: string;
}

export interface Report {
  packId: string; packVersion: string; origin: Origin;
  results: readonly CheckResult[];  // pack order; no timestamps, so Reports compare equal
}
```

The UI strings for each `ReviewReason` live in `src/reasons.ts`, worded as in R6.5.

## Normalization (`src/normalize.ts`)

`normalize(s: string): string` applies the six steps of the Verbatim definition in order:

1. `s.normalize("NFKC")`.
2. Remove `\u00AD`.
3. Replace `/(\p{L})[\u002D\u2010][ \t]*(?:\r\n|[\n\r\u0085\u2028\u2029])\s*(?=\p{L})/gu` with `$1`. NFKC has already mapped U+2011 to U+2010.
4. Replace `[\u2018\u2019]` with `'` and `[\u201C\u201D]` with `"`.
5. Replace `[\u2010\u2013\u2014\u2212]` with `-`.
6. Replace `/\s+/gu` with a single space.

Step 3 runs before step 5, so an em dash at a line end is never joined to the next word. Steps 4 to 6 only produce ASCII, which NFKC leaves alone, and step 6 leaves no line breaks for step 3. So a second pass changes nothing (P13).

`verbatimEqual(a, b) = normalize(a) === normalize(b)`.
`containsVerbatim(hay, needle) = normalize(hay).includes(normalize(needle))`.
`foldForSearch(s) = normalize(s).toUpperCase().toLowerCase()`. This is the case-insensitive comparison the Absence_Search uses. Upper-casing first maps "ß" to "SS" and then to "ss".

## Evidence checking (`src/evidence.ts`, `src/absence.ts`)

`checkPassage(doc, span, threshold)` gives `{ ok: true, passage } | { ok: false, cause }`:

- `cause: "bad_offsets"` if `0 <= start < end <= text.length` fails.
- `cause: "not_verbatim"` if `!verbatimEqual(doc.text.slice(start, end), span.text)`.
- On an OCR Document, the overlapping words are those with `w.start < end && start < w.end`. `boxes` lists them in order. `cause: "low_ocr_confidence"` if any has `confidence < threshold`.

`checkAbsence(doc, field, extraction, threshold)` gives `{ ok: true } | { ok: false, cause }`:

- `cause: "not_read"` if the Check does not read the Field.
- `cause: "not_absent"` if the status is not `absent`.
- `cause: "absence_contradicted"` if any `foldForSearch(doc.text).includes(foldForSearch(term))`.
- `cause: "low_ocr_confidence"` on an OCR Document if any word in the whole Document is below the threshold (R7.5).

Field passages go through `checkPassage` too. A found Field whose passage fails with `bad_offsets` or `not_verbatim` is treated as unsure (R3.4). One that fails with `low_ocr_confidence` adds that reason when a Check reads it.

## Pack_Validator (`src/validator.ts`)

```ts
validatePack(pack: RulePack, today: IsoDate):
  | { ok: true; pack: ValidatedPack; trace: TraceTable }
  | { ok: false; failures: readonly ValidationFailure[] };

interface ValidationFailure { code: ValidationCode; item: string; message: string }
interface TraceTable { clauseToChecks: Record<string, CheckId[]>; checkToClauses: Record<string, ClauseId[]> }
```

It never throws and it collects every failure (R1.3). `today` is passed in, so tests are deterministic. The `ValidationCode` values map one to one onto the rules:

| Code | Rule |
|---|---|
| `missing_member` | R1.1: an empty required list or string |
| `duplicate_id` | R1.4 |
| `ocr_threshold_range` | R1.4 |
| `bad_clause_id`, `empty_citation`, `empty_quoted_text` | R2.4 |
| `bad_retrieval_date`, `future_retrieval_date` | R2.3 |
| `source_path_not_txt` | the design rule that Verbatim search runs on `.txt` sources |
| `no_absence_terms` | R3.2 |
| `law_clause_unimplemented`, `guidance_clause_uncited` | R9.1 |
| `check_implements_none`, `check_implements_guidance`, `unknown_clause` | R9.2 |
| `unknown_field`, `scope_field_not_read` | R9.3 |
| `remedy_unknown_clause`, `remedy_guidance_clause`, `remedy_unknown_field` | R5.4 |

Only `validatePack` creates a `ValidatedPack`, through a cast. `runPack` accepts nothing else (R1.2).

## Check_Engine (`src/engine.ts`)

```ts
runPack(pack: ValidatedPack, doc: Document, extraction: ExtractionResult,
        opts: { runner: CheckRunner; logger?: CountLogger }):
  Promise<{ ok: true; report: Report } | { ok: false; errors: readonly InputError[] }>;
```

**Input checks (R3.1, R3.3).** These return `ok: false` and do not run any Check:

- a missing, extra or malformed Field status;
- OCR words out of order, overlapping or outside the text;
- non-whitespace text outside every OCR word.

**Evaluation of one Check.** All applicable reasons are collected, not just the first:

1. Call `runner.run(check, input)`. The input holds only the Fields in `reads` (R3.5). The result is a failure (`throw` or `timeout`), or a proposal. A proposal is also treated as a Check error if its verdict is not in `canPropose`, it names a Clause the Check neither implements nor cites, or its `reason` contains a forbidden word (R10.4).
2. Add `unsure_field` if any read Field is unsure, or found with a bad passage (R8.1).
3. Add `low_ocr_confidence` if a read found Field's passage overlaps a word below the threshold (R7.4).
4. Add `model_judgment_only` if `modelJudgment` is true (R8.2).
5. Add `scope_not_confirmed` if any Scope_Field is unsure or absent. The exception is a `not_applicable` proposal with an accepted passage (R8.4).
6. Check every proposed Evidence_Item. Any rejected item adds its cause: `low_ocr_confidence`, `absence_contradicted`, or `missing_or_invalid_evidence` for the other causes. This is stricter than R7. One bad item downgrades the whole result, even when another item is good.
7. Apply the verdict rules:
   - `pass` needs one or more accepted items (R6.2).
   - `not_applicable` needs one or more accepted passages (R6.3).
   - `possible_violation` needs one or more accepted items (R7.7) and one or more law Clause IDs in `clauseIds`. If it names only guidance Clauses, add `guidance_only` (R7.2).
8. If there are any reasons, the verdict is `needs_human_review`. Otherwise it is the proposed verdict. The engine never produces any other verdict (R8.3, P8).
9. `clauses` comes from `pack.clauses` by ID: the law Clauses named, for any verdict. `guidance` holds the cited guidance Clauses, filled only for `needs_human_review` (R6.5, R7.1).

The Report has no clock values, and evaluation is pure. For Checks that finish in time, the same inputs therefore give a deep-equal Report (R10.2).

**Logging (R10.5).** `CountLogger.log(event: { name: EngineEvent; checks: number; verdicts: Record<Verdict, number>; ms: number })` takes only numbers and fixed names, so there is no way to pass document text.

## Check runners (`src/runner/`)

```ts
interface CheckRunner {
  run(check: CheckDecl, input: CheckInput, limitMs: number):
    Promise<{ ok: true; proposal: CheckProposal } | { ok: false; failure: "throw" | "timeout" }>;
}
export const CHECK_TIME_LIMIT_MS = 2000;  // R10.3
```

- **`WorkerRunner`** (production, Node). This runner can stop a check that never returns. It runs Checks in a `node:worker_threads` Worker that loads the pack module from its registry specifier. A 2,000 ms timer is armed per Check. On timeout it terminates the worker, records `timeout`, starts a fresh worker and goes on with the next Check.
- **`InlineRunner`** (tests and the browser). It calls `run` directly and measures the time with `performance.now()`. A run over 2,000 ms is reported as `timeout` after it returns. It cannot stop an endless loop, so it is not used in production.

Property tests use a `ScriptedRunner` from `test/arbitraries.ts`, which returns generated proposals, throws, or reports a timeout on request. No real time passes.

## Repository_Check (`repo-check/`)

It reads files through `RepoReader { read(path): Promise<Uint8Array | null>; list(dir): Promise<string[]> }`. `nodeRepoReader(root)` serves the real repo. `memoryRepoReader(files)` serves generated repos in property tests. Each function returns `RepoFailure[]`, and an empty list means pass.

**Source manifest (`manifest.ts`; R2.6, R2.7).** `parseManifest(sourcesMd)` reads the one fenced block tagged `sha256` in `docs/sources.md`. Each line is `<64 lowercase hex>  <repo-relative path>`. `checkManifest(reader)`:

- hashes every listed file with `node:crypto` SHA-256 and reports `missing_source` or `hash_mismatch`;
- lists `docs/sources/` and reports `unlisted_source` for any file not in the block;
- reports `bad_manifest_line` for a malformed line.

`.gitattributes` (`docs/sources/** -text`) keeps the bytes the same on every checkout.

**Clause sources (`sources.ts`; R2.2, R2.5).** For each Clause:

- `source_not_in_manifest` if `sourcePath` is not listed in the manifest;
- `quote_not_in_source` if `!containsVerbatim(readUtf8(sourcePath), quotedText)`;
- `law_clause_from_guidance` if `kind` is `law` and the file name starts with `guidance-`. That prefix is how `docs/sources.md` marks guidance.

**Pack spec (`pack-spec.ts`; R11).**

1. Read `<specPath>/requirements.md`, or report `spec_missing`.
2. Find each `#### Acceptance Criteria` heading. Its criteria are the lines matching `/^\d+\.\s/` up to the next heading.
3. Collect citations with `/\[clause:([a-z0-9][a-z0-9.-]*)\]/g` across the whole file.
4. Report:
   - `criterion_uncited` for a criterion with no citation (R11.3);
   - `clause_not_in_spec` for a module Clause_Id that is never cited (R11.2);
   - `spec_cites_unknown_clause` for a cited ID the module does not declare (R11.4).

Example criterion in a pack spec:

```
1. WHERE a funeral provider offers embalming, THE General Price List SHALL state the price of embalming. [clause:cfr453-2-b-4-ii-c]
```

`repo-check/index.ts` exports `checkRepository(reader, packs)`, which runs all three. The test `test/repo/repository.test.ts` calls it on the real repo with the packs from every `apps/*/packs/index.ts`, and fails on any failure. This is the check that fails if a source file's hash no longer matches.

## Error model

| Situation | Behavior |
|---|---|
| Invalid pack | `validatePack` returns `ok: false` with every `ValidationFailure`. Nothing throws. |
| Invalid Document or Extraction_Result | `runPack` returns `ok: false` with `InputError[]` (`field_status_missing`, `field_status_extra`, `field_status_malformed`, `ocr_words_invalid`, `text_outside_words`). No Check runs. |
| Check throws, times out, or returns a bad proposal | That Check gets `needs_human_review` with `check_error`. The run continues (R10.3). |
| Evidence or scope problems | Never errors. They become review reasons (R6.5). |
| Repository problems | `RepoFailure[]`, turned into failing tests. |
| Programmer error (an impossible state) | Throws `ShallInternalError`. Its message holds codes only, never document text. |

No error message, failure or log line includes Document text, OCR words, Field values or passages. Failures name IDs and codes only.

## Testing

Generators live in `skeleton/test/arbitraries.ts`, following testing steering:

- `arbPack`: valid packs. Each one has a matching in-memory repo of source files, a manifest and a pack spec.
- `arbDocument`: all four origins. OCR documents come with consistent words, confidences and boxes.
- `arbExtraction`: consistent with a given document and pack, including unsure fields.
- `arbProposal`: valid and invalid evidence, model-judgment flags, and guidance-only clause lists.
- `arbBreakage`: picks one rule to break in an accepted pack.
- `arbLetterSwap`: picks a letter, and a different NFKC-stable non-combining letter to swap in.

Each property file runs against generated packs and against every registered pack.

| Property | Test file (`skeleton/test/property/`) |
|---|---|
| P1 one verdict per check | `engine-report.property.test.ts` |
| P2 possible violations carry a law clause | `possible-violation.property.test.ts` |
| P3 evidence verbatim and locatable | `evidence-passage.property.test.ts` |
| P4 absence is confirmed absence | `absence.property.test.ts` |
| P5 no verdict without evidence | `verdict-evidence.property.test.ts` |
| P6 unsure, unscoped or unclear means review | `review-triggers.property.test.ts` |
| P7 model judgment means review | `review-triggers.property.test.ts` |
| P8 downgrade only | `downgrade.property.test.ts` |
| P9 review always has a reason | `review-reasons.property.test.ts` |
| P10 pack integrity | `validator.property.test.ts` |
| P11 clause text and sources unchanged | `repo-sources.property.test.ts` (memory repo); `test/repo/repository.test.ts` (real repo) |
| P12 deterministic, total and plain | `engine-total.property.test.ts` |
| P13 normalization idempotent, letters apart | `normalize.property.test.ts` |
| P14 module and spec cite the same clauses | `repo-pack-spec.property.test.ts` (memory repo); `test/repo/repository.test.ts` (real repo) |

Example tests in `skeleton/test/unit/` cover the criteria without a property:

- `pack-shape.test.ts`: R1.1, R2.1, R4.1, R5.1 to R5.3, compile-time type checks with `expectTypeOf`.
- `validator.test.ts`: R1.2, R2.3, R9.4.
- `repo-kinds.test.ts`: R2.5.
- `engine-input.test.ts`: R3.1, R3.3.
- `engine-fields.test.ts`: R3.5.
- `check-proposal.test.ts`: R4.2, R4.3.
- `possible-violation.test.ts`: R6.4.
- `logging.test.ts`: R10.5, with a spy logger and a document holding a marker string.
- `repo-pack-spec.test.ts`: R11.1.
- `worker-runner.test.ts`: an endless loop in a Check is stopped at 2,000 ms. This is the one test that uses real time, so it sits in its own file.

Tests never call Bedrock, Textract or the network.
