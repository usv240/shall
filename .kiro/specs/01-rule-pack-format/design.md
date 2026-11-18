# Design: 01-rule-pack-format

Status: for requirements revision 4, approved Nov 16, 2026. Requirement and property IDs refer to `requirements.md`.

## Overview

The skeleton package `@shall/skeleton` holds four pure parts and one test-time part:

| Part | File | Runs | Covers |
|---|---|---|---|
| Normalization | `src/normalize.ts` | everywhere | Verbatim, P13 |
| Evidence checking | `src/evidence.ts`, `src/absence.ts` | everywhere | R3.4, R7.3 to R7.9 |
| Pack_Validator | `src/validator.ts` | everywhere | R1, R2.3, R2.4, R3.2, R5.4, R9, R12.1 |
| Check_Engine | `src/engine.ts`, `src/runner.ts` | everywhere | R3.3 to R3.6, R5.5, R6, R7, R8, R10, R12.2 to R12.6 |
| Repository_Check | `repo-check/*.ts` | tests only (Node) | R2.2, R2.5 to R2.7, R11 |

`src/` has no runtime dependencies and no I/O. Only `repo-check/` imports Node modules. Packs live with their apps, in `apps/<app>/packs/<pack-id>/index.ts`, and each app exports `packs: RulePack[]` from `apps/<app>/packs/index.ts`. The skeleton never imports an app at runtime. Its repository tests find the registries with `fs.globSync("apps/*/packs/index.ts")`.

```
package.json (npm workspaces) vitest.config.ts tsconfig.base.json
skeleton/
  src/  types.ts normalize.ts evidence.ts absence.ts validator.ts engine.ts
        runner.ts reasons.ts words.ts index.ts
  repo-check/  manifest.ts sources.ts pack-spec.ts repo-reader.ts registry.ts index.ts
  test/  arbitraries.ts  unit/  property/  repo/
scripts/  evidence.mjs guard-evidence.mjs evidence-reporter.ts  test/
```

Data flow for one document:

```
Document + Extraction_Result + Answers --> Check_Engine(ValidatedPack, mode)
   input checks (R3.1, R3.3, R3.6, R10.7, R12.2)
   for each Check, in order:
     InlineRunner.run(check, input) --> CheckProposal | throw | late
     evaluate(proposal) --> CheckResult (Verdict, reasons, evidence, clauses, confirmations)
   askableFields(...) --> the Scope_Questions to offer (R12.7)
   --> Report
```

## Types

All types are in `src/types.ts`. IDs are branded strings, so a Field ID cannot be passed where a Clause_Id is expected.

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

