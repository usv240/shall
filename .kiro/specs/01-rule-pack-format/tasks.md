# Tasks: 01-rule-pack-format

Test first. In every task, write the tests, run them and record the failing run, then write the code until they pass. Run tests with `npx vitest --run`. Requirement and property IDs refer to `requirements.md` (revision 4). Design references are to `design.md`.

- [x] 1. Workspace scaffold, normalization and the Repository_Check
  - [x] 1.1 Scaffold the npm workspace: root `package.json` (workspace `skeleton`, scripts `test`, `typecheck`, `check:repo`, `check:pack-spec`), `tsconfig.base.json`, `vitest.config.ts`, and `skeleton/package.json` (`@shall/skeleton`). Add `src/types.ts` with the design types, and stub modules whose functions throw "not implemented".
  - [x] 1.2 Write the failing tests:
    - `property/normalize.property.test.ts` (P13) and `unit/normalize.test.ts` (each Verbatim step, the trimmed comparisons, `foldForSearch`, and the two idempotence counterexamples);
    - `unit/manifest.test.ts` (LF and CRLF, bad and missing blocks);
    - `property/repo-sources.property.test.ts` (P11);
    - `unit/repo-kinds.test.ts` (R2.5);
    - `property/repo-pack-spec.property.test.ts` (P14);
    - `unit/repo-pack-spec.test.ts` (R11.1);
    - `repo/repository.test.ts` (the real repo, with a "pack spec" test the save hook can select).
  - [x] 1.3 Implement `src/normalize.ts` and `repo-check/` (`repo-reader.ts`, `manifest.ts`, `sources.ts`, `pack-spec.ts`, `registry.ts`, `index.ts`) until the tests pass. Confirm `npm run check:repo` passes on the real `docs/sources/`.
  - _Requirements: R2.2, R2.5, R2.6, R2.7, R11.1 to R11.5; Glossary: Verbatim. Properties: P11, P13, P14._

- [x] 2. Kiro hooks and the evidence log
  - [x] 2.1 Write the failing tests in `scripts/test/`:
    - `evidence.test.ts`: appends only, keeps earlier bytes, chains `prev` hashes, `verify` catches an edited entry, and records only fixed fields;
    - `guard-evidence.test.ts`: exits with code 2 for agent writes to `.kiro/EVIDENCE.md`, and 0 otherwise;
    - `evidence-reporter.test.ts`: records failed `P<n>:` tests and nothing else.
  - [x] 2.2 Implement `scripts/evidence.mjs`, `scripts/guard-evidence.mjs` and `scripts/evidence-reporter.ts`, and register the reporter in `vitest.config.ts`.
  - [x] 2.3 Create the hooks with the Kiro hook tool:
    - on save of `docs/sources/**` or `docs/sources.md`, run `npm run check:repo`;
    - on save of a pack module or pack spec, run `npm run check:pack-spec`;
    - after a spec task completes, run `node scripts/evidence.mjs task`;
    - before agent file writes, run the guard.
  - [x] 2.4 Record tasks 1 and 2 in `.kiro/EVIDENCE.md` through the script only.
  - [x] 2.5 Revision 3 (third review, item 6). Test first:
    - log tasks by comparing each `tasks.md` with HEAD (`[ ]` to `[x]`), not from the hook payload;
    - add `via: hook` or `via: manual` to every entry;
    - point the task hook at `node scripts/evidence.mjs tasks --via hook`;
    - append one note entry saying how entries 1 and 2 were written.
  - _Supports the test rules in `.kiro/steering/testing.md`. Runs R2.6, R2.7 and R11 on save._

- [x] 3. Evidence checking
  - [x] 3.1 Write the failing tests:
    - `property/evidence-passage.property.test.ts` (P3, passage part);
    - `property/absence.property.test.ts` (P4, the Absence_Search, Near_Miss and 10% parts at the function level);
    - `unit/evidence.test.ts` (offsets, OCR boxes, low-confidence words, Levenshtein edges, 4-letter terms).
  - [x] 3.2 Implement `src/evidence.ts` and `src/absence.ts`.
  - _Requirements: R3.4, R7.3, R7.4, R7.5, R7.6, R7.8, R7.9. Properties: P3, P4 (function level)._

