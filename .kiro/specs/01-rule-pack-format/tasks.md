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

- [ ] 11. Final checkpoint and traceability
  - Run `npx vitest --run`, `npm run typecheck`, `npm run check:repo` and `node scripts/evidence.mjs verify`. All must pass.
  - Add a table to this file mapping every acceptance criterion and property to its passing test.
  - Review notes (Nov 16, 2026): name `confirmationLine` in `src/reasons.ts` ("You confirmed: <statement>") in design.md next to the verdict lines. In the table, the property_failure entries in the evidence log say `via: reporter` from Nov 16 on; earlier ones say `via: hook` and a note entry corrects them.
  - Ask the user to review before spec 02.