export type FieldType = "text" | "money" | "money_range" | "boolean" | "location" | "number" | "list";
export interface ScopeConfirmation { question: string; yesStatement: string; noStatement: string }
export interface FieldDecl {
  id: FieldId; type: FieldType; description: string;
  absenceSearchTerms: readonly [string, ...string[]];
  confirm?: ScopeConfirmation;   // only on a Field some Check uses as a Scope_Field (R12.1)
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

export type ReportKey = "pack_name" | "possible_violations" | "review_items" | "citations" | "evidence" | "confirmations";
export interface RemedyDecl {
  id: RemedyId; kind: "request_to_business" | "complaint_to_agency";
  recipient: string; reliesOn: readonly ClauseId[];
  prefills: readonly ({ from: "field"; field: FieldId } | { from: "report"; key: ReportKey })[];
  officialFormUrl?: string;
}   // There is no send, submit or endpoint property (R5.3).

export interface RulePack {
  id: string; name: string; jurisdiction: string; version: string;
  specPath: string;            // e.g. ".kiro/specs/04-funeral-pack"
  ocrThreshold: number;        // 0..100, Textract scale; both packs start at 90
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
export const MAX_DOCUMENT_CHARS = 200_000;  // String length in UTF-16 code units (R3.6)

export interface Span { start: number; end: number; text: string }
export type FieldStatus =
  | { status: "found"; value: unknown; passage: Span }
  | { status: "absent" }
  | { status: "unsure" };
export type ExtractionResult = Readonly<Record<string, FieldStatus>>;

export type Answer = "yes" | "no" | "dont_know";
export type Answers = Readonly<Record<string, Answer>>;      // keyed by FieldId
export type RunMode = "person" | "headline_scan";

export interface CheckInput {
  document: Pick<Document, "text" | "origin">;
  fields: Readonly<Record<string, CheckFieldValue>>;        // only the Fields in `reads`
}
export type CheckFieldValue = FieldStatus | { status: "confirmed"; answer: "yes" | "no" };  // R12.3

export type EvidenceProposal =
  | { type: "passage"; span: Span }
  | { type: "absence"; field: FieldId }
  | { type: "confirmation"; field: FieldId };   // not_applicable only, needs a "no"
export interface CheckProposal {
  verdict: Verdict;
  clauseIds: readonly ClauseId[];   // implemented or cited Clauses it relies on
  evidence: readonly EvidenceProposal[];
  reason: string;                   // plain text by the pack author
  modelJudgment: boolean;
}

export type ReviewCode =
  | "unsure_field" | "model_judgment_only" | "missing_or_invalid_evidence"
  | "scope_not_confirmed" | "low_ocr_confidence" | "absence_contradicted"
  | "guidance_only" | "check_error";
export interface ReviewReason { code: ReviewCode; field?: FieldId }  // field set for scope_not_confirmed

export interface AcceptedPassage { span: Span; boxes: readonly { page: number; box: OcrWord["box"] }[] }
export type AcceptedEvidence =
  | { type: "passage"; passage: AcceptedPassage }
  | { type: "absence"; field: FieldId; fieldDescription: string };
export interface UsedConfirmation { field: FieldId; answer: "yes" | "no"; statement: string }

export interface CheckResult {
  checkId: CheckId;
  verdict: Verdict;
  verdictLine: string;              // from fixed templates in reasons.ts (R12.5)
  proposed: Verdict | null;         // null when the Check failed
  reasons: readonly ReviewReason[]; // non-empty iff verdict is needs_human_review; sorted
  clauses: readonly Clause[];       // copied from the pack, never from the proposal
  guidance: readonly Clause[];      // cited guidance, quoted for review results
  evidence: readonly AcceptedEvidence[];
  confirmations: readonly UsedConfirmation[];  // shown as "You confirmed: <statement>" (R5.5)
  reason: string;
}

export interface Report {
  packId: string; packVersion: string; origin: Origin; mode: RunMode;
  results: readonly CheckResult[];  // pack order; no timestamps, so Reports compare equal
}
```

## Normalization (`src/normalize.ts`)

`normalize(s: string): string` applies the six Verbatim steps in order:

1. Replace `/(\p{L})[\u002D\u2010\u2011\u00AD][ \t]*(?:\r\n|[\n\r\u0085\u2028\u2029])\s*(?=\p{L})/gu` with `$1`.
2. Remove `\u00AD`.
3. `s.normalize("NFKC")`.
4. Replace `[\u2018\u2019]` with `'`, and `[\u201C\u201D]` with `"`.
5. Replace `[\u2010\u2013\u2014\u2212]` with `-`.
6. Replace `/\s+/gu` with a single space.

The join comes before step 5, so an em dash at a line end is never joined to the next word. NFKC comes after steps 1 and 2 because both remove characters. Removing them can bring together letters and marks that NFKC then composes, as in "e", soft hyphen, combining acute. After one pass the string has no line breaks or soft hyphens. Steps 4 to 6 swap one starter character for an ASCII starter, so NFKC leaves the result alone. A second pass therefore changes nothing (P13).

The comparison helpers trim the normalized strings first:

- `verbatimEqual(a, b) = normalize(a).trim() === normalize(b).trim()`
- `containsVerbatim(hay, needle) = normalize(hay).trim().includes(normalize(needle).trim())`. An empty needle never matches.
- `foldForSearch(s) = normalize(s).trim().toUpperCase().toLowerCase()`. This is the case-insensitive comparison the Absence_Search and Near_Miss use. Upper-casing first maps "ß" to "SS".

## Evidence checking (`src/evidence.ts`, `src/absence.ts`)

`checkPassage(doc, span, threshold)` gives `{ ok: true, passage } | { ok: false, cause }`:

- `bad_offsets` unless `0 <= start < end <= text.length`.
- `not_verbatim` unless `verbatimEqual(doc.text.slice(start, end), span.text)`.
- On an OCR Document, the overlapping words are those with `w.start < end && start < w.end`, listed in order as `boxes`. `low_ocr_confidence` if any of them is a Low_Confidence_Word.

`checkAbsence(doc, field, extraction, reads, threshold)` gives `{ ok: true } | { ok: false, cause }`:

- `not_read` if the Check does not read the Field.
- `not_absent` if the status is not `absent`.
- `absence_contradicted` if `foldForSearch(doc.text)` includes `foldForSearch(term)` for any term.
- `low_ocr_confidence` (R7.8), on an OCR Document, if `isNearMiss(foldForSearch(w.text), termWord)` holds for any Low_Confidence_Word `w` and any `termWord` of `foldForSearch(term).split(" ")`.
  - `isNearMiss(a, b)` is `levenshtein(a, b) <= (letters(b) <= 4 ? 1 : 2)`.
  - `levenshtein` works on code points.
  - `letters` counts `\p{L}`.
  - An empty folded word is skipped.

`lowConfidenceShare(doc)` is the number of Low_Confidence_Words divided by the number of words, and 0 for non-OCR Documents. A share above `0.10` triggers R7.9.

Field passages go through `checkPassage` too. A found Field whose passage fails with `bad_offsets` or `not_verbatim` is treated as unsure (R3.4). One that fails with `low_ocr_confidence` adds that reason to any Check that reads it.

## Pack_Validator (`src/validator.ts`)

```ts
validatePack(pack: RulePack, today: IsoDate):
  | { ok: true; pack: ValidatedPack; trace: TraceTable }
  | { ok: false; failures: readonly ValidationFailure[] };
interface ValidationFailure { code: ValidationCode; item: string; message: string }
interface TraceTable { clauseToChecks: Record<string, CheckId[]>; checkToClauses: Record<string, ClauseId[]> }
```

It never throws and it collects every failure (R1.3). `today` is passed in, so tests are deterministic. The codes map onto the rules:

| Code | Rule |
|---|---|
| `missing_member` | R1.1 |
| `duplicate_id`, `ocr_threshold_range` | R1.4 |
| `bad_clause_id`, `empty_citation`, `empty_quoted_text` | R2.4 |
| `bad_retrieval_date`, `future_retrieval_date` | R2.3 |
| `source_path_not_txt` | design rule: Verbatim search runs on `.txt` sources |
| `no_absence_terms` | R3.2 |
| `law_clause_unimplemented`, `guidance_clause_uncited` | R9.1 |
| `check_implements_none`, `check_implements_guidance`, `check_cites_law`, `unknown_clause` | R9.2 |
| `unknown_field`, `scope_field_not_read` | R9.3 |
| `remedy_unknown_clause`, `remedy_guidance_clause`, `remedy_unknown_field` | R5.4 |
| `confirm_incomplete`, `confirm_on_non_scope_field` | R12.1 |
| `forbidden_word` | R9.5 |

**Forbidden words (R9.5).** The validator runs `containsForbiddenWord` from `src/words.ts` over each text the pack author writes and the Check_Engine may copy into results. Each hit gives one `forbidden_word` failure. Its `item` names the item and the text, as below. It never checks `quotedText`, because the law itself may say "unlawful".

| Text | `item` |
|---|---|
| `pack.name` | `pack.name` |
| `field.description` | `<field id>.description` |
| `field.confirm.question` | `<field id>.confirm.question` |
| `field.confirm.yesStatement` | `<field id>.confirm.yesStatement` |
| `field.confirm.noStatement` | `<field id>.confirm.noStatement` |
| `clause.citation` | `<clause id>.citation` |
| `remedy.recipient` | `<remedy id>.recipient` |

Only `validatePack` creates a `ValidatedPack`, through a cast. `runPack` accepts nothing else (R1.2).

## Check_Engine (`src/engine.ts`)

```ts
runPack(pack: ValidatedPack, doc: Document, extraction: ExtractionResult,
        opts: { mode: RunMode; answers?: Answers; runner?: CheckRunner; logger?: CountLogger }):
  { ok: true; report: Report } | { ok: false; errors: readonly InputError[] };
```

**Input checks.** These return `ok: false` and run no Check: `document_too_long` (over `MAX_DOCUMENT_CHARS`, R3.6); `field_status_missing`, `field_status_extra`, `field_status_malformed` (R3.3); `ocr_words_invalid` (out of order, overlapping or outside the text) and `text_outside_words` (non-whitespace outside every word) (R3.1); `answer_not_confirmable` and `answer_for_documented_field` (a yes or no for a Field that is not an Askable_Field, R12.2); `answers_in_headline_scan` (any answer in `headline_scan` mode, R10.7).

**Questions and confirmations.** `askableFields(pack, doc, extraction, mode)` lists the Askable_Fields: Confirmable_Scope_Fields that are unsure, absent, or found with a passage that fails `checkPassage` on offsets or verbatim. In `headline_scan` mode it lists none (R12.7). A yes or no Answer for an Askable_Field is a Person_Confirmation and replaces the Field: `CheckInput.fields[F]` becomes `{ status: "confirmed", answer }`, and evaluation treats F as settled. "I don't know" and no Answer are the same (R12.4).

**Evaluation of one Check.** Every reason that concerns one Field carries `field` (R6.5). All reasons are collected, then sorted by code and field:

1. Call `runner.run(check, input)`. The input holds only the Fields in `reads` (R3.5). A throw, or a return after more than 2,000 ms, gives `check_error` (R10.3). So does a proposal that breaks any of these rules:
   - its verdict is in `canPropose`;
   - it names only Clauses the Check implements or cites;
   - a `confirmation` item is used only with `not_applicable`, and names a Confirmable_Scope_Field of the Check;
   - an `absence` item does not name a Confirmable_Scope_Field (R7.5);
   - its `reason` contains no forbidden word (R10.4).