- [x] 4. Checkpoint: normalization and evidence checking
  - Run `npx vitest --run`, `npm run typecheck` and `npm run check:repo`. All must pass.
  - Run `node scripts/evidence.mjs verify`.
  - Ask the user about anything the tests showed to be unclear in the spec before going on.

- [x] 5. Pack_Validator and the pack shape
  - [x] 5.1 Write the failing tests:
    - `property/validator.property.test.ts` (P10, using `arbBreakage`);
    - `unit/validator.test.ts` (R1.2, R2.3, R9.4);
    - `unit/pack-shape.test.ts` (type-level checks with `expectTypeOf`, including no send property on a Remedy).
  - [x] 5.2 Implement `src/validator.ts`.
  - [x] 5.3 Add the test-only pack in `skeleton/test/fixtures/packs/` (Labor Code 432.3(c)(3) with the Labor Commissioner FAQ as guidance) and its spec, plus `loadPacksForTests`. It must pass `validatePack` and the Repository_Check (third review, item 9).
  - _Requirements: R1.1 to R1.4, R2.1, R2.3, R2.4, R3.2, R4.1, R5.1 to R5.4, R9.1 to R9.4, R12.1. Properties: P10._

- [x] 6. Check_Engine inputs and the runner
  - [x] 6.1 Write the failing tests:
    - `unit/engine-input.test.ts` (the Document cap, Field status checks, OCR word checks, answers that are not confirmable, a yes or no for a Field the Document states, answers in a Headline_Scan);
    - `unit/engine-fields.test.ts` (a Check sees only the Fields it reads);
    - `unit/runner.test.ts` (throw and late, with an injected clock).
  - [x] 6.2 Implement the `runPack` input checks and `src/runner.ts` (inline runner only).
  - _Requirements: R3.1, R3.3, R3.5, R3.6, R10.3, R10.7, R12.2. Properties: P12 (Check error part)._
  - Note: task 6 tests the runner's throw and late outcomes only (`unit/runner.test.ts`). P12's Check error part needs evaluation, so it is tested at engine level in task 7 (`property/engine-report.property.test.ts`, "P12 (Check error part)", and `unit/check-proposal.test.ts`, R10.3).

- [x] 7. Check_Engine evaluation and verdicts
  - [x] 7.1 Write the failing tests:
    - `property/engine-report.property.test.ts` (P1);
    - `property/possible-violation.property.test.ts` (P2);
    - `property/verdict-evidence.property.test.ts` (P5);
    - `property/review-triggers.property.test.ts` (P6, P7);
    - `property/downgrade.property.test.ts` (P8);
    - `property/review-reasons.property.test.ts` (P9);
    - the engine-level parts of P3 and P4;
    - `unit/check-proposal.test.ts` (R4.2, R4.3) and `unit/possible-violation.test.ts` (R6.4).
  - [x] 7.2 Implement evaluation in `src/engine.ts`, the fixed reason texts in `src/reasons.ts`, and the forbidden-word list in `src/words.ts` (needed here for proposal checks). Every Field-related reason names its Field, and the 10% rule covers every Check. Answers are checked as input (task 6) but applied in task 8.
  - _Requirements: R4.2, R4.3, R6.1 to R6.6, R7.1 to R7.9, R8.1 to R8.4. Properties: P1 to P9._

- [x] 8. Person confirmations
  - [x] 8.1 Write the failing tests:
    - `property/confirmation.property.test.ts` (P15);
    - `unit/confirmation-wording.test.ts` ("You confirmed: <statement>", the possible-violation verdict line, "not applicable" worded as what the person said, and "I don't know").
  - [x] 8.2 Implement `askableFields`, the replacement of a confirmed Field in `CheckInput`, `confirmation` evidence and the verdict lines.
  - _Requirements: R5.5, R6.3, R8.1, R8.4, R12.3 to R12.7. Properties: P5 (confirmation part), P15._

- [x] 9. Determinism, wording, logging and the check budget
  - [x] 9.1 Write the failing tests:
    - `property/engine-total.property.test.ts` (P12);
    - `unit/logging.test.ts` (no document text, Field values, passages or Answers reach the logger);
    - `repo/check-budget.test.ts` (every Check from `loadPacksForTests`, including the test pack, under 200 ms on a 200,000 character Document).
  - [x] 9.2 Implement `CountLogger` and anything the tests show missing.
  - _Requirements: R10.1, R10.2, R10.4, R10.5, R10.6. Properties: P12._

- [x] 10. Forbidden words in pack-written text
  - [x] 10.1 Write the failing tests:
    - `property/validator.property.test.ts` (P10): `arbBreakage` gains a breakage that puts a forbidden word into one pack-written text, and the Pack_Validator rejects it naming the item;
    - `unit/validator.test.ts` (R9.5): one example per kind of text (pack name, Field description, Scope_Question, yes statement, no statement, Clause Citation, Remedy recipient), and one showing a Clause whose Quoted_Text holds "unlawful" is accepted.
  - [x] 10.2 Implement the rule in `src/validator.ts`.
  - _Requirements: R9.5. Properties: P10._

- [x] 11. Final checkpoint and traceability
  - Run `npx vitest --run`, `npm run typecheck`, `npm run check:repo` and `node scripts/evidence.mjs verify`. All must pass.
  - Add a table to this file mapping every acceptance criterion and property to its passing test.
  - Review notes (Nov 16, 2026): name `confirmationLine` in `src/reasons.ts` ("You confirmed: <statement>") in design.md next to the verdict lines. In the table, the property_failure entries in the evidence log say `via: reporter` from Nov 16 on; earlier ones say `via: hook` and a note entry corrects them.
  - Ask the user to review before spec 02.

## Traceability

Checked in task 11 against `npx vitest --run`: 36 test files, 208 tests, all passing. Test files are under `skeleton/test/` unless the path starts with `scripts/`. Titles are copied from the test files. Titles with `${...}` are parameterized and run once per registered pack, Check and Field status.

### Acceptance criteria