   None of these depend on Answers.
2. Add `{ unsure_field, F }` for each read Field F that is unsure, or found with a bad passage, and is not confirmed (R8.1).
3. Add `{ low_ocr_confidence, F }` for each read found Field F whose passage overlaps a Low_Confidence_Word (R7.4). A found Field with an accepted passage is never askable, so this does not interact with confirmations.
4. Add `model_judgment_only` if `modelJudgment` is true (R8.2).
5. Add `{ scope_not_confirmed, F }` for each Scope_Field F that is unsure or absent and not confirmed (R8.4). The exception is a `not_applicable` proposal with an accepted passage.
6. Check every proposed Evidence_Item. Any rejected item adds its cause, and one bad item downgrades the result:
   - a passage gives `low_ocr_confidence` or `missing_or_invalid_evidence`, with no field;
   - an absence for F gives `{ absence_contradicted, F }`, `{ low_ocr_confidence, F }` (Near_Miss) or `{ missing_or_invalid_evidence, F }`. Since F is never confirmable, this never interacts with Answers;
   - a `confirmation` item for F is accepted only if F's Answer is no. Otherwise it gives `{ missing_or_invalid_evidence, F }` (R6.3).

   With a fixed proposal, the only reasons an Answer for F can change are the three that name F in steps 2, 5 and 6. A confirmation therefore only removes reasons, and only those (P15).
7. Add `low_ocr_confidence` (no field) to every Check if `lowConfidenceShare(doc) > 0.10` (R7.9).
8. Apply the verdict rules:
   - `pass` and `possible_violation` need an accepted passage or absence (R6.2, R7.7).
   - `possible_violation` also needs a law Clause in `clauseIds`. If it names only guidance Clauses, add `guidance_only` (R7.2).
   - `not_applicable` needs an accepted passage or an accepted `confirmation` item (R6.3). If it has neither and no `confirmation` item, add `missing_or_invalid_evidence` with no field.
   - A `needs_human_review` proposal always adds `missing_or_invalid_evidence` with no field. Its reason then never depends on Answers (R6.5, P15).
9. If there are any reasons, the verdict is `needs_human_review`. Otherwise it is the proposed verdict (R8.3, P8).
10. Fill in the result:
    - `clauses`: the law Clauses named, copied from `pack.clauses`.
    - `guidance`: the cited guidance Clauses, for review results only.
    - `confirmations`: every Person_Confirmation for a Field this Check reads (R5.5, R12.5).
    - `verdictLine`: from `reasons.ts`. A `possible_violation` with confirmations uses "Possible violation, based on what you confirmed". A `not_applicable` resting on a "no" uses "Not applicable, because you said: <noStatement>" (R12.6).
    - Confirmation lines: `confirmationLine(c)` in `reasons.ts` gives "You confirmed: <statement>" for each entry in `confirmations`. Screens and deeds show this line for every Person_Confirmation a result relies on (R5.5, R12.5).

Evaluation is pure, and the Report has no clock values. For Checks that return in time, the same inputs therefore give a deep-equal Report (R10.2).

**Logging (R10.5).** `CountLogger.log(event: { name: EngineEvent; checks: number; verdicts: Record<Verdict, number>; ms: number })` takes only numbers and fixed names.

## Check runner (`src/runner.ts`)

```ts
interface CheckRunner { run(check: CheckDecl, input: CheckInput):
  { ok: true; proposal: CheckProposal; ms: number } | { ok: false; failure: "throw" | "late"; ms: number } }
export const CHECK_TIME_LIMIT_MS = 2000;   // R10.3
export const CHECK_BUDGET_MS = 200;        // R10.6, test only
inlineRunner(now: () => number = performance.now)
```

- **`inlineRunner`.** It calls `check.run` directly and reads `now()` before and after. A return after more than 2,000 ms is `late`. It cannot stop a Check that never returns. This version has no worker thread. Instead, the 200 ms budget test keeps every registered Check far under the limit.
- **`scriptedRunner`** (in `test/arbitraries.ts`). It returns generated proposals, throws, or reports `late` on request, with no real time passing.

## Repository_Check (`repo-check/`)

It reads files through `RepoReader { read(path): Promise<Uint8Array | null>; list(dir): Promise<string[]> }`. `nodeRepoReader(root)` serves the real repo. `memoryRepoReader(files)` serves generated repos. Each function returns `RepoFailure[] = { code, path, item?, message }[]`, and an empty list means pass.

**Source manifest (`manifest.ts`; R2.6, R2.7).** `parseManifest(sourcesMd: string)`:

- splits lines on `/\r?\n/`, so LF and CRLF give the same result;
- reads the one fenced block tagged `sha256`;
- expects each line to be `<64 lowercase hex>  <repo-relative path>`;
- reports `manifest_block_missing`, `manifest_block_duplicate`, `bad_manifest_line` and `duplicate_manifest_path`.

`checkManifest(reader)`:

- reports `manifest_missing` when there is no `docs/sources.md`;
- hashes each listed file with `node:crypto` SHA-256, reporting `missing_source` or `hash_mismatch`;
- lists `docs/sources/`, reporting `unlisted_source` for any file not in the block.

`.gitattributes` (`docs/sources/** -text`) keeps the bytes the same on every checkout.

**Clause sources (`sources.ts`; R2.2, R2.5).** For each Clause:

- `source_not_in_manifest` if `sourcePath` is not listed;
- `quote_not_in_source` if `!containsVerbatim(utf8(sourcePath), quotedText)`;
- `law_clause_from_guidance` if a law Clause's file name starts with `guidance-`;
- `guidance_clause_from_law` if a guidance Clause's file name does not.

**Pack spec (`pack-spec.ts`; R11).**

1. Read `<specPath>/requirements.md`, or report `spec_missing`.
2. Find each `#### Acceptance Criteria` heading. Its criteria are the lines matching `/^\d+\.\s/` up to the next heading.
3. Collect citations with `/\[clause:([a-z0-9][a-z0-9.-]*)\]/g` across the file.
4. Report:
   - `criterion_uncited` (R11.3);
   - `clause_not_in_spec` (R11.2);
   - `spec_cites_unknown_clause` (R11.4);
   - `scope_question_not_in_spec`, when `containsVerbatim(spec, field.confirm.question)` fails (R11.5).

Example pack-spec criterion:

```
1. WHERE a funeral provider offers embalming, THE General Price List SHALL state the price of embalming. [clause:cfr453-2-b-4-ii-c]
```

**Entry points.**

- `checkRepository(reader, packs)` runs all three parts.
- `checkPackSpecs(reader, packs)` runs only the pack-spec part, for the save hook.
- `registry.ts` loads `packs` from every `apps/*/packs/index.ts`. With no apps yet, it returns an empty list.

## Error model

- **Invalid pack:** `validatePack` returns `ok: false` with every `ValidationFailure`. Nothing throws.
- **Invalid input:** `runPack` returns `ok: false` with `InputError[]`, and no Check runs.
- **Bad Check:** a Check that throws, returns late or proposes badly gets `check_error`, and the run continues.
- **Evidence, scope or OCR problems:** never errors. They become review reasons.
- **Repository problems:** `RepoFailure[]`, which become failing tests.
- **Impossible state:** throws `ShallInternalError`, with codes only.

No error, failure or log line includes Document text, OCR words, Field values, passages or Answers. Failures name IDs, paths and codes only.

## Developer tooling (spec 01 task 2)

- **`scripts/evidence.mjs`** is the only writer of `.kiro/EVIDENCE.md`, and it only appends.
  - Each entry records an ISO timestamp, a kind (`task_completed`, `property_failure` or `note`), the git HEAD, `via: hook`, `via: manual` or `via: reporter` (who wrote it: a Kiro hook, a person or agent by hand, or the Vitest reporter), fixed fields (task, title and spec; or test, file and seed; or note), and `prev`, the SHA-256 of the file before the entry.
  - `tasks --via hook|manual` compares every `.kiro/specs/*/tasks.md` with `git show HEAD:<path>`. It logs each task whose box changed from `[ ]` to `[x]`, and skips one already logged for the same spec, task and HEAD. It does not read the hook payload.
  - `verify` recomputes the chain.
- **`scripts/evidence-reporter.ts`**, a Vitest reporter, logs each failed `P<n>:` test with `via: reporter`, because it runs inside Vitest, not as a Kiro hook. The 53 entries written before the correction note of 2026-11-16T14:49:04Z (HEAD ddfa74f) say `via: hook`; that `note` entry corrects them.
- **`scripts/guard-evidence.mjs`**, a PreToolUse hook, exits with code 2 when any argument of a file tool, other than the text being written, resolves to `.kiro/EVIDENCE.md` (relative or absolute, either separator), or a shell command names it. Unknown argument names are checked as possible paths, so the guard can over-block but not miss the log. If it cannot tell the tool from the payload, it falls back to the substring check.
- **Hooks** in `.kiro/hooks/` (v1 JSON): on save of `docs/sources/**` or `docs/sources.md`, `npm run check:repo`; on save of a pack module or pack spec, `npm run check:pack-spec`; after a spec task completes, `node scripts/evidence.mjs tasks --via hook`; before agent file and shell tools, the guard. For file tools it blocks only an argument, other than the text being written, that resolves to `.kiro/EVIDENCE.md`; for shell tools it checks the command for that path.
- **Test pack.** `skeleton/test/fixtures/packs/index.ts` registers a test-only pack (California Labor Code 432.3(c)(3), with the Labor Commissioner FAQ as guidance). Its spec lives next to it. `loadPacksForTests(root)` returns the app packs plus this one, so the Repository_Check, the engine properties and the 200 ms budget test measure a real pack before specs 04 and 05. No app imports it.

## Notes for later specs (not built here)

- TypeScript 7 is used for the skeleton. When the first Next.js app is scaffolded, check that Next.js supports TypeScript 7 for its build. If it does not, pin TypeScript 6.x for the workspace and record why in `docs/decisions/`.
- Scanned PDFs are split into single pages for Textract's synchronous `DetectDocumentText`, at most 10 pages per document.
- If any page has no text layer, every page is read by OCR, so a Document keeps one Origin.
- The OCR_Threshold defaults to 90 in both packs. It is tuned on real photos in spec 04, and the reason is recorded there.

## Testing

Generators live in `skeleton/test/arbitraries.ts`: `arbPack` (valid packs, each with an in-memory repo of sources, manifest and pack spec), `arbDocument` (all four origins, OCR words with confidences and boxes), `arbExtraction`, `arbAnswers`, `arbProposal` (for the scripted runner), `arbBreakage` (one rule to break in an accepted pack), `arbLetterSwap` and `arbNearMiss`. Each engine property runs against generated packs and every pack from `loadPacksForTests`.

| Property | Test file (`skeleton/test/`) |
|---|---|
| P1 one verdict per check | `property/engine-report.property.test.ts` |
| P2 possible violations carry a law clause | `property/possible-violation.property.test.ts` |
| P3 evidence verbatim, P4 absence confirmed | `property/evidence-passage.property.test.ts`, `property/absence.property.test.ts`; engine level in `property/engine-evidence.property.test.ts` |
| P5 no verdict without evidence | `property/verdict-evidence.property.test.ts` |
| P6, P7 review triggers | `property/review-triggers.property.test.ts` |
| P8 downgrade only, P9 review has a reason | `property/downgrade.property.test.ts`, `property/review-reasons.property.test.ts` |
| P10 pack integrity | `property/validator.property.test.ts` |
| P11 sources | `property/repo-sources.property.test.ts`; `repo/repository.test.ts` |
| P12 deterministic and total, P13 normalization | `property/engine-total.property.test.ts`, `property/normalize.property.test.ts` |
| P14 module and spec agree | `property/repo-pack-spec.property.test.ts`; `repo/repository.test.ts` |
| P15 confirmation removes only its own reason | `property/confirmation.property.test.ts` |

Example tests in `skeleton/test/unit/`: `pack-shape.test.ts` (R1.1, R2.1, R4.1, R5.1 to R5.3, R12.1, with `expectTypeOf`); `validator.test.ts` (R1.2, R2.3, R9.4, and R9.5 with one example per kind of text: pack name, Field description, Scope_Question, yes statement, no statement, Clause Citation and Remedy recipient, plus a Clause whose Quoted_Text holds "unlawful", which is accepted); `manifest.test.ts` (LF and CRLF); `repo-kinds.test.ts` (R2.5); `repo-pack-spec.test.ts` (R11.1); `engine-input.test.ts` (R3.1, R3.3, R3.6, R10.7, R12.2); `engine-fields.test.ts` (R3.5); `check-proposal.test.ts` (R4.2, R4.3); `possible-violation.test.ts` (R6.4); `confirmation-wording.test.ts` (R5.5, R12.4 to R12.6); `logging.test.ts` (R10.5).

`repo/check-budget.test.ts` covers R10.6. It runs every registered Check on a 200,000 character Document and fails if any takes more than 200 ms. The Document repeats the pack's Absence_Search_Terms with filler words, and the Check is timed twice: once with every Field absent and once with every Field unsure. Evidence script tests are in `scripts/test/`. Tests never call Bedrock, Textract or the network.