| Criterion | Test file | Test title |
|---|---|---|
| R1.1 | `unit/pack-shape.test.ts` | "R1.1: a pack declares id, name, jurisdiction, version, specPath, ocrThreshold and its four lists" |
| R1.1 | `property/validator.property.test.ts` | "P10: breaking any one rule rejects the pack with a failure that names the item" (the `missing_member` breakages) |
| R1.2 | `unit/validator.test.ts` | "R1.2: only validatePack produces a ValidatedPack" |
| R1.3 | `property/validator.property.test.ts` | "P10: every failure found is returned, not only the first"; "P10: breaking any one rule rejects the pack with a failure that names the item" |
| R1.4 | `property/validator.property.test.ts` | "P10: breaking any one rule rejects the pack with a failure that names the item" (duplicate Clause, Field, Check and Remedy ids; threshold below 0 and over 100) |
| R2.1 | `unit/pack-shape.test.ts` | "R2.1: a clause declares id, kind, citation, quoted text, retrieval date, source path and URL" |
| R2.2 | `unit/repo-kinds.test.ts` | "R2.2: a source that is not in the manifest fails"; "R2.2: a quote that matches only after normalization passes" |
| R2.2 | `property/repo-sources.property.test.ts` | "P11: changing one letter of a Quoted_Text fails the check" |
| R2.2 | `repo/repository.test.ts` | "R2.2, R2.5: every registered Clause quotes its saved source and has the right Kind" |
| R2.3 | `unit/validator.test.ts` | "R2.3: retrieval dates must be real calendar dates no later than today" |
| R2.4 | `unit/validator.test.ts` | "R2.4: clause ids must match the Clause_Id pattern" |
| R2.4 | `property/validator.property.test.ts` | "P10: breaking any one rule rejects the pack with a failure that names the item" (bad Clause_Id, empty Citation, empty Quoted_Text) |
| R2.5 | `unit/repo-kinds.test.ts` | "R2.5: law from a law file and guidance from a guidance file pass"; "R2.5: a law Clause from a guidance- file fails"; "R2.5: a guidance Clause from a file without the guidance- prefix fails" |
| R2.5 | `property/repo-sources.property.test.ts` | "P11: a Clause whose Kind does not match its file name fails the check" |
| R2.6 | `unit/manifest.test.ts` | "R2.6: passes when every listed file exists with its hash"; "R2.6: reports a missing docs/sources.md" |
| R2.6 | `property/repo-sources.property.test.ts` | "P11: changing any one byte of a listed source file fails the check"; "P11: deleting a listed source file fails the check" |
| R2.6, R2.7 | `repo/repository.test.ts` | "R2.6, R2.7: every file in docs/sources matches its SHA-256 in docs/sources.md" |
| R2.7 | `property/repo-sources.property.test.ts` | "P11: adding an unlisted file to docs/sources fails the check" |
| R3.1 | `unit/engine-input.test.ts` | "R3.1: OCR words must be in order, not overlap, and lie inside the text"; "R3.1: non-whitespace text outside every OCR word is an input error" |
| R3.2 | `property/validator.property.test.ts` | "P10: breaking any one rule rejects the pack with a failure that names the item" (no Absence_Search_Terms, blank term) |
| R3.3 | `unit/engine-input.test.ts` | "R3.3: every declared Field needs exactly one valid status" |
| R3.4 | `unit/engine-input.test.ts` | "R3.4: a found Field without a value or passage is not an input error (the engine treats it as unsure)" |
| R3.4 | `property/review-triggers.property.test.ts` | "P6: an unsure read Field, an unconfirmed Scope_Field, or a low-confidence word under a used passage gives review with the matching reason" |
| R3.5 | `unit/engine-fields.test.ts` | "R3.5: Fields the Check does not read are not in its input"; "R3.5: the input exposes text and origin only, not the OCR words" |
| R3.6 | `unit/engine-input.test.ts` | "R3.6: a Document over 200,000 characters is an input error; exactly 200,000 is accepted" |
| R4.1 | `unit/pack-shape.test.ts` | "R4.1: a check declares implemented and cited clauses, reads, scope fields and the verdicts it can propose" |
| R4.2 | `unit/check-proposal.test.ts` | "R4.2: a well-formed proposal keeps its Verdict, evidence and reason"; "R4.2: proposals that break the rules become check_error" |
| R4.3 | `unit/check-proposal.test.ts` | "R4.3: a proposal marked as Model_Judgment is downgraded" |
| R5.1 to R5.3 | `unit/pack-shape.test.ts` | "R5.1 to R5.3: a remedy has kind, recipient, clauses, prefills and an optional form URL, and no way to send" |
| R5.4 | `property/validator.property.test.ts` | "P10: breaking any one rule rejects the pack with a failure that names the item" (Remedy on an unknown Clause, on a guidance Clause, pre-filling an unknown Field) |
| R5.5 | `unit/confirmation-wording.test.ts` | "R5.5, R12.5: a possible violation that relies on a yes lists the confirmation and says "You confirmed: <statement>""; "R5.5: a review result for a Check that reads a confirmed Field still lists the confirmation" |
| R6.1 | `property/engine-report.property.test.ts` | "P1: a Report has one result per Check, in declared order, each with one of the four verdicts"; "P1: the same holds for the real Checks of every registered pack" |
| R6.2 | `property/verdict-evidence.property.test.ts` | "P5: Pass and Possible_Violation carry an accepted passage or absence; Not_Applicable carries a passage or a no" |
| R6.3 | `unit/confirmation-wording.test.ts` | "R6.3, R12.6: a no to the size question gives not applicable, with the verdict line quoting the no statement" |
| R6.3 | `unit/possible-violation.test.ts` | "R6.3: a posting placed outside California is not applicable, on the location passage" |
| R6.3 | `property/confirmation.property.test.ts` | "P5 (confirmation part): with Answers, every Not_Applicable on generated packs carries an accepted passage or a no for a Confirmable_Scope_Field of its Check"; "P15: a "no" for F removes the missing or invalid evidence reason of a Not_Applicable proposal resting on F" |
| R6.4 | `unit/possible-violation.test.ts` | "R6.4, R7.1, R7.5: no pay scale in a California posting by a 40-person employer is a possible violation with its clauses and absence" |
| R6.5 | `unit/check-proposal.test.ts` | "R6.5: a Check that proposes Needs_Human_Review always gets a reason, and may quote the guidance it cites" |
| R6.5 | `property/review-reasons.property.test.ts` | "P9: reasons are non-empty exactly for Needs_Human_Review, come from the list, and Field reasons name the right Field" |
| R6.6 | `property/downgrade.property.test.ts` | "P8: the final Verdict is the proposed one or Needs_Human_Review" |
| R7.1 | `property/possible-violation.property.test.ts` | "P2: every Possible_Violation names law Clauses the Check implements, copied unchanged from the pack" |
| R7.1 | `unit/possible-violation.test.ts` | "R6.4, R7.1, R7.5: no pay scale in a California posting by a 40-person employer is a possible violation with its clauses and absence" |
| R7.2 | `property/possible-violation.property.test.ts` | "P2: a Possible_Violation backed only by guidance Clauses gives guidance_only" |
| R7.3 | `unit/evidence.test.ts` | "R7.3: rejects offsets outside the text, empty spans and non-integers"; "R7.3: accepts a passage that differs only by the Verbatim normalization"; "R7.3: rejects a passage whose text is not at its offsets"; "R7.3: on OCR, attaches the page and box of every overlapped word, in order" |
| R7.3 | `property/engine-evidence.property.test.ts` | "P3: every accepted passage in a Report is Verbatim at its offsets, with the boxes of exactly the overlapped words" |
| R7.4 | `unit/evidence.test.ts` | "R7.4: a word below the threshold under the passage rejects it; a word at the threshold does not" |
| R7.4 | `property/review-triggers.property.test.ts` | "P6: an unsure read Field, an unconfirmed Scope_Field, or a low-confidence word under a used passage gives review with the matching reason" |
| R7.5 | `unit/evidence.test.ts` | "R7.5: the Field must be read by the Check and be absent" |
| R7.5 | `property/engine-evidence.property.test.ts` | "P4: every accepted absence names a read, absent, non-confirmable Field with no search hit and no near miss" |
| R7.6 | `unit/evidence.test.ts` | "R7.6: the Absence_Search ignores case and normalization" |
| R7.6 | `unit/possible-violation.test.ts` | "R7.6: a salary term in the posting contradicts the absence" |
| R7.6 | `property/engine-evidence.property.test.ts` | "P4: inserting a Field's search term into the Document turns its absence into absence_contradicted for that Field" |
| R7.7 | `property/downgrade.property.test.ts` | "P8: removing every Evidence_Item from a Possible_Violation proposal gives Needs_Human_Review" |
| R7.7 | `property/verdict-evidence.property.test.ts` | "P5: Pass and Possible_Violation carry an accepted passage or absence; Not_Applicable carries a passage or a no" |
| R7.8 | `unit/evidence.test.ts` | "R7.8: compares after foldForSearch, and splits multi-word terms into words"; "R7.8: a low-confidence word far from every term word does not block the absence"; "R7.8: a plain-text Document has no near misses" |
| R7.8 | `property/absence.property.test.ts` | "P4: a low-confidence OCR word within the Near_Miss distance of a term word gives low_ocr_confidence" |
| R7.9 | `property/engine-evidence.property.test.ts` | "P4: on an OCR Document with more than 10% low-confidence words, every result is review with low_ocr_confidence" |
| R7.9 | `property/absence.property.test.ts` | "P4: the low-confidence share counts words strictly below the threshold" |
| R8.1 | `unit/possible-violation.test.ts` | "R8.1: an unsure pay scale is review with the unsure reason naming the Field" |
| R8.1 | `property/review-triggers.property.test.ts` | "P6: an unsure read Field, an unconfirmed Scope_Field, or a low-confidence word under a used passage gives review with the matching reason" |
| R8.2 | `property/review-triggers.property.test.ts` | "P7: a valid proposal marked as Model_Judgment gives review with model_judgment_only" |
| R8.3 | `property/downgrade.property.test.ts` | "P8: the final Verdict is the proposed one or Needs_Human_Review" |
| R8.4 | `unit/possible-violation.test.ts` | "R8.4: without the employer's size, the result is review with the scope reason naming the Field" |
| R8.4 | `property/review-triggers.property.test.ts` | "P6: an unsure read Field, an unconfirmed Scope_Field, or a low-confidence word under a used passage gives review with the matching reason" |
| R9.1 to R9.3 | `property/validator.property.test.ts` | "P10: breaking any one rule rejects the pack with a failure that names the item" (unimplemented law Clause, uncited guidance Clause, Check implementing none, guidance or unknown Clauses, citing a law Clause, unknown Field, Scope_Field not read) |
| R9.4 | `unit/validator.test.ts` | "R9.4: an accepted pack comes with a clause-to-check and check-to-clause table" |
| R9.5 | `unit/validator.test.ts` | "R9.5: the synthetic pack is accepted before any forbidden word is added"; "R9.5: a forbidden word in the pack name is rejected"; "R9.5: a forbidden word in a Field description is rejected"; "R9.5: a forbidden word in a Scope_Question is rejected"; "R9.5: a forbidden word in a yes statement is rejected"; "R9.5: a forbidden word in a no statement is rejected"; "R9.5: a forbidden word in a Clause Citation is rejected"; "R9.5: a forbidden word in a Remedy recipient is rejected"; "R9.5: a Clause whose Quoted_Text holds "unlawful" is accepted" |
| R9.5 | `property/validator.property.test.ts` | "P10: a forbidden word in any pack-written text rejects the pack with a forbidden_word failure naming the item" |
| R10.1 | `property/engine-report.property.test.ts` | "P1: a Report has one result per Check, in declared order, each with one of the four verdicts" |
| R10.2 | `property/engine-total.property.test.ts` | "P12: two runs on the same generated pack, Document, extraction and Answers give deep-equal Reports"; "P12: two runs of the real Checks of every registered pack give deep-equal Reports" |
| R10.3 | `unit/runner.test.ts` | "R10.3: returns the proposal and the elapsed time"; "R10.3: a Check that throws is a failure, not a crash"; "R10.3: a Check that returns after more than 2 seconds is late; exactly 2 seconds is not"; "R10.3: a non-object return value is treated as a throw" |
| R10.3 | `unit/check-proposal.test.ts` | "R10.3: a Check that throws or returns late gets check_error and keeps the Clauses it implements" |
| R10.3 | `property/engine-total.property.test.ts` | "P12: on generated packs, a Check that throws or returns after more than 2 seconds (injected clock) gives check_error, and every other Check's result is unchanged"; "P12: for every registered pack, real Checks made to throw or run late (injected clock) give check_error, and the rest keep their real results" |
| R10.4 | `property/engine-total.property.test.ts` | "P12: the fixed verdict lines, reason texts and Check error text hold no forbidden word"; "P12: on generated packs, no generated text outside Quoted_Text and Evidence_Passages holds a forbidden word, even when the Document and the Check's reason do"; "P12: for every registered pack, the real Checks on Documents that hold forbidden words generate no text with a forbidden word" |
| R10.5 | `unit/logging.test.ts` | "R10.5: a run with Document text, OCR words, Field values, a passage and an Answer logs counts and timings, with none of them"; "R10.5: the logged verdict counts match the Report"; "R10.5: a Check that throws an error holding Document text does not pass that text to the logger"; "R10.5: a run rejected for its input logs no private data" |
| R10.6 | `repo/check-budget.test.ts` | "R10.6: there is at least one registered pack, including the test pack"; "R10.6: the budget Document for ${pack.id} is 200,000 characters, holds every Absence_Search_Term and is accepted by the engine"; "R10.6: ${pack.id} check ${check.id} runs under ${CHECK_BUDGET_MS} ms with every Field ${status}" |
| R10.7 | `unit/engine-input.test.ts` | "R10.7: any Answer in a Headline_Scan is an input error" |
| R11.1 | `unit/repo-pack-spec.test.ts` | "R11.1: a missing requirements.md fails the check"; "R11.1: a present requirements.md that cites every clause passes" |
| R11.2 to R11.5 | `property/repo-pack-spec.property.test.ts` | "P14: adding a Clause to the module without citing it fails the check" (R11.2); "P14: removing the citations from any criterion fails the check" (R11.3); "P14: citing a Clause the module does not declare fails the check" (R11.4); "P14: changing a Scope_Question in the module only fails the check" (R11.5) |
| R11.1 to R11.5 | `repo/repository.test.ts` | "R11: pack spec and pack module cite the same clauses for every registered pack" |
| R12.1 | `unit/pack-shape.test.ts` | "R12.1: a confirmable field declares its question and a statement for yes and for no" |
| R12.1 | `property/validator.property.test.ts` | "P10: breaking any one rule rejects the pack with a failure that names the item" (incomplete confirmation, confirmation on a non-scope Field) |
| R12.2 | `unit/engine-input.test.ts` | "R12.2: an Answer is accepted only for a Confirmable_Scope_Field, with yes, no or don't know"; "R12.2: a yes or no for a Field the Document states with an accepted passage is an input error" |
| R12.3 | `unit/confirmation-wording.test.ts` | "R12.3: a yes or no for an Askable_Field reaches the Check as { status: "confirmed", answer }"; "R12.3: a confirmed Field leaves no reason naming it and adds none" |
| R12.3 | `property/confirmation.property.test.ts` | "P15: on generated packs, a yes or no for an Askable_Field F removes every reason naming F, adds none and keeps the rest" |
| R12.4 | `unit/confirmation-wording.test.ts` | "R12.4: dont_know and no Answer give the same Report, with the scope reason naming the Field"; "R12.4: dont_know leaves the Field as extracted in the Check input" |
| R12.4 | `property/confirmation.property.test.ts` | "P15: an Answer of "I don't know" changes nothing" |
| R12.5 | `unit/confirmation-wording.test.ts` | "R5.5, R12.5: a possible violation that relies on a yes lists the confirmation and says "You confirmed: <statement>""; "R12.5: the possible-violation verdict line says it rests on what the person confirmed"; "R12.5: a possible violation without any confirmation keeps the plain verdict line" |
| R12.6 | `unit/confirmation-wording.test.ts` | "R6.3, R12.6: a no to the size question gives not applicable, with the verdict line quoting the no statement"; "R12.6: a not applicable on a document passage keeps the plain verdict line" |
| R12.7 | `unit/confirmation-wording.test.ts` | "R12.7: an absent, unsure or badly sourced Confirmable_Scope_Field is askable"; "R12.7: a Field the Document states with an accepted passage is not askable, and a Field with no question never is"; "R12.7: a Headline_Scan offers no Scope_Question"; "R12.7: each offered Field carries its Scope_Question" |
| Glossary: Verbatim | `unit/normalize.test.ts` | "step 1: a hyphen at a line end joins the next word" through "ignores letter case, including sharp s" (13 tests) |

### Correctness properties

| Property | Test file | Test title |
|---|---|---|
| P1 | `property/engine-report.property.test.ts` | "P1: a Report has one result per Check, in declared order, each with one of the four verdicts"; "P1: the same holds for the real Checks of every registered pack" |
| P2 | `property/possible-violation.property.test.ts` | "P2: every Possible_Violation names law Clauses the Check implements, copied unchanged from the pack"; "P2: a Possible_Violation backed only by guidance Clauses gives guidance_only" |
| P3 | `property/evidence-passage.property.test.ts` | "P3: a passage equal to the Document text at its offsets is accepted, on any origin"; "P3: on an OCR Document the boxes are exactly the overlapped words, and any low-confidence word rejects it"; "P3: changing one letter of the passage text rejects it as not verbatim" |
| P3 | `property/engine-evidence.property.test.ts` | "P3: every accepted passage in a Report is Verbatim at its offsets, with the boxes of exactly the overlapped words" |
| P4 | `property/absence.property.test.ts` | "P4: an absent, read Field whose terms are not in a plain Document is accepted"; "P4: inserting any search term anywhere in the Document gives absence_contradicted"; "P4: a low-confidence OCR word within the Near_Miss distance of a term word gives low_ocr_confidence"; "P4: the same near-miss word at or above the threshold does not block the absence"; "P4: the low-confidence share counts words strictly below the threshold" |
| P4 | `property/engine-evidence.property.test.ts` | "P4: every accepted absence names a read, absent, non-confirmable Field with no search hit and no near miss"; "P4: inserting a Field's search term into the Document turns its absence into absence_contradicted for that Field"; "P4: on an OCR Document with more than 10% low-confidence words, every result is review with low_ocr_confidence" |
| P5 | `property/verdict-evidence.property.test.ts` | "P5: Pass and Possible_Violation carry an accepted passage or absence; Not_Applicable carries a passage or a no"; "P5: the same holds for the real Checks of every registered pack" |
| P5 | `property/confirmation.property.test.ts` | "P5 (confirmation part): with Answers, every Not_Applicable on generated packs carries an accepted passage or a no for a Confirmable_Scope_Field of its Check"; "P5 (confirmation part): the same holds for the real Checks of every registered pack, with Answers" |
| P6 | `property/review-triggers.property.test.ts` | "P6: an unsure read Field, an unconfirmed Scope_Field, or a low-confidence word under a used passage gives review with the matching reason" |
| P7 | `property/review-triggers.property.test.ts` | "P7: a valid proposal marked as Model_Judgment gives review with model_judgment_only" |
| P8 | `property/downgrade.property.test.ts` | "P8: the final Verdict is the proposed one or Needs_Human_Review"; "P8: removing every Evidence_Item from a Possible_Violation proposal gives Needs_Human_Review" |
| P9 | `property/review-reasons.property.test.ts` | "P9: reasons are non-empty exactly for Needs_Human_Review, come from the list, and Field reasons name the right Field" |
| P10 | `property/validator.property.test.ts` | "P10: every generated valid pack is accepted"; "P10: breaking any one rule rejects the pack with a failure that names the item"; "P10: a forbidden word in any pack-written text rejects the pack with a forbidden_word failure naming the item"; "P10: every failure found is returned, not only the first" |
| P11 | `property/repo-sources.property.test.ts` | "P11: an accepted generated repo has no failures"; "P11: changing one letter of a Quoted_Text fails the check"; "P11: a Clause whose Kind does not match its file name fails the check"; "P11: changing any one byte of a listed source file fails the check"; "P11: deleting a listed source file fails the check"; "P11: adding an unlisted file to docs/sources fails the check"; "P11: the manifest parses the same with LF and CRLF line endings" |
| P12 | `property/engine-total.property.test.ts` | "P12: two runs on the same generated pack, Document, extraction and Answers give deep-equal Reports"; "P12: two runs of the real Checks of every registered pack give deep-equal Reports"; "P12: on generated packs, a Check that throws or returns after more than 2 seconds (injected clock) gives check_error, and every other Check's result is unchanged"; "P12: for every registered pack, real Checks made to throw or run late (injected clock) give check_error, and the rest keep their real results"; "P12: the fixed verdict lines, reason texts and Check error text hold no forbidden word"; "P12: on generated packs, no generated text outside Quoted_Text and Evidence_Passages holds a forbidden word, even when the Document and the Check's reason do"; "P12: for every registered pack, the real Checks on Documents that hold forbidden words generate no text with a forbidden word" |
| P12 | `property/engine-report.property.test.ts` | "P12: a Check that throws, returns late or proposes badly gets exactly check_error; every other Check still has its result" |
| P13 | `property/normalize.property.test.ts` | "P13: normalizing twice equals normalizing once"; "P13: two strings that differ by one stable letter never normalize equal" |
| P13 | `unit/normalize.test.ts` | "P13: the two revision 1 counterexamples are now idempotent" |
| P14 | `property/repo-pack-spec.property.test.ts` | "P14: for an accepted pack, cited ids equal module ids and every criterion cites one"; "P14: removing the citations from any criterion fails the check"; "P14: adding a Clause to the module without citing it fails the check"; "P14: citing a Clause the module does not declare fails the check"; "P14: changing a Scope_Question in the module only fails the check" |
| P15 | `property/confirmation.property.test.ts` | "P15: on generated packs, a yes or no for an Askable_Field F removes every reason naming F, adds none and keeps the rest"; "P15: an Answer of "I don't know" changes nothing"; "P15: a "no" for F removes the missing or invalid evidence reason of a Not_Applicable proposal resting on F"; "P15: kept counterexample (seed -515033385, path 60:0:0), a not_applicable proposal citing a Field its Check does not scope on is not covered"; "P15: the same holds for the frozen proposals of the real Checks of every registered pack" |

### Notes

- Added in task 11: a "duplicate remedy id" breakage in `arbBreakage` (`skeleton/test/arbitraries.ts`). Before it, the P10 breakages covered duplicate Clause, Field and Check ids but not Remedy ids, so R1.4 had no test for Remedies. `src/validator.ts` already rejected duplicate Remedy ids, so the new breakage passed on its first run.
- Tests with no requirement tag (the evidence script, guard, reporter and hook tests in `scripts/test/`, the manifest parser tests, `unit/test-pack.test.ts` and the generator coverage test) support the tooling and the test pack. They are not needed for the mapping above.
- Evidence log (`.kiro/EVIDENCE.md`, checked with `node scripts/evidence.mjs verify`: 98 entries, chain intact). The 53 property_failure entries written before the correction note of 2026-11-16T14:49:04Z (HEAD ddfa74f) say `via: hook`. That includes 8 entries from the morning of Nov 16 (05:31 to 05:35 UTC, P15). The note, written by hand with `via: manual`, says the Vitest reporter wrote them, not a Kiro hook. Every property_failure entry after the note says `via: reporter`. task_completed entries with `via: hook` were written by the PostTaskExec hook, as the second note entry says.
