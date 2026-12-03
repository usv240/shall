# Implementation Plan: 03-checks-on-pasted-text

Approved Dec 1, 2026 by the user.

## Overview

Test first. In every task, write the failing tests, run them and record the failing run, then write the code until they pass. Never start watch mode. Every test command uses one worker: `npx vitest --run <files> --maxWorkers=1`. Each sub-task runs only the test files it touches, plus `npm run typecheck`. Each top-level task ends with one full run, `npx vitest --run --maxWorkers=1`, in which every test passes.

Record the failing run as one "Failing run:" line under the test sub-task, with the date, the number of failing tests and the test files. A test file that fails on import counts as a failing file with 0 collected tests; say so. While the modules a sub-task tests do not exist yet, `npm run typecheck` fails on those imports; give its error count in the same line. The Vitest reporter logs failing `P<n>:` and `P<n> (label):` tests to `.kiro/EVIDENCE.md` by itself; never edit that file by hand.

Requirement, decision and property IDs (R<n>.<m>, D1 to D14, P1 to P12) refer to `requirements.md` in this folder, and section names to `design.md`. Property test titles start with `P<n>:` or `P<n> (label):`. Example test titles start with `R<n>.<m>:`. Generator tests start with "Generators: " and workspace tests with "Workspace: ". Unit and property tests never call the network, Textract or Bedrock, and no test needs a browser (D14). Clause text in tests is read from `docs/sources/`, never retyped.

Each property that takes a Rule_Pack or an App runs against generated packs and Apps and against every Shipped_Pack and App the repository registers. So the properties written in tasks 4 to 7 cover the funeral pack once task 8 registers it, and the pay-range packs once task 9 does, with no change to the test.

This file holds no literal U+2013 EN DASH, U+2014 EM DASH or U+2212 MINUS SIGN character and no exclamation mark. It writes each dash by name in brackets, for example "[EN DASH]". Tests and generators build these characters with escapes such as `"\u2013"`, `"\u2014"` and `"\u2212"`, never as literals. A "-" in this file is always U+002D HYPHEN-MINUS.

## Open questions

Q1 to Q7 in `design.md` each have a default, and the tasks below build the defaults. Q6 (opening from disk) is settled by the browser check in "Manual checks"; if a browser refuses the same-folder `app.js`, stop and ask the user before changing the build.

## Tasks

- [x] 1. esbuild, configuration and the folded absence search
  - [x] 1.1 Write the failing tests:
    - `skeleton/test/repo/app-build.test.ts`: "R20.1: esbuild is the only new dev dependency, pinned exactly". The test holds its own list of the root `devDependencies` before spec 03 (`@types/node`, `fast-check`, `typescript`, `vitest`) and of the `dependencies` and `devDependencies` of `skeleton/package.json` and `server/package.json`, and checks that the only addition anywhere is `esbuild` at "0.28.2" in the root `devDependencies`, with no `^`, `~` or other range operator;
    - `skeleton/test/repo/workspace.test.ts` gains "Workspace: ..." cases: `vitest.config.ts` includes `apps/*/test/**/*.test.ts`; `tsconfig.json` includes `apps` and excludes `skeleton/browser/dom.ts` and `apps/*/src/main.ts`; `tsconfig.browser.json` exists, extends `tsconfig.base.json`, adds `DOM` to `lib` and includes exactly those 2 paths; the root `typecheck` script is `tsc -p tsconfig.json && tsc -p tsconfig.browser.json`;
    - `skeleton/test/unit/absence-folded.test.ts`: "R9.6: absenceSearchFindsIn on the folded text gives the same answer as absenceSearchFinds", a fast-check test over spec 01's Document and Field generators in `skeleton/test/arbitraries.ts`, so the split cannot change behaviour.
    - Run `npx vitest --run skeleton/test/repo/app-build.test.ts skeleton/test/repo/workspace.test.ts skeleton/test/unit/absence-folded.test.ts --maxWorkers=1` and `npm run typecheck`, and record the failing run.
    - Failing run: Dec 1, 2026, 6 failing tests in 3 files (`skeleton/test/repo/app-build.test.ts`, 1 test: no esbuild in the root devDependencies; `skeleton/test/repo/workspace.test.ts`, 4 tests: no apps test glob, no apps include or DOM excludes, no `tsconfig.browser.json`, the old typecheck script; `skeleton/test/unit/absence-folded.test.ts`, 1 test: `absenceSearchFindsIn` does not exist), 24 tests passing. `npm run typecheck`: 1 error (TS2724, the missing export). One run.
    - Task runner: the runner would not start this subtask (it answered that the child is not ready), so it was ticked by hand and committed with a message naming the task.
  - [x] 1.2 Make the changes until the tests pass:
    - run `npm install --save-dev --save-exact esbuild@0.28.2` at the root;
    - add `apps` to `include` in `tsconfig.json` and exclude the 2 DOM paths; write `tsconfig.browser.json` as "Overview" in the design says; change the `typecheck` script; add `apps/*/test/**/*.test.ts` to `include` in `vitest.config.ts` and change nothing else there;
    - write `skeleton/browser/dom.ts` as a stub holding one comment and `export {};`, so `tsc -p tsconfig.browser.json` has an input; task 10 fills it;
    - in `skeleton/src/absence.ts`, add `absenceSearchFindsIn(folded, field)` and make `absenceSearchFinds(doc, field)` return `absenceSearchFindsIn(foldForSearch(doc.text), field)`, as "Engine integration" in the design says;
    - run `npx vitest --run skeleton/test/repo/app-build.test.ts skeleton/test/repo/workspace.test.ts skeleton/test/unit/absence-folded.test.ts --maxWorkers=1` and `npm run typecheck` until both pass, and check that every spec 01 absence test still passes.
  - Run `npx vitest --run --maxWorkers=1` once. Every test passes.
  - Result: Dec 1, 2026, the 3 task files pass (30 tests), `npm run typecheck` passes, and the full run passes (64 files, 956 tests). Ticked by hand: the task runner would not start the subtask.
  - _Requirements: R20.1; R9.6 (the shared absence test). Properties: none._

- [x] 2. Extraction plan types and checkExtractionPlan
  - [x] 2.1 Write the failing tests in `skeleton/test/unit/extract-plan.test.ts`, on plans built in the test for generated packs from `arbValidPack`:
    - "R9.2: a plan missing a rule, with an extra rule or with an unsupported type is refused" (`rule_missing`, `rule_extra`, `rule_type_unsupported`, and `plan_pack_mismatch` for a wrong `packId`);
    - "R10.1: a statement rule applies only to text and needs a Quote_Form" (`empty_quote_form` for a form that is empty after White_Space_Trim);
    - "R10.5: every Quote_Form has a searched run of 3 words" (`quote_form_not_searched`, with a 2-word term, a 3-word term not in the form, and a 3-word term that only matches inside a word);
    - "R11.1: a label rule applies to text, number and location only" (`empty_label` too);
    - "R12.1: a pay range rule applies to money_range only";
    - "R13.1: a search only rule applies to any type";
    - "R9.2: checkExtractionPlan reports unrelated_character for each of the characters # * ~ ^ | = _ in a Quote_Form, Label or Absence_Search_Term".
    - Run `npx vitest --run skeleton/test/unit/extract-plan.test.ts --maxWorkers=1` and `npm run typecheck`, and record the failing run.
    - Failing run: Dec 1, 2026, 1 failing file and no failing test (`skeleton/test/unit/extract-plan.test.ts`, 7 tests, fails to load because `skeleton/src/extract/plan.ts` does not exist), so Vitest collects none of its tests. `npm run typecheck`: 2 errors in that file (TS2307 for the missing module, TS7006 that follows from it). One run. Ticked by hand: the task runner would not start the subtask.
  - [x] 2.2 Implement `skeleton/src/extract/plan.ts` (`ExtractionRule`, `ExtractionPlan`, `RULE_TYPES`, `PlanProblem`, `checkExtractionPlan`) as "Extraction plan" in the design says, and create `skeleton/src/extract/index.ts` exporting it. Run `npx vitest --run skeleton/test/unit/extract-plan.test.ts --maxWorkers=1` and `npm run typecheck` until both pass.
  - Run `npx vitest --run --maxWorkers=1` once. Every test passes.
  - Result: Dec 1, 2026, `extract-plan.test.ts` passes (7 tests) and `npm run typecheck` passes. Tasks 2 and 3 ran in the same wave, so one full run covers both: 68 files, 976 tests, all passing. Ticked by hand: the task runner would not start the subtask.
  - _Requirements: R9.2, R10.1, R10.5, R11.1, R12.1, R13.1; supports P3 (`unrelated_character`). Properties: none directly._

- [x] 3. Text index, state names and Period_Phrases
  - [x] 3.1 Write the failing tests:
    - `skeleton/test/unit/text-index.test.ts`: "R11.2: Lines split at U+000A, U+000D, U+0085, U+2028 and U+2029, and U+000D U+000A counts as one break"; "R11.2: each Line_Span starts and ends outside White_Space and keeps its offsets into the text"; "R11.2: a Line of only White_Space gives no Line_Span"; "R9.9: indexText gives deeply equal indexes for equal texts"; `folded` equals `foldForSearch(text)` and `map` equals `normalizeMapped(text)`;
    - `skeleton/test/unit/states.test.ts`: "R11.5: a full state name sets the state in any case"; "R11.5: West Virginia names one state, WV"; "R11.5: Virginia and West Virginia name two states and set none"; "R11.5: Washington, DC and D.C. set no state" (also "D.C" with no last full stop and "District of Columbia"); "R11.5: CA and WA alone set no state"; "R11.5: Kansas City, Missouri names two states and sets none"; "R11.5: the 50 names map to the 50 state codes of spec 02" (read with `readStateCodes` from `skeleton/test/state-codes.ts`, every code but DC);
    - `skeleton/test/unit/period-phrase.test.ts`: "R12.2: each Period_Phrase maps to its period in any case and not inside a longer word" (each row of "Period_Phrase table", "/mo" not inside "/month", a White_Space run inside a phrase, no phrase maps to `once`).
    - Run `npx vitest --run skeleton/test/unit/text-index.test.ts skeleton/test/unit/states.test.ts skeleton/test/unit/period-phrase.test.ts --maxWorkers=1` and `npm run typecheck`, and record the failing run.
    - Failing run: Dec 1, 2026, 3 failing files and no failing test (`skeleton/test/unit/text-index.test.ts`, 5 tests; `skeleton/test/unit/states.test.ts`, 7 tests; `skeleton/test/unit/period-phrase.test.ts`, 1 test), each failing to load because `skeleton/src/extract/text-index.ts`, `states.ts` and `period.ts` do not exist. `npm run typecheck`: 7 errors in those 3 files (3 TS2307 for the missing modules and 4 implicit-any errors that follow). One run. Ticked by hand: the task runner would not start the subtask.
  - [x] 3.2 Implement `skeleton/src/extract/text-index.ts` (`TextIndex`, `LINE_BREAK`, `indexText`), `states.ts` (`US_STATES`, `stateOf`) and `period.ts` (the Period_Phrase table and its sticky matcher) as the design says, with no export from `skeleton/src/extract/index.ts` yet (task 4.2 adds them). Run `npx vitest --run skeleton/test/unit/text-index.test.ts skeleton/test/unit/states.test.ts skeleton/test/unit/period-phrase.test.ts --maxWorkers=1` and `npm run typecheck` until both pass.
  - Run `npx vitest --run --maxWorkers=1` once. Every test passes.
  - Result: Dec 1, 2026, the 3 task files pass (13 tests) and `npm run typecheck` passes. Full run shared with task 2: 68 files, 976 tests, all passing. Ticked by hand.
  - _Requirements: R11.2 (Lines), R11.5, R12.2 (Period_Phrases), R9.9 (index part). Properties: none directly._

- [x] 4. The four extraction rules and extractFields
  - [x] 4.1 Write the failing tests:
    - `skeleton/test/unit/arbitraries-shell.test.ts`, the extractor generators: "Generators: arbRangeCandidate reaches each joiner, an optional second $, a letter suffix and a Period_Phrase in any case" (the test reads the generator source and finds no literal U+2013, U+2014 or U+2212); "Generators: arbLocationText reaches state names in any case, West Virginia, Virginia, DC, D.C., District of Columbia, Washington, DC, Remote, two-letter codes and city words"; "Generators: arbUnrelatedText gives only Unrelated_Alphabet characters, including the empty string"; "Generators: arbPlannedPack gives a pack and a plan that checkExtractionPlan accepts, and reaches each rule kind and each type it supports"; "Generators: arbPackText reaches whole Quote_Forms, changed, recased and split forms, Label lines with Qualifiers, Range_Candidates, single and shorthand amounts and Absence_Search_Terms, at most 20,000 characters"; "Generators: loadShippedPacks returns every shipped entry of every apps/*/packs/index.ts";
    - `skeleton/test/unit/extract-rules.test.ts`: "R9.1: one status per declared Field and no other key"; "R9.4: a value that does not fit its shape is unsure"; "R9.5: a number not in the passage is unsure"; "R9.6: no place and a found term is unsure, no term is absent"; "R9.7: two labelled lines, two ranges or a qualified count are unsure" (each Qualifier of "Qualifiers", and "250+" read as 250); "R10.2: statements are found with findQuotePlaces"; "R10.3: the first place wins, and the first form on a tie"; "R10.4: a split expansion is unsure"; "R11.2: a label matches at line start after White_Space, not before a letter, with an amount when asked"; "R11.3: text, number and location values" (a location with and without a colon, and an empty location text giving unsure); "R11.4: two matching lines or not one number is unsure"; "R12.2: each joiner, optional second $, optional period" (U+002D, "[EN DASH]", "[EM DASH]" and "to" in any case, each built with an escape); "R12.3: $85k-$120k is unsure"; "R12.4: one range gives min, max, USD and period"; "R12.5: two different ranges are unsure" (also the same amounts with and without a period); "R12.6: $25 per hour alone is unsure"; "R13.2: search only gives absent or unsure"; a `normalizeMapped` null case gives unsure for statement and label Fields;
    - `skeleton/test/property/extract-proves.property.test.ts`: "P8: the extractor fills only what the text proves";
    - `skeleton/test/property/extract-statement.property.test.ts`: "P9: a Quote_Form makes its statement found, and its absence makes it absent";
    - `skeleton/test/property/shell-offsets.property.test.ts`: "P4 (Field part): every found Field's passage text equals the text sliced at its offsets";
    - `skeleton/test/property/shell-deterministic.property.test.ts`: "P12 (extractor part): two calls of extractFields give deeply equal Extraction_Results".
    - Run `npx vitest --run skeleton/test/unit/arbitraries-shell.test.ts skeleton/test/unit/extract-rules.test.ts skeleton/test/property/extract-proves.property.test.ts skeleton/test/property/extract-statement.property.test.ts skeleton/test/property/shell-offsets.property.test.ts skeleton/test/property/shell-deterministic.property.test.ts --maxWorkers=1` and `npm run typecheck`, and record the failing run.
    - Failing run: Dec 1, 2026, 6 failing files and no failing test (`arbitraries-shell.test.ts`, 6 tests, cannot load `skeleton/test/apps.ts`; `extract-rules.test.ts`, 18 tests, and the 4 property files, 1 test each, cannot load `skeleton/src/extract/extract.ts`), so Vitest collects none of their 28 tests. `npm run typecheck`: 51 errors, all from the missing modules. The generator module also exports 2 helpers the tests use, `arbShippedOrPlanned` (Shipped_Packs and generated packs) and `arbFillerLine` (Lines that hold no pack word, for P9). One run. Ticked by hand: the task runner would not start the subtask.
  - [x] 4.2 Implement until the tests pass:
    - `skeleton/test/arbitraries-shell.ts` with `arbRangeCandidate`, `arbLocationText`, `arbUnrelatedText`, `arbWord`, `arbPlannedPack` and `arbPackText`, as "Correctness Properties" in the design says, every dash character built with an escape; re-export it from `skeleton/test/arbitraries.ts`. `arbPlannedPack` gives no Quote_Form, Label or Absence_Search_Term with an Unrelated_Alphabet character other than U+0020, so P3 can use it in task 6;
    - `skeleton/test/apps.ts` with `loadShippedPacks(root)`, which imports `shipped` from every `apps/*/packs/index.ts` found with `globSync` and returns an empty list while there is none;
    - `skeleton/src/extract/rules.ts` (the absence decision, finishing a found value, the Statement_Rule, the Label_Line_Rule with Qualifiers, `RANGE_CANDIDATE` and the Pay_Range_Rule, the Search_Only_Rule) and `skeleton/src/extract/extract.ts` (`extractFields`), as "Deterministic_Extractor" in the design says;
    - export `text-index.ts`, `states.ts`, `period.ts`, `rules.ts` and `extract.ts` from `skeleton/src/extract/index.ts`, and re-export that from `skeleton/src/index.ts`;
    - run the 6 test files of 4.1 with `--maxWorkers=1` and `npm run typecheck` until both pass. If a property fails, keep its shrunk counterexample as a new example test in `extract-rules.test.ts`.
  - Run `npx vitest --run --maxWorkers=1` once. Every test passes.
  - Test fix (Dec 1, 2026, during 4.2): "R11.2: ..." expected unsure for "Embalmings: $795" and "Embalming: call us". No Line matches and no search term appears in either text, so R9.6 gives absent; the test now expects absent and gains a case with a search term, which gives unsure. No check was weakened. `arbPlannedPack` also gained one Remedy, because spec 01's validator refuses a pack with none.
  - Result: Dec 1, 2026, the 6 task files pass (28 tests), `npm run typecheck` passes, and the full run passes (74 files, 1004 tests). P4 (Field part), P8, P9 and P12 (extractor part) passed on their first run. Ticked by hand: the task runner would not start the subtask.
  - _Requirements: R9.1, R9.3 to R9.7, R9.9, R10.2 to R10.4, R11.2 to R11.4, R12.2 to R12.6, R13.2, R13.3. Properties: P4 (Field part), P8, P9, P12 (extractor part)._

- [x] 5. Shared generators and spies for the shell
  - [x] 5.1 Write the failing tests:
    - `skeleton/test/unit/arbitraries-shell.test.ts` gains: "Generators: arbAppConfig gives App_Configs built from arbPlannedPack with non-blank texts and an accent of at least 4.5 to 1 with white" (checked by a contrast oracle written in the test from WCAG 2.2, not by `contrastRatio`); "Generators: arbSampleVariant removes, repeats and swaps Lines of the Sample_Document"; "Generators: arbAppText mixes arbPackText for every pack of the App, arbSampleVariant and spec 02's arbPastedText"; "Generators: loadApps returns every apps/*/src/config.ts and an empty list while there is none";
    - `skeleton/test/unit/global-spies.test.ts`: "Spies: installGlobalSpies records a fetch call, XMLHttpRequest construction, open and send, navigator.sendBeacon, the WebSocket constructor, and any read, write or call on localStorage, sessionStorage and indexedDB"; "Spies: after restore, fetch throws NetworkBlockedError again";
    - `skeleton/test/unit/extract-rules.test.ts` gains "R9.8: the extractor runs with every network and storage global replaced by a throwing stub", for every pack from `arbPlannedPack` and every Shipped_Pack.
    - Run `npx vitest --run skeleton/test/unit/arbitraries-shell.test.ts skeleton/test/unit/global-spies.test.ts skeleton/test/unit/extract-rules.test.ts --maxWorkers=1` and `npm run typecheck`, and record the failing run.
    - Failing run: Dec 1, 2026, 4 failing tests and 3 failing files (`arbitraries-shell.test.ts`, 4 tests: `arbAppConfig`, `arbSampleVariant`, `arbAppText` and `loadApps` do not exist, while its 6 task 4 tests pass; `global-spies.test.ts`, 2 tests, and `extract-rules.test.ts`, 19 tests, fail to load because `skeleton/test/setup/global-spies.ts` does not exist). `npm run typecheck`: 27 errors, all from the missing names and module. One run. Ticked by hand: the task runner would not start the subtask.
  - [x] 5.2 Implement until the tests pass:
    - add the `AppConfig` and `ShippedPack` types to `skeleton/browser/app-config.ts`, types only (task 6 adds the functions);
    - add `arbAppConfig`, `arbSampleVariant` and `arbAppText` to `skeleton/test/arbitraries-shell.ts`;
    - add `loadApps(root)` to `skeleton/test/apps.ts`, importing `config` from every `apps/*/src/config.ts` found with `globSync`;
    - write `skeleton/test/setup/global-spies.ts` (`installGlobalSpies`) as "Correctness Properties" in the design says, with `Object.defineProperty`, restoring the network guard's `fetch` afterwards;
    - run the 3 test files of 5.1 with `--maxWorkers=1` and `npm run typecheck` until both pass.
  - Run `npx vitest --run --maxWorkers=1` once. Every test passes.
  - Result: Dec 1, 2026, the 3 task files pass (31 tests), `npm run typecheck` passes, and the full run passes (75 files, 1011 tests). Each spy records its name and then throws, so a call is both seen and stopped. The generator module also exports `arbAppOrLoaded` (generated App_Configs mixed with every App). Ticked by hand: the task runner would not start the subtask.
  - _Requirements: R9.8; supports R1.1, R8.1 and every Shell property. Properties: generators and spies for P1 to P12._

- [x] 6. App_Config, Shell text, cards and the Check_Run
  - [x] 6.1 Write the failing tests:
    - `skeleton/test/unit/shell-config.test.ts`: "R1.1: an App_Config has packs, title, sentence, accent, sample and Not_Checked_Lines"; "R1.2: a blank title, sentence, sample or Not_Checked_Line is refused" (each blank by White_Space only, such as U+00A0 and U+3000, built with escapes); "R1.3: a malformed accent or one below 4.5 to 1 with white is refused" (also `contrastRatio` examples: #FFFFFF with #000000 gives 21, and the colours of "Styles" give their listed ratios to 2 decimal places);
    - `skeleton/test/unit/shell-reasons.test.ts`: "R6.1: each review code has its Reason_Line, compared with the table in requirements.md" (read from the file, not retyped); "R6.2: a reason with no Field ends at the colon with a full stop" (also a Field the pack does not declare); "R6.3: the check_error line equals CHECK_ERROR_TEXT";
    - `skeleton/test/unit/shell-cards.test.ts`, each on constructed CheckResults and RunResults: "R4.1: one card per Check result, ordered by D5"; "R4.2: a card shows its parts in order"; "R4.3: each law clause shows text, citation, retrieval date and source file"; "R4.4: a passage shows the paste between its offsets"; "R4.5: an absence shows Not found in the document and the Field description"; "R4.6: a review card shows one reason line per reason"; "R4.7: guidance is labelled Agency guidance, not law"; "R4.8: a Not applicable card is collapsed and shows its reading and label"; "R4.9: the Verdict_Label is the verdictLine"; "R5.1: Found"; "R5.2: Missing"; "R5.3: Cannot tell"; "R5.4: Does not apply"; "R5.5: See the clause"; "R5.6: violation appears only after possible"; "R5.7: no Forbidden_Word outside quotes"; "R7.2: one section per pack, in order, headed by name and jurisdiction"; "R7.3: no Shell text speaks of what a court or agency may decide"; "R18.3: verdicts are named only by their 4 names and the 5 readings";
    - `skeleton/test/unit/shell-run.test.ts`: "R3.1: packs are validated with the local calendar date" (`localIsoDate` near midnight under a fixed time zone offset); "R3.2: a failed validation gives load_failed and the load message" (a date before 2026-11-15); "R3.3: the Text_Document is the paste unchanged, with CRLF, NBSP and BOM kept"; "R3.4: a paste of only whitespace shows the empty message and runs no Check" (U+FEFF alone is empty, U+0085 alone is not); "R3.5: a paste over the limit shows the document_too_long message" (exactly `MAX_DOCUMENT_CHARS` is accepted); "R3.6: each pack runs once in person mode with no answers"; "R3.7: a pack with input errors shows the pack message and no cards" (a plan that leaves a Field out, so `runPack` returns `field_status_missing`, while the other pack still shows cards); "R3.8: the same paste gives the same screen";
    - `skeleton/test/property/shell-unrelated-text.property.test.ts`: "P3: unrelated text around the paste changes no verdict or reading"; "P3: no Quote_Form, Label, Period_Phrase or Absence_Search_Term holds an unrelated character";
    - `skeleton/test/property/shell-offsets.property.test.ts` gains "P4 (card part): every passage on a card equals the paste sliced at its offsets";
    - `skeleton/test/property/shell-unsure.property.test.ts`: "P10: an unsure Field gives Cannot tell with its reason line".
    - Run `npx vitest --run skeleton/test/unit/shell-config.test.ts skeleton/test/unit/shell-reasons.test.ts skeleton/test/unit/shell-cards.test.ts skeleton/test/unit/shell-run.test.ts skeleton/test/property/shell-unrelated-text.property.test.ts skeleton/test/property/shell-offsets.property.test.ts skeleton/test/property/shell-unsure.property.test.ts --maxWorkers=1` and `npm run typecheck`, and record the failing run.
    - Failing run: Dec 1, 2026, 3 failing tests and 7 failing files. `shell-config.test.ts` loads and its 3 tests fail, because `checkAppConfig` and `contrastRatio` do not exist yet. The other 6 files fail to load because `skeleton/browser/cards.ts` or `check-run.ts` does not exist, so Vitest collects none of their 35 tests (`shell-reasons.test.ts` 3, `shell-cards.test.ts` 19, `shell-run.test.ts` 8, `shell-unrelated-text.property.test.ts` 2, `shell-offsets.property.test.ts` 2 including the task 4 part, `shell-unsure.property.test.ts` 1). `npm run typecheck`: 22 errors, all from the missing modules and names. `runCheckRun` takes an optional `{ runPack }` so R3.3, R3.6 and R3.7 can watch and replace the engine call; R3.7 uses that to return input errors, because the extractor always gives every declared Field a status. One run. Ticked by hand: the task runner would not start the subtask.
  - [x] 6.2 Implement until the tests pass:
    - `skeleton/browser/app-config.ts`: `ACCENT_RE`, `contrastRatio`, `checkAppConfig`, as "App_Config" in the design says;
    - `skeleton/browser/shell-text.ts`: every fixed string of "Fixed Shell text", `REASON_LINES` with `check_error` imported from `skeleton/src/reasons.ts`;
    - `skeleton/browser/cards.ts`: `cardReading`, `reasonLine`, `buildCard`, `VERDICT_RANK`, `buildResultsScreen`, as "Cards" in the design says;
    - `skeleton/browser/check-run.ts`: `localIsoDate`, `loadShell`, `runCheckRun`, as "Check run" in the design says, with one `indexText` per Check_Run shared by every pack;
    - export them from `skeleton/browser/index.ts`, importing from `skeleton/src/` by relative path only;
    - run the 7 test files of 6.1 with `--maxWorkers=1` and `npm run typecheck` until both pass.
  - Run `npx vitest --run --maxWorkers=1` once. Every test passes.
  - Result: Dec 1, 2026, the 7 task files pass (38 tests), `npm run typecheck` passes, and the full run passes (81 files, 1048 tests). P3, P4 (card part) and P10 passed on their first run. A passage EvidenceView also carries its start and end offsets, so P4 can check them. Ticked by hand: the task runner would not start the subtask.
  - _Requirements: R1.1 to R1.3, R3.1 to R3.8, R4.1 to R4.9, R5.1 to R5.7, R6.1 to R6.3, R7.2, R7.3, R18.3. Properties: P3, P4 (card part), P10._

- [x] 7. View, render, styles and the page properties
  - [x] 7.1 Write the failing tests:
    - `skeleton/test/unit/shell-page.test.ts`, on `renderPage` and `renderResults` and the `ViewNode` tree: "R1.4: the accent is used only by the title bar and the Check_Button"; "R2.1: the page shows its parts in order"; "R2.4: the scope section lists packs, citations, Not_Checked_Lines and the 3 sentences"; "R2.5: buttons and collapsed cards are native keyboard controls with a focus style"; "R2.6: buttons, label, headings in order, block quotes and lists"; "R2.8: the page has a polite status live region" (the render half; task 10 tests the events); "R3.2: on load_failed the Check_Button is disabled and the status line holds the load message"; `toHtml` escapes `&`, `<`, `>`, `"` and `'` in text and attribute values, so a pasted "<script>" stays text;
    - `skeleton/test/unit/shell-css.test.ts`: "R2.7: body text is 16px or more with line height 1.5 or more"; "R2.9: every text colour meets 4.5 to 1 and every border colour 3 to 1"; "R2.10: the styles hold no animation or transition";
    - `skeleton/test/unit/shell-source-words.test.ts`: "R1.6: no file under skeleton/browser holds an app word"; "R8.4: no Shell or App source touches storage, cookies, location or history"; "R8.5: no Shell or App source calls console" (both scan `skeleton/browser/` and every `apps/*/src/` file);
    - `skeleton/test/property/shell-no-network.property.test.ts`: "P1: a Check_Run makes no network or storage call";
    - `skeleton/test/property/shell-card-wording.property.test.ts`: "P6: every Card_Reading and Verdict_Label follows D2";
    - `skeleton/test/property/shell-copy.property.test.ts`: "P7: no accusing word, dash, emoji or exclamation mark in Shell copy";
    - `skeleton/test/property/shell-disclaimer.property.test.ts`: "P11: the results screen holds the disclaimer once, before the first pack";
    - `skeleton/test/property/shell-deterministic.property.test.ts` gains "P12 (screen part): two Check_Runs give deeply equal outcomes and equal toHtml output".
    - Run `npx vitest --run skeleton/test/unit/shell-page.test.ts skeleton/test/unit/shell-css.test.ts skeleton/test/unit/shell-source-words.test.ts skeleton/test/property/shell-no-network.property.test.ts skeleton/test/property/shell-card-wording.property.test.ts skeleton/test/property/shell-copy.property.test.ts skeleton/test/property/shell-disclaimer.property.test.ts skeleton/test/property/shell-deterministic.property.test.ts --maxWorkers=1` and `npm run typecheck`, and record the failing run.
    - Failing run: Dec 1, 2026, 6 failing files and no failing test. `shell-page.test.ts` (8 tests), `shell-no-network.property.test.ts` (1), `shell-copy.property.test.ts` (1), `shell-disclaimer.property.test.ts` (1) and `shell-deterministic.property.test.ts` (2, including the task 4 part) fail to load because `skeleton/browser/render.ts` does not exist; `shell-css.test.ts` (3) fails to load because `skeleton/browser/shell.css` does not exist. Vitest collects none of those 16 tests. `shell-source-words.test.ts` (3 tests) and `shell-card-wording.property.test.ts` (P6, 1 test) already pass, because they check code from task 6 and source files that already follow the rules. `npm run typecheck`: 15 errors, all from the missing modules. A test helper, `skeleton/test/unit/view-helpers.ts`, reads ViewNode trees. One run. Ticked by hand: the task runner would not start the subtask.
  - [x] 7.2 Implement until the tests pass:
    - `skeleton/browser/view.ts` (`ViewTag`, `ViewNode`, `el`, `toHtml`) and `skeleton/browser/render.ts` (`renderPage`, `renderResults`), as "View and rendering" in the design says;
    - `skeleton/browser/shell.css`, as "Styles" in the design says, with the colours of its table, no `transition`, `animation` or `@keyframes`, and `var(--accent)` only on the title bar and the Check_Button;
    - export `view.ts` and `render.ts` from `skeleton/browser/index.ts`;
    - run the 8 test files of 7.1 with `--maxWorkers=1` and `npm run typecheck` until both pass.
  - Run `npx vitest --run --maxWorkers=1` once. Every test passes.
  - Result: Dec 1, 2026, the 8 task files pass (20 tests), `npm run typecheck` passes, and the full run passes (88 files, 1067 tests). P1, P7, P11 and P12 (screen part) passed on their first run. Ticked by hand: the task runner would not start the subtask.
  - _Requirements: R1.4, R1.6, R2.1, R2.4 to R2.7, R2.8 (render half), R2.9, R2.10, R3.2 (render half), R4.9, R5.1 to R5.7, R7.1, R8.1, R8.4, R8.5, R9.8, R18.1, R18.2, R3.8, R9.9. Properties: P1, P6, P7, P11, P12 (screen part)._

- [x] 8. Funeral pack, its plan, Pack_Spec, sample and App_Config
  - [x] 8.1 Write the failing tests:
    - `apps/funeral/test/ftc-funeral-rule.test.ts`: "R14.1: the pack, plan and spec are where D13 says"; "R14.2: 4 law clauses with citations and source text" (read from `docs/sources/16-cfr-453_2026-11-15.txt` at the lines "Funeral pack" in the design names); "R14.3: one Check per clause, Checks 2 to 4 scoped on the caption"; "R14.4: caption found gives Pass, absent gives Needs human review"; "R14.5: choose-only statement Pass and Possible violation"; "R14.6: embalming Pass, Possible violation with the price line, and Needs human review with no price"; "R14.7: alternative container Pass, Possible violation with the price line, and Needs human review with no price"; "R14.8: the plan uses statement and label rules"; "R14.9: Quote_Forms are the quoted statements and their allowed variants"; "R14.10: a remedy relies only on law clauses"; "R14.2: price-line terms appear in no Quote_Form". The documents are built from the pack's own Quote_Forms, Labels and the Sample_Document, and give each Verdict the pack's Checks can return;
    - `skeleton/test/repo/apps-packs.test.ts`: "P5: every Shipped_Pack passes validatePack and the Repository_Check"; "R17.1: each Pack_Spec has one requirement per law clause with cited criteria"; "R17.2: each Quoted_Text appears Verbatim in its Pack_Spec"; "R17.3: each Pack_Spec starts with the approval line"; "R17.4: every Shipped_Pack passes validatePack and the Repository_Check"; "R17.5: each App registers its packs in packs/index.ts"; "R17.6: pack text shown on cards follows Requirement 18". Each fails while no App registers a pack;
    - `skeleton/test/property/shell-clause-text.property.test.ts`: "P2: every quoted clause on a card equals the pack text and its saved source";
    - `skeleton/test/repo/sample-documents.test.ts`: "R19.1: each sample starts with the Sample_Label"; "R19.2: each sample gives a Found and a Missing card" (for the funeral sample, also the expected cards of "Sample documents" in the design); "R19.3: samples use placeholders for names, addresses and contacts"; "R19.4: no 7-digit run, @, http or www in a sample"; "R18.1: samples, App_Configs, reason lines, check reasons and Field descriptions hold no emoji, dash or exclamation mark";
    - `skeleton/test/unit/shell-config.test.ts` gains "R1.5: the funeral App lists exactly the funeral pack";
    - `skeleton/test/unit/extract-plan.test.ts` gains "R9.2: every Shipped_Pack's plan passes", which fails while no App registers a pack;
    - `skeleton/test/repo/extract-budget.test.ts`: "R9.10: extraction takes under 500 ms for every Shipped_Pack on a 200,000 character text", one example per App at exactly `MAX_DOCUMENT_CHARS`, which fails while no App registers a pack.
    - Run `npx vitest --run apps/funeral/test/ftc-funeral-rule.test.ts skeleton/test/repo/apps-packs.test.ts skeleton/test/property/shell-clause-text.property.test.ts skeleton/test/repo/sample-documents.test.ts skeleton/test/unit/shell-config.test.ts skeleton/test/unit/extract-plan.test.ts skeleton/test/repo/extract-budget.test.ts --maxWorkers=1` and `npm run typecheck`, and record the failing run.
    - Failing run: Dec 1, 2026, 17 failing tests in 6 files and 1 file that fails to load. `apps/funeral/test/ftc-funeral-rule.test.ts` (12 tests) cannot load the pack module. The 17 failing tests each find no registered App or Shipped_Pack: `apps-packs.test.ts` 7, `sample-documents.test.ts` 6, `shell-clause-text.property.test.ts` 1 (P2), `extract-budget.test.ts` 1, `shell-config.test.ts` 1 (R1.5) and `extract-plan.test.ts` 1 (R9.2). 10 earlier tests in those files pass. `npm run typecheck`: 13 errors, from the missing pack, plan and sample modules. A helper, `skeleton/test/repo/shipped-packs.ts`, loads the Apps and packs once for these tests. The funeral test file also has "R14: the sample gives the expected verdicts". One run. Ticked by hand: the task runner would not start the subtask.
  - [x] 8.2 Implement until the tests pass:
    - `apps/funeral/packs/ftc-funeral-rule/index.ts`: the pack of "Funeral pack" in the design, its 4 Clauses with Quoted_Text copied from the source lines the design names (never typed from memory), its 6 Fields, 4 Checks and the Remedy. The Quote_Forms are built from the same string constants as the Clause text;
    - `apps/funeral/packs/ftc-funeral-rule/extraction-plan.ts`: the plan of the Fields table;
    - `apps/funeral/packs/index.ts`, exporting `packs` and `shipped`;
    - `.kiro/specs/04-funeral-pack/requirements.md`: the title, then "Approved Dec 1, 2026 by the user.", then one requirement per law Clause with a User Story, the Clause's Quoted_Text in a block quote, and one EARS criterion per decision-table row, each citing `[clause:<Clause_Id>]`. Note Q1 there (two direct cremation price lines give Cannot tell);
    - `apps/funeral/src/sample.ts` (the funeral sample of the design, lines joined by U+000A) and `apps/funeral/src/config.ts` (the funeral column of "App configurations");
    - run the 7 test files of 8.1 with `--maxWorkers=1`, `npm run typecheck` and `npm run check:repo` until all pass. If a property fails, keep its shrunk counterexample as a new example test in the matching unit file.
  - Run `npx vitest --run --maxWorkers=1` once. Every test passes, and properties P1 to P12 now also run on the funeral App.
  - Test fix (Dec 1, 2026, during 8.2): the funeral test looked up the 453.3(b)(2) line with `startsWith("(2) Preventive requirements.")`, which 7 source lines match, so it compared the pack with the wrong line. The lookup now requires exactly one matching line and names the quoted statement. The pack text was already right. No check was weakened.
  - Test fix (Dec 2, 2026, during 8.2): with the funeral pack registered, the full run stalled in spec 01's `skeleton/test/property/confirmation.property.test.ts`. Its test ""P15: the same holds for the frozen proposals of the real Checks of every registered pack"" filters for cases with an Askable_Field, and the funeral pack has no Confirmable_Scope_Field (D4), so fast-check could never find a case and looped. The test now runs on the registered packs that have a Confirmable_Scope_Field and asserts there is at least one (the test-only California pack). For a pack with none, P15 has nothing to check. The property and its oracle are unchanged.
  - Result: Dec 2, 2026, the 7 task files pass (39 tests), `npm run typecheck` and `npm run check:repo` pass, and the full run passes (93 files, 1105 tests). P2 and P5 passed on their first run, and P1 to P12 now also run on the funeral App. Ticked by hand: the task runner would not start the subtask.  - _Requirements: R1.5 (funeral half), R9.2, R9.10, R14.1 to R14.10, R17.1 to R17.6, R18.1, R19.1 to R19.4. Properties: P2, P5._

- [x] 9. California and Washington packs, plans, Pack_Specs, sample and App_Config
  - [x] 9.1 Write the failing tests:
    - `apps/pay-range/test/ca-lab-432-3.test.ts`: "R15.1: ..." to "R15.11: ...", one title per criterion, each with a document that gives that row's verdict. "R15.2: ..." reads the Clause text from `docs/sources/ca-lab-432.3_2026-11-15.txt` and the guidance file, and checks that the 4 Clauses equal the test pack's Clauses member for member. "R15.6: ..." checks that the card quotes the FAQ Clause under "Agency guidance, not law";
    - `apps/pay-range/test/wa-rcw-49-58-110.test.ts`: "R16.1: ..." to "R16.9: ...", one title per criterion, each with a document that gives that row's verdict, the Clause text read from `docs/sources/wa-rcw-49.58.110_2026-11-15.txt`;
    - `skeleton/test/repo/apps-packs.test.ts` gains "R15.12: the test pack is unchanged and no App imports it", with the SHA-256 of each file under `skeleton/test/fixtures/packs/ca-432-3-test/` recorded in the test before 9.2 starts;
    - `skeleton/test/unit/shell-config.test.ts` gains "R1.5: the pay-range App lists the California pack, then the Washington pack";
    - `skeleton/test/repo/sample-documents.test.ts` gains the expected cards of the pay-range sample (Washington pay range "Found" at 78,000 to 96,000 USD per year, Washington benefits "Missing", California "Does not apply").
    - Run `npx vitest --run apps/pay-range/test/ca-lab-432-3.test.ts apps/pay-range/test/wa-rcw-49-58-110.test.ts skeleton/test/repo/apps-packs.test.ts skeleton/test/unit/shell-config.test.ts skeleton/test/repo/sample-documents.test.ts --maxWorkers=1` and `npm run typecheck`, and record the failing run.
    - Failing run: Dec 2, 2026, 2 failing tests and 2 files that fail to load. `apps/pay-range/test/ca-lab-432-3.test.ts` (11 tests) and `wa-rcw-49-58-110.test.ts` (9 tests) cannot load their pack modules. `shell-config.test.ts` "R1.5: the pay-range App ..." and `sample-documents.test.ts` "R19.2: the pay-range sample ..." fail because no pay-range App exists. "R15.12: ..." already passes, as it should before 9.2: it records the SHA-256 of the 2 test pack files and checks them. A helper, `apps/pay-range/test/pack-run.ts`, runs one pack the way the Shell does. `npm run typecheck`: 7 errors, from the missing modules. One run. Ticked by hand: the task runner would not start the subtask.
  - [x] 9.2 Implement until the tests pass:
    - `apps/pay-range/packs/ca-lab-432-3/index.ts`: the pack of "California pack" in the design. Its 4 Clauses are copied from the test pack module, with the same IDs, Citations, Quoted_Text, paths and `sourceUrl`s. Do not change or move any file under `skeleton/test/fixtures/packs/ca-432-3-test/`, and do not register it in any App;
    - `apps/pay-range/packs/wa-rcw-49-58-110/index.ts`: the pack of "Washington pack" in the design, its 3 Clauses copied from the source lines it names;
    - an `extraction-plan.ts` beside each pack, from its Fields table;
    - `apps/pay-range/packs/index.ts`, exporting `packs` and `shipped` in the order California, Washington;
    - `.kiro/specs/05-pay-range-ca-pack/requirements.md` and `.kiro/specs/05-pay-range-wa-pack/requirements.md`, built as in 8.2, the California spec also citing both guidance Clause IDs;
    - `apps/pay-range/src/sample.ts` and `apps/pay-range/src/config.ts`, from the design;
    - run the 5 test files of 9.1 with `--maxWorkers=1`, `npm run typecheck` and `npm run check:repo` until all pass, then rerun `skeleton/test/property/shell-clause-text.property.test.ts`, `skeleton/test/unit/extract-plan.test.ts` and `skeleton/test/repo/extract-budget.test.ts` with `--maxWorkers=1`, which now cover the 2 new packs.
  - Run `npx vitest --run --maxWorkers=1` once. Every test passes, and properties P1 to P12 now also run on the pay-range App.
  - Test fix (Dec 2, 2026, during 9.2): P2 failed (seed -1611653928) because the test looked clauses up by Citation alone, and the 2 California FAQ clauses share one Citation, so it compared the first FAQ card with the second FAQ text. The test now matches a card's clause on its Citation and its text together, and still checks the text against the saved source and the date against the file. The shrunk case is kept as an example test in the same file. No check was weakened.
  - Code change (Dec 2, 2026, during 9.2): ""R9.10: ..."" failed at 745 ms for the funeral pack on a 200,000 character text. Most of the time was spec 02's `normalizeMapped` (about 350 ms), which ran Intl.Segmenter over every character. It now treats an ASCII unit whose neighbours are ASCII and not part of CR LF as a cluster of its own and segments only the runs between, which gives the same clusters (UAX 29). It still returns null unless its text equals `normalize`, and spec 02's quote and mapping tests pass. It now takes about 150 ms. The label rule also normalizes each Label once per call. The 500 ms budget is unchanged.
  - Result: Dec 2, 2026, the 5 task files pass (40 tests), the 3 reruns pass, `npm run typecheck` and `npm run check:repo` pass, and the full run passes (95 files, 1137 tests). P1 to P12 now also run on the pay-range App. Ticked by hand: the task runner would not start the subtask.  - _Requirements: R1.5 (pay-range half), R9.2, R9.10, R15.1 to R15.12, R16.1 to R16.9, R17.1 to R17.6, R18.1, R19.1 to R19.4. Properties: P2, P5 (on the new packs)._

- [x] 10. DOM binding, page entry and the static build
  - [x] 10.1 Write the failing tests:
    - `skeleton/test/repo/app-build.test.ts` gains, each building with `buildApp(app, { outdir })` into a new folder under `os.tmpdir()`: "R20.2: build:funeral, build:pay-range and build exist"; "R20.3: a build writes index.html, app.js and app.css" (and nothing else); "R20.4: the bundle reads only skeleton/src, skeleton/browser and its App" (from the metafile inputs, and a stub entry that imports `node:fs` makes `buildApp` fail with the key named); "R20.5: no UI framework, runtime dependency or server"; "R20.6: index.html loads a classic same-folder script" (`defer`, no `type="module"`, no inline script or style, no `style` attribute); "R20.7: apps/*/dist is ignored by Git" (with `git check-ignore`); "R8.2: index.html carries the CSP" (each directive of "Static build" in the design); "R8.3: the built files load nothing from outside dist" (no `http:`, `https:` or protocol-relative `//` URL, and no `src` or `href` outside the folder, in `index.html`, `app.js` and `app.css`); the `<title>` of each built `index.html` equals its App_Config title;
    - `skeleton/test/unit/shell-dom.test.ts`: "R2.2: the sample button fills the box and moves focus to Check"; "R2.3: editing the box after a run clears the results"; "R2.8: the live region says Checking, then Results are ready" (with Vitest fake timers for the `setTimeout(..., 0)`). Each passes small fake elements to the handler functions that `dom.ts` exports. The file is typechecked by `tsconfig.browser.json`, so add it to that file's `include` and to the `exclude` of `tsconfig.json`.
    - Run `npx vitest --run skeleton/test/repo/app-build.test.ts skeleton/test/unit/shell-dom.test.ts --maxWorkers=1` and `npm run typecheck`, and record the failing run.
    - Failing run: Dec 2, 2026, 6 failing tests in 3 files. `app-build.test.ts` fails to load because `scripts/build-app.mjs` does not exist, so its 10 tests (1 from task 1 and 9 new) are not collected. `shell-dom.test.ts` loads and its 4 tests fail, because the stub `dom.ts` exports no handlers. `workspace.test.ts`: 2 tests fail, because the 2 tsconfig files do not list `shell-dom.test.ts` yet; those 2 tests were updated in this subtask to expect it, as 10.1 says. `npm run typecheck`: 7 errors. R8.3 checks that the script loads nothing (no dynamic import, fetch, XMLHttpRequest, beacon, WebSocket, script or link creation, or `.src` assignment), not that it holds no URL text: each Clause record keeps its source URL as data, and the page never loads or shows it. The build function takes an optional `entry` so the R20.4 stub test can build a file that imports `node:fs`. One run. Ticked by hand: the task runner would not start the subtask.
  - [x] 10.2 Implement until the tests pass:
    - `skeleton/browser/dom.ts`: `mountShell`, `toDom` and the 3 handlers, as "DOM binding" in the design says, with no `innerHTML`, storage, cookie, `location`, `history`, `console` or network API. `skeleton/browser/index.ts` does not export `dom.ts`, because `tsconfig.json` typechecks `index.ts` without the DOM types; each `main.ts` imports `dom.ts` directly;
    - `apps/funeral/index.html`, `apps/pay-range/index.html`, `apps/funeral/src/main.ts` and `apps/pay-range/src/main.ts`, as "Static build" and "App configurations" in the design say;
    - `scripts/build-app.mjs` (`buildApp`, also run from the command line) and `scripts/build-app.d.mts`, as "Static build" in the design says;
    - the root scripts `build:funeral`, `build:pay-range` and `build`;
    - run the 2 test files of 10.1 with `--maxWorkers=1` and `npm run typecheck` until both pass, then run `npm run build` and check that each `apps/<app>/dist/` holds exactly `index.html`, `app.js` and `app.css`.
  - Run `npx vitest --run --maxWorkers=1` once. Every test passes.
  - Result: Dec 2, 2026, the 3 task files pass (42 tests) and `npm run typecheck` passes. `npm run build` writes exactly `index.html`, `app.js` and `app.css` to each `apps/<app>/dist/`, and each bundle loads in a sandbox with ASCII text only. The full run gave 1149 of 1150 passing: ""R8.4: ..."" in `shell-source-words.test.ts` matched the word ""innerHTML"" in a comment of `dom.ts` that said the file never uses it. The comment was reworded, the test is unchanged, and that file passes (3 tests); task 13 runs the full suite again. Ticked by hand: the task runner would not start the subtask.  - _Requirements: R2.2, R2.3, R2.8 (event half), R8.2, R8.3, R20.2 to R20.7. Properties: none directly (P1 covers the pure part of the Check_Run that `dom.ts` calls)._

- [x] 11. Root README
  - [x] 11.1 Write the failing tests in `skeleton/test/repo/readme.test.ts`: "R21.1: the README names Shall, the skeleton, both Apps, their packs and citations" (the citations read from the registered packs); "R21.2: the README gives install, test, build and open commands"; "R21.3: the README lists every deferred item"; "R21.4: the README holds the disclaimer and follows the copy rules" (no emoji, no U+2013, U+2014 or U+2212, no exclamation mark, no Forbidden_Word outside quotation marks, and "This is information, not legal advice." exactly once). Run `npx vitest --run skeleton/test/repo/readme.test.ts --maxWorkers=1` and `npm run typecheck`, and record the failing run.
    - Failing run: Dec 2, 2026, 4 failing tests in `skeleton/test/repo/readme.test.ts` (R21.1 to R21.4): there is no root `README.md`. `npm run typecheck`: 0 errors. One run. Ticked by hand: the task runner would not start the subtask.
  - [x] 11.2 Write the root `README.md` from "README outline" in the design, including the Apache-2.0 licence line. Run `npx vitest --run skeleton/test/repo/readme.test.ts --maxWorkers=1` and `npm run typecheck` until both pass.
  - Run `npx vitest --run --maxWorkers=1` once. Every test passes.
  - Result: Dec 2, 2026, `readme.test.ts` passes (4 tests) and `npm run typecheck` passes. The 2 one-line app READMEs were also updated: the pay-range one named New York State, which this version does not check. Tasks 11, 12 and 13 share one full run, recorded under task 13. Ticked by hand: the task runner would not start the subtask.
  - _Requirements: R21.1 to R21.4. Properties: none._

- [x] 12. Steering and hooks
  - [x] 12.1 Write the failing tests in `skeleton/test/repo/steering-hooks.test.ts`: "R22.1: design-system.md matches every Shell and App source file" (every file under `skeleton/browser/` and every source and HTML file under `apps/funeral/` and `apps/pay-range/`, matched with the front matter globs); "R22.2: the pack-spec hook matches every pack, plan, registry and spec file" (each module and `extraction-plan.ts` of every Shipped_Pack, each `apps/<app>/packs/index.ts`, each Pack_Spec `requirements.md`, and the test-only pack's module and `spec/requirements.md`); "R22.3: the hook matcher accepts / and \\ for every registered pack"; "R22.4: product.md starts with the Shipped for Dec 4 block" (directly after the front matter, naming 03-checks-on-pasted-text, deeds in a later spec, and Next.js, AWS Amplify, Amazon Textract, Amazon Bedrock and the server as later). Run `npx vitest --run skeleton/test/repo/steering-hooks.test.ts --maxWorkers=1` and `npm run typecheck`, and record the failing run.
    - Failing run: Dec 2, 2026, 4 failing tests in `skeleton/test/repo/steering-hooks.test.ts`: R22.1 (`design-system.md` does not match `skeleton/browser/app-config.ts`), R22.2 and R22.3 (the hook matcher does not match the test-only pack's `index.ts`), and R22.4 (`product.md` has no "Shipped for Dec 4" block). A first run also failed R22.1 because the test called `path.matchesGlob` on a string; it now uses `matchesGlob` from `node:path`. `npm run typecheck`: 0 errors. Ticked by hand: the task runner would not start the subtask.
  - [x] 12.2 Make the changes of "Steering and hooks" in the design: the `fileMatchPattern` of `.kiro/steering/design-system.md`; the matcher and description of `.kiro/hooks/pack-spec-check-on-save.json`; the "## Shipped for Dec 4" block at the top of `.kiro/steering/product.md`, directly after its front matter, with the rest of the file unchanged. Run `npx vitest --run skeleton/test/repo/steering-hooks.test.ts --maxWorkers=1` and `npm run typecheck` until both pass.
  - Run `npx vitest --run --maxWorkers=1` once. Every test passes.
  - Result: Dec 2, 2026, `steering-hooks.test.ts` passes (4 tests), `scripts/test/hooks.test.ts` still passes (4 tests), and `npm run typecheck` passes. Full run under task 13. Ticked by hand.
  - _Requirements: R22.1 to R22.4. Properties: none._

- [x] 13. Final checkpoint and traceability
  - Run `npx vitest --run --maxWorkers=1`, `npm run typecheck`, `npm run check:repo` and `node scripts/evidence.mjs verify`. All must pass.
  - Run `npm run build:funeral` and `npm run build:pay-range`. Add a "Build record" section to this file with the date, the esbuild version, and the size in bytes of `index.html`, `app.js` and `app.css` in each `apps/<app>/dist/`.
  - Search this file, `requirements.md`, `design.md`, the 3 Pack_Spec `requirements.md` files, `README.md`, `.kiro/steering/product.md`, `.kiro/steering/design-system.md`, `.kiro/hooks/pack-spec-check-on-save.json`, and every new or changed source and test file for the literal characters U+2013, U+2014 and U+2212. Search the Markdown files and the hook description for the exclamation mark (U+0021). Record in this file that none is found, with the date and the list of files searched. Shell and App copy is also covered by P7, R18.1 and R21.4.
  - Add a "Traceability" section to this file: one table mapping every acceptance criterion R1.1 to R22.4 (all 139) to its passing test (file and title), and one mapping every property P1 to P12 to its passing fast-check property (file and title). P4 and P12 each list both of their parts.
  - Ask the user to review.
  - Done Dec 2, 2026: see "Build record", "Final checks" and "Traceability" below. Ticked by hand: the task runner would not start the task.

- [x] 14. Design review fixes
  - Approved Dec 2, 2026 by the user. Builds revision 2: Requirements 23 to 32, the changed R2.1, R4.2, R20.6 and R21.2, and properties P13 to P15 (design, "Revision 2: design review fixes").
  - [x] 14.1 Write the failing tests:
    - `skeleton/test/property/normalize-fast-path.property.test.ts`: "P15: ..." over `arbMixedText`, and "Generators: arbMixedText ..." in `skeleton/test/unit/arbitraries-shell.test.ts`, which reaches each kind of piece;
    - `skeleton/test/property/shell-evidence-law.property.test.ts` ("P13: ...") and `skeleton/test/property/shell-summary.property.test.ts` ("P14: ...");
    - `skeleton/test/unit/shell-cards.test.ts` gains "R26.1: ...", "R26.2: ...", "R23.3: ..." and "R24.1: ..."; `skeleton/test/unit/shell-page.test.ts` gains "R23.1: ...", "R23.2: ...", "R26.3: ...", "R27.1: ...", "R27.2: ...", "R29.2: ..." and the changed "R2.1: ..."; `skeleton/test/unit/shell-dom.test.ts` gains "R24.2: ..."; `skeleton/test/unit/shell-css.test.ts` gains "R25.1: ...", "R25.2: ...", "R28.1: ...", "R28.2: ..." and "R28.3: ..."; `skeleton/test/unit/shell-config.test.ts` gains the link checks;
    - `skeleton/test/repo/site-build.test.ts`: "R29.1: ...", "R29.3: ...", "R29.4: ..."; `skeleton/test/repo/pages-workflow.test.ts`: "R30.1: ...", "R30.2: ..."; `skeleton/test/repo/readme.test.ts` gains "R30.3: ..." and the changed "R21.2: ..."; `skeleton/test/repo/app-build.test.ts`: "R20.1: ..." allows `@playwright/test` and `@axe-core/playwright`, pinned exactly, and "R20.2: ..." expects `build:site` in `build`; "R31.1: ..." checks the browser check setup;
    - `e2e/pages.spec.ts`: "R31.2: ...", "R31.3: ...", "R31.4: ...", "R31.5: ..." and "R31.6: ..." (with R25.1 to R25.3 and R24.2), after installing `@playwright/test` and `@axe-core/playwright` and the Chromium browser.
    - Run the touched Vitest files with `--maxWorkers=1`, `npm run typecheck` and `npx playwright test`, and record the failing run.
    - Failing run: Dec 2, 2026, 15 Vitest files run: 29 failing tests in 11 files, and 2 files that fail to load (`site-build.test.ts`, no `scripts/build-site.mjs`; `browser-checks.test.ts`, no `scripts/serve.mjs`). Failing tests: `shell-page.test.ts` 9, `shell-css.test.ts` 5, `shell-cards.test.ts` 4, `pages-workflow.test.ts` 2, `readme.test.ts` 2, `shell-config.test.ts` 2, `app-build.test.ts` 1 (R20.2, no `build:site`), `shell-dom.test.ts` 1, and P13, P14 and P15, 1 each. 88 tests pass, among them the new "Generators: arbMixedText ..." test and the changed workspace test, because the generator and the browser tsconfig entries are test setup written in this subtask. `npm run typecheck`: 18 errors. `npx playwright test`: no test ran, because the web server `scripts/serve.mjs` does not exist. `@playwright/test` 1.65.2 and `@axe-core/playwright` 4.14.1 were installed pinned exactly, with Chromium. One run.
    - Task runner: 14.1 was set in progress and completed through the task runner. The work was done directly, not by a sub-agent, because the limits say no sub-agent runs tests.
  - [x] 14.2 Implement until the tests pass, as "Revision 2: design review fixes" in the design says: `normalizeMappedFull`; the card, summary, page, footer, link and colour set changes in `skeleton/browser/`; `skeleton/browser/root-page.ts`, `scripts/build-site.mjs`, `scripts/serve.mjs`, `playwright.config.ts`, `.github/workflows/pages.yml`; the App_Config links; the README. Run the touched files, `npm run typecheck`, `npm run build` and `npm run test:browser` until all pass, and record the browser results here.
    - Result: Dec 2, 2026, the 15 touched Vitest files pass (122 tests) on the first run, P13, P14 and P15 included. `npm run typecheck` passes, now also over `e2e/` and `playwright.config.ts`. `npm run build` builds both Apps and the site.
    - Browser checks (`npm run test:browser`, Chromium from `@playwright/test` 1.65.2, `@axe-core/playwright` 4.14.1), Dec 2, 2026: 18 of 18 pass. Keyboard alone (R31.2): on each App, Tab reaches "Use the sample", the paste box and "Check" in that order; Enter on the sample button fills the box and moves focus to Check; Enter on Check shows the results and moves focus to the summary line; Tab then reaches every disclosure summary, each opened with Enter, and every footer link; every focused element shows an outline of at least 2 px. The root page reaches both app links. axe (R31.3): no serious or critical finding on the root page and on each App before and after checking the sample, with every disclosure open, in the light and the dark theme. Reduced motion (R31.4): 0 animations and 0 transitions. Requests (R31.5): each page asked only for its own files. Width (R31.6): at 1440 px the results sit right of the paste box, at 390 px below it, with no sideways scroll at either width, the summary line in view and focused, and the sample button as tall as Check with a visible border.
    - Test fix (Dec 2, 2026, during 14.2): the keyboard check labelled a focused element by its tag and text, so the 4 "Show the full clause" summaries of the funeral App shared one label and the walk stopped at the second. Labels now carry the element's position. A second run found that the pay-range App's collapsed "Does not apply" card hides the summary inside it until it is opened; the walk now opens each closed disclosure with Enter, as a keyboard user would, and checks that it opened. No check was weakened.
    - Code change (Dec 2, 2026, during 14.2): a comment in `skeleton/browser/root-page.ts` named an App folder, which "R1.6: ..." refuses; it now says "<app>/".
  - Result: Dec 2, 2026, the full run gave 1188 of 1189 passing; the one failure was the comment above. After the fix, a second full run passed: 104 files, 1189 tests. `npm run check:repo` passes (3 tests), and `node scripts/evidence.mjs verify` reports 158 entries. A scan of the 43 files added or changed since task 13 found no U+2013, U+2014 or U+2212; the only exclamation marks in their Markdown are the code already noted under "Final checks". 14.1 and 14.2 were set in progress and completed through the task runner, and built directly, with no sub-agent, because the limits say no sub-agent runs tests.
  - Follow-up (Dec 2, 2026): the user gave the addresses. The README now gives https://usv240.github.io/shall/, each App under it, and https://github.com/usv240/shall, and "R30.3: ..." checks all four and that the placeholder is gone. The stuck `npx playwright install chromium` process started in this repository on Dec 2 was stopped.
  - GitHub Pages (Dec 2, 2026): run https://github.com/usv240/shall/actions/runs/46929161808. Attempt 1: the build job passed on GitHub (`npm ci`, typecheck, `npx vitest --run` with 104 files passing, `npm run build:site`), and the deploy job failed with "Failed to create deployment (status: 404)", because the repository's Pages site did not exist yet (`gh api repos/usv240/shall/pages` answered 404). Pages was turned on with `gh api -X POST repos/usv240/shall/pages -f build_type=workflow`, which sets the source to GitHub Actions, as the user had meant to. Attempt 2 (`gh run rerun --failed`): build and deploy both passed.
  - Live check (Dec 2, 2026, `npm run test:live`, opt-in, Chromium, `e2e-live/live.spec.ts` with `playwright.live.config.ts`): 3 of 3 pass. https://usv240.github.io/shall/ loads with the heading "One skeleton, two apps" and links to both Apps. https://usv240.github.io/shall/funeral/ checks the sample and shows "1 possible violation, 3 pass", with focus on the summary line. https://usv240.github.io/shall/pay-range/ checks the sample and shows "1 possible violation, 1 pass, 1 not applicable". No page logged a console error, and every request went to https://usv240.github.io. The live test titles start with "live:", and the suite is outside `test:browser`, so it runs only on demand.  - _Requirements: R2.1, R4.2, R20.6, R21.2, R23.1 to R32.2. Properties: P13, P14, P15._

- [x] 15. Judges, glance and frame (revision 3)
  - Approved in advance Dec 2, 2026 by the user, on the conditions in `requirements.md` (revision 3). Builds Requirements 33 to 39, the changed R2.4, R4.5, R24.1 and R29.1, and properties P16 and P17 (design, "Revision 3: judges, glance and frame"). Run from the Kiro CLI: IDE hooks do not fire there, so each hook command is run by hand at the moment the hook would fire, and the notes say so. Locally each subtask runs only the test files it touches, with `--no-file-parallelism --maxWorkers=1`, plus `npm run typecheck` and the build; the full suite runs in the CI_Workflow. Each subtask writes its tests first, records the failing run, then builds until they pass, and is committed and pushed on its own.
  - [x] 15.1 CI. Write `skeleton/test/repo/ci-workflow.test.ts` ("R33.1: ...", "R33.2: ...", "R33.3: ...", "R33.4: ..."), then `.github/workflows/ci.yml`. Done when the test file passes and `pages.yml` is unchanged.
    - Failing run: Dec 2, 2026, 3 failing tests in `ci-workflow.test.ts` (R33.1 to R33.3: no `ci.yml`); R33.4 passes, as it should, because it pins the SHA-256 of `pages.yml` recorded before this task. `npm run typecheck`: 0 errors. One run.
    - Result: Dec 2, 2026, `ci-workflow.test.ts` and `pages-workflow.test.ts` pass (6 tests) and `npm run typecheck` passes. The first green run of the CI_Workflow is recorded under task 15. The PostTaskExec hook command (`node scripts/evidence.mjs tasks --via hook`) was run by hand from the Kiro CLI after ticking this box, because IDE hooks do not fire there.
  - [x] 15.2 README. `skeleton/test/repo/readme.test.ts` gains "R34.1: ..." to "R34.4: ..."; then the 3 README sections. Done when `readme.test.ts` passes.
    - Failing run: Dec 2, 2026, 4 failing tests in `readme.test.ts` (R34.1 to R34.4: no such sections); its 5 earlier tests pass. One run.
    - Result: Dec 2, 2026, `readme.test.ts` passes (9 tests) and `npm run typecheck` passes. The licences were read from each installed `package.json`; the source URLs and dates from `docs/sources.md` and each file's header. "Add a law" now has 4 numbered steps, which the Root_Page reuses in 15.6. The README names `.kiro/agents/` and `docs/agent-runs/`, which task 16 fills. PostTaskExec hook command run by hand from the Kiro CLI after ticking.
  - [x] 15.3 Results at a glance. `skeleton/test/property/shell-headline.property.test.ts` ("P16: ..."), `shell-cards.test.ts` gains "R35.1: ..." to "R35.3: ...", `shell-page.test.ts` gains "R35.4: ...", and P14 reads the new container. Then `headline` and `rest` in `cards.ts`, the render and the styles. Done when the touched files, `npm run typecheck` and `npm run build` pass.
    - Failing run: Dec 2, 2026, 7 failing tests in 4 files: `shell-cards.test.ts` 3 (R35.1 to R35.3, no `headline` or `rest`), `shell-page.test.ts` 2 (R35.4 and the R35.1 render test), `shell-css.test.ts` 1 (R35.1, no Headline rules) and P16 1. P14 passes with its render check moved to P16. `npm run typecheck`: 11 errors, all from the missing `headline`, `rest` and `NO_PV_FOUND`. The Vitest reporter logged the failing P16 to the evidence log by itself. One run, repeated once because a file edit landed during the first.
    - Result: Dec 2, 2026, the 6 touched files pass (55 tests, P7, P14 and P16 included), `npm run typecheck` and `npm run build` pass. The funeral sample now reads "1 possible violation" over "3 pass", and its Missing card no longer repeats its Required_Item. The opt-in live check (`e2e-live/live.spec.ts`) reads the Headline and the line under it. PostTaskExec hook command run by hand from the Kiro CLI after ticking.
  - [x] 15.4 The document beside its verdicts. `skeleton/test/property/shell-document-view.property.test.ts` ("P17: ..."), `skeleton/test/unit/shell-document.test.ts` ("R36.1: ..." to "R36.8: ..."), `shell-dom.test.ts` gains the edit, mode and jump handlers, and the touched revision 2 tests (R2.1, R23.1, R25.1) follow the new structure. Then `document-view.ts`, `cards.ts`, `render.ts`, `dom.ts` and `shell.css`, and R31.6 in `e2e/pages.spec.ts`. Done when the touched files, `npm run typecheck`, `npm run build` and `npm run test:browser` pass.
    - Failing run: Dec 2, 2026, 11 Vitest files run: 6 failing tests in 4 files and 2 files that fail to load (`shell-document.test.ts`, 8 tests, and `shell-document-view.property.test.ts`, P17, because `skeleton/browser/document-view.ts` does not exist). Failing tests: `shell-dom.test.ts` 2 (R36.1 and R36.6: no `onEdit`, no mode), `shell-css.test.ts` 2 (no `--mark-bg` in either set), `shell-cards.test.ts` 1 (R4.2 now expects `number` first), `shell-page.test.ts` 1 (R23.1 now expects a quote link after each block quote). `npm run typecheck`: 16 errors, all from the missing module and names. One run.
    - Result: Dec 2, 2026, the 11 touched files pass (79 tests, P7, P13, P17 and P12 screen part included), `npm run typecheck` and `npm run build` pass, and `npm run test:browser` passes (20 of 20, with the 2 new "R36: ..." checks: the paste box is hidden, the Document_View text equals the sample, one numbered link per quote, by keyboard a quote leads to its Highlight link and every Highlight link to its card, the address bar keeps no hash, and "Edit the text" brings back the text with focus in the box). R31.6 now measures the Document_View against the results, and the button sizes before Check. R31.3 (axe, serious and critical) passes with the Document_View shown.
    - Test fix (Dec 2, 2026, during 15.4): "R28.3: ..." read `white-space: pre-wrap` as the colour "white"; it now reads only the value after the colon and refuses a colour word followed by a hyphen. No colour check was weakened. "R36.1: ..." expected the ids inside the paste area without the area's own id; it now includes it. The first "R36: ..." browser run on the pay-range App focused the quote link of the collapsed "Does not apply" card, which a browser cannot focus until the card is opened; the check now starts from a visible quote link and also walks every Highlight link, the collapsed card's included.
    - PostTaskExec hook command run by hand from the Kiro CLI after ticking.
  - [x] 15.5 Type with intent. `shell-css.test.ts` gains "R37.1: ..." to "R37.4: ..." and R2.7 resolves the scale. Then the type scale and the 2 stacks in `shell.css`. Done when `shell-css.test.ts`, `npm run typecheck` and `npm run build` pass.
    - Failing run: Dec 2, 2026, 4 failing tests in 2 files: `shell-css.test.ts` 3 (R37.1 no font stacks, R37.3 the document rule is shared with law quotes, R37.4 no type scale) and `shell-page.test.ts` 1 (R37.1, no `law-words` span). R37.2 passes, as it should: the styles never loaded a font. `npm run typecheck`: 0 errors. One run.
    - Result: Dec 2, 2026, `shell-css.test.ts` and `shell-page.test.ts` pass with P7 and P13 (34 tests), `npm run typecheck` and `npm run build` pass, and `npm run test:browser` passes (20 of 20). The scale is body 1rem, h4 1.125rem, h3 1.25rem, h2 1.5rem, h1 2rem and display 3rem; h1 grew from 1.75rem and h2 from 1.375rem to fit it. Law quotes and the Required_Item use `ui-serif, Georgia, Cambria, "Times New Roman", Times, serif`; document quotes keep the sans and the left rule; law quotes lose the rule. No byte of font is downloaded.
    - Test fix (Dec 2, 2026, during 15.5): "R2.9: ...", "R28.1: ..." and "R28.2: ..." read every custom property of `:root` as a colour, so the new size and font properties broke them; they now read only the `#rrggbb` properties, and every colour is still checked. "R2.7: ..." now resolves `var(--size-...)` and still requires 1rem or more for every size.
    - PostTaskExec hook command run by hand from the Kiro CLI after ticking.
  - [x] 15.6 A root page that shows the skeleton. `site-build.test.ts` gains "R38.1: ..." to "R38.5: ..." and the changed "R29.1: ...", `shell-config.test.ts` gains "R38.2: ...". Then `featured` in `app-config.ts` and both App_Configs, `root-page.ts`, `scripts/build-site.mjs` and the styles. Done when the touched files, `npm run typecheck`, `npm run build` and `npm run test:browser` pass.
    - Failing run: Dec 2, 2026, 6 failing tests in 2 files: `site-build.test.ts` 4 (the changed R29.1 and R38.1: no "Shall" heading; R38.3: `buildSite` returns no metafile inputs; R38.4: no `ADD_LAW_STEPS`), `shell-config.test.ts` 2 (R38.2: no `featured` and no featured checks). R38.5 already passes, because the Root_Page already loaded the shared `app.css`. `npm run typecheck`: 17 errors, from the missing names. One run.
    - Result: Dec 2, 2026, the touched files pass with R1.6, P7 and the steering test (33 tests), `npm run typecheck` and `npm run build` pass, and `npm run test:browser` passes (20 of 20). The Root_Page now sets 3 Featured_Clauses with "shall" and "must" marked (16 CFR 453.3(b)(2) and RCW 49.58.110(1)(a)(i) as verbatim excerpts, Cal. Lab. Code 432.3(c)(3) whole), each with its citation and "Text retrieved 2026-11-15"; then the 2 App cards with their packs, citations and an "Open" link; then the diagram, counted from the esbuild metafiles (shared: Extractor 309, Check engine 1,738, Browser shell 1,043 lines; funeral: Rule packs 167, Page settings 67; pay-range: Rule packs 245, Page settings 69, on the Windows working copy); then the 4 steps, the scope sentences and the disclaimer once. `buildSite` now runs `checkAppConfig` on each App and fails on any problem (R38.2). Measured with Chromium at 390, 768 and 1440 px: no sideways scroll. The opt-in live check now expects the heading "Shall".
    - Test fix (Dec 2, 2026, during 15.6): "R25.2: ..." required every width query to be the 1024 px one; the Root_Page's own grids add a 768 px query. The test now requires that no query but 1024 px touches the App layout (`.layout`, the 3 columns and `.scope`), which is what R25.2 asks.
    - PostTaskExec hook command run by hand from the Kiro CLI after ticking.
  - [x] 15.7 Finish the frame. `shell-page.test.ts` gains "R39.2: ..." and the changed "R2.4: ..."; `e2e/visual.spec.ts` ("R39.1: ...", "R39.3: ...", "R39.4: ...") and R39.5 in `e2e/pages.spec.ts`. Then the scope structure and the shared frame. Done when the touched files, `npm run typecheck`, `npm run build` and `npm run test:browser` pass.
    - Failing run: Dec 2, 2026, `shell-page.test.ts`: 3 failing tests (the changed R2.4, R39.2: a list inside a list item, R39.1: no shared frame). `npm run test:browser`: 6 of 28 failing, every "R39.1 and R39.3: ..." page and theme (the footer and title bar edges differ from the main content). R39.4 and the axe checks with no impact filter (R39.5) already pass. `npm run typecheck`: 0 errors. One run.
    - Result: Dec 2, 2026, `shell-page.test.ts`, `shell-css.test.ts`, `site-build.test.ts` and P7 pass (42 tests), `npm run typecheck` and `npm run build` pass, and `npm run test:browser` passes (28 of 28). `e2e/visual.spec.ts` checks the Root_Page and each App at 390, 768 and 1440 px in both themes, before and after checking the sample: no sideways scroll, and the footer and title bar edges within 1 px of the main content; it saves 30 full-page screenshots under `test-results/`, which the CI_Workflow keeps. R39.4: the count is 3 times the body size in the possible violation colour, law quotes and the Required_Item are in `ui-serif`, document quotes in `system-ui` with their left rule; the Document_View, Highlights, links and "Edit the text" are covered by "R36: ..." in `pages.spec.ts`. axe finds no violation of any impact on any page, before and after the check, with every disclosure open, in both themes. The scope list now has 3 level 3 headings, each over one flat list.
    - PostTaskExec hook command run by hand from the Kiro CLI after ticking.
  - Done when every subtask above is ticked and a CI_Workflow run on the last commit is green; its address goes here.
  - Result: Dec 2, 2026, CI_Workflow run https://github.com/usv240/shall/actions/runs/47038942539 on 1f251da is green: `npm run typecheck`, `npx vitest --run` (108 files, 1228 tests), `npm run test:browser` (28 of 28) and `npm run build`. Pages run https://github.com/usv240/shall/actions/runs/47038942378 on the same commit passed. The earlier CI runs of 15.1 to 15.6 were green too. Ticked by hand from the Kiro CLI; the PostTaskExec hook command was run by hand after ticking.
  - _Requirements: R2.4, R4.5, R24.1, R29.1, R33.1 to R39.5. Properties: P16, P17._

- [x] 16. Clause auditor agent
  - Approved in advance Dec 2, 2026 by the user (revision 3, Requirement 40).
  - [x] 16.1 Write `skeleton/test/repo/clause-auditor.test.ts` ("R40.1: ...", "R40.2: ...", "R40.3: ..."), then `.kiro/agents/clause-auditor.json` in the Kiro CLI format, checked with `kiro-cli agent validate`. Done when the test's R40.1 and R40.2 pass and `kiro-cli agent validate` accepts the file.
    - Failing run: Dec 2, 2026, 3 failing tests in `clause-auditor.test.ts` (R40.1 to R40.3: no agent and no report). One run.
    - Result: Dec 2, 2026, R40.1 and R40.2 pass; R40.3 fails until 16.2 saves the report, as planned. The format was checked against the Kiro docs (configuration reference, tools and headless pages on kiro.dev): Kiro CLI 3.8.1 reads V3 JSON agents with `tools`, `permissions` rules and `resources`; `allowedTools` is the 2.x form and is not used. Unghost's IDE Markdown agents were not copied. The agent has the `read` tool tag only, and its rules allow `fs_read` and deny `fs_write`, `shell`, `web_fetch` and `web_search`; its prompt sits in `.kiro/agents/prompts/clause-auditor.md`. `kiro-cli agent validate --path .kiro/agents/clause-auditor.json` exits 0, and `kiro-cli agent list` shows it as a workspace agent in the v3 format. The PostTaskExec hook command was run by hand from the Kiro CLI after ticking.
  - [x] 16.2 Run it once with `kiro-cli chat --agent clause-auditor --no-interactive`, save the report to `docs/agent-runs/clause-auditor-2026-12-02.md`, log it with `node scripts/evidence.mjs note --via manual`, and fix each finding or record why not, here. Done when R40.3 passes, every finding has a line here, and a CI_Workflow run on the last commit is green.
    - Run: Dec 2, 2026, from the repository root at 69c776e, `kiro-cli chat --agent clause-auditor --no-interactive --v3 --trust-workspace --trust-tools=read_file,grep_search,file_search,list_directory "<prompt>"`, exit code 0, 42 file reads (1 failed, not named by the agent), no write or shell tool. The first try without `--v3` exited with code 4 ("Mode 'clause-auditor' not found"), because a headless run starts the V2 engine, which does not load a V3 agent. The report is saved at `docs/agent-runs/clause-auditor-2026-12-02.md` with a header that gives the command and the one change made to it: the CLI's UTF-8 output, decoded by PowerShell as code page 437, was decoded back. Logged with `node scripts/evidence.mjs note --via manual` (run by hand from the Kiro CLI); `node scripts/evidence.mjs verify` reports 172 entries.
    - Its result: Check 1 passed for all 11 quoted clauses (Pack_Spec, pack module and source file word for word equal, dates match, guidance only from `guidance-` files). Check 2 read 32 files and found no forbidden word and no "violation" outside "possible violation". Check 3 resolved all 10 pack citations and the README's copies of them.
    - Finding 1 (card readings "Found", "Missing", "Cannot tell", "Does not apply" name verdicts in other words): not changed. Why: the readings are decision D2, approved Dec 1, 2026, and each card also shows the exact verdict name as its Verdict_Label (R4.9, P6), so legal.md's 4 names are always shown. The agent's 2 suggested fixes would change the readings or add an exception to `legal.md`, and the revision 3 approval forbids changing verdict wording or `legal.md`. Left for the user to decide. Dec 3, 2026: the user decided to keep the card readings, so decision D2 stands (recorded in both agent-run reports).
    - Finding 2 (README cites "Georgia v. Public.Resource.Org, 590 U.S. 255 (2020)" and "17 U.S.C. 105" with no source file): fixed in the README. The citations explain the sources' copyright status, are not clauses the apps check or show, and the README now says so. No source file was added.
    - Result: Dec 2, 2026, `clause-auditor.test.ts` (R40.1 to R40.3) and `readme.test.ts` pass (12 tests) and `npm run typecheck` passes. The commit of 16.1 (69c776e) had R40.3 failing by design, so its CI run is red; the CI run for this subtask is recorded under task 16. PostTaskExec hook command run by hand from the Kiro CLI after ticking.
  - Result: Dec 2, 2026, CI_Workflow run https://github.com/usv240/shall/actions/runs/47040277057 on c0b4fbf is green: type check, `npx vitest --run` (109 files, 1231 tests), `npm run test:browser` (28 of 28) and the build. Pages run https://github.com/usv240/shall/actions/runs/47040277065 on the same commit passed. The CI run of 69c776e (https://github.com/usv240/shall/actions/runs/47039474235) failed only on R40.3, which waited for the report of 16.2. Ticked by hand from the Kiro CLI; the PostTaskExec hook command was run by hand after ticking.
  - _Requirements: R40.1 to R40.4. Properties: none._

- [x] 17. First-time visitors and judges (revision 4)
  - Approved in advance Dec 3, 2026 by the user, on the conditions in `requirements.md` (revision 4). Builds Requirements 41 to 46, the changed R2.1, R2.6, R8.4, R29.3, R31.5 and R39.3, and properties P18 and P19 (design, "Revision 4: first-time visitors and judges"). Run from the Kiro CLI, as tasks 15 and 16 were: each hook command is run by hand at the moment the hook would fire, and the notes say so. Locally each subtask runs only the test files it touches, with `--no-file-parallelism --maxWorkers=1`, plus `npm run typecheck`, the build and the browser checks it touches; the full suite runs in the CI_Workflow. Each subtask writes its tests first, records the failing run, then builds until they pass, and is committed and pushed on its own.
  - [x] 17.1 Info buttons. Write `skeleton/test/unit/shell-info.test.ts` ("R41.1: ...", "R41.2: ...", "R41.6: ...", "R41.7: ...", "R41.8: ...", "R41.9: ..."), `skeleton/test/property/shell-info.property.test.ts` ("P18: ..."), `skeleton/test/property/toggletip.property.test.ts` ("P19: ..."), `skeleton/test/repo/byte-budget.test.ts` ("R46.1: ..."), the changed "R29.3: ..." in `site-build.test.ts`, the changed "R2.6: ..." in `shell-page.test.ts`, the CSS check in `shell-css.test.ts`, and `e2e/help.spec.ts` ("R44.1: ...", "R44.2: ...", "R44.4: ..."), with `/help.js` in R31.5 and the longer walk of R31.2. Then `info.ts`, the texts, `infoTerms` in both App_Configs, the render, Document_View and Root_Page places, the styles, `help-dom.ts`, `root-main.ts`, the Help_Script build and the tsconfig entries. Done when the touched files, `npm run typecheck`, `npm run build` and `npm run test:browser` pass.
    - Failing run: Dec 3, 2026, 7 Vitest files run: 4 failing tests in 4 files (`byte-budget.test.ts` R46.1, no `help.js`; `site-build.test.ts` the changed R29.3, no script; `shell-css.test.ts` R41.2, no Info_Button rules; `shell-page.test.ts` the changed R2.6, no Info_Button) and 3 files that fail to load (`shell-info.test.ts` and `toggletip.property.test.ts`, no `info.ts` and no `toggletip.ts`; `shell-info.property.test.ts`, no `INFO`). 39 tests pass. `npm run typecheck`: 27 errors, all from the missing modules and names. `npx playwright test e2e/help.spec.ts` with an 8 s test timeout: 20 of 20 failing. A first browser run with the 60 s timeout ran past the 10 minute command limit and was stopped; while finding it, a Playwright `test-server` process started from the Kiroween folder (not by this run, probably the IDE's Playwright extension) was stopped by mistake. One run each.
    - Result: Dec 3, 2026, the 28 Shell, site, budget and workspace test files pass (160 tests, P7, P13, P17, P18 and P19 included), `npm run typecheck` and `npm run build` pass, and `npx playwright test` passes 48 of 48 (the 28 earlier checks and 20 new "R44: ..." checks). Sizes after the build, in bytes: `funeral/app.js` 97,691, `pay-range/app.js` 97,788, `app.css` 8,655, Root_Page `index.html` 16,161, `help.js` 3,702; every R46 budget holds.
    - Design change (Dec 3, 2026, during 17.1): the first browser run found axe "nested-interactive (serious)" on the collapsed card's `summary`, because D31 put the Info_Buttons inside it. D31 now gives a collapsed card the same number, reading and label lines as an open card, each with its Info_Button, above a closed "Show the details" disclosure; `requirements.md` and `design.md` say so. R4.8 still holds.
    - Test changes (Dec 3, 2026, during 17.1), each because an Info_Button now sits in the element, with no check weakened: "R27.1: ..." and the changed "R2.6: ..." leave out the `info-button` buttons when they list the action buttons; "R35.1: ..." expects the Headline's Info_Button after its words; the Root_Page checks of `site-build.test.ts` read the HTML with the Info_Button markup removed (it holds no text, D27), and "R29.1: ..." also checks the raw heading holds one; "R29.4: ..." lists `help.js`; the workspace test lists the 2 new browser-only files. In `e2e/help.spec.ts`, "R44.1: ..." first pressed a second button that the first button's open tip covered; it now uses the last button on the page.
    - Hook commands run by hand from the Kiro CLI: `npm run check:pack-spec` after each save of `requirements.md` (passes), and the PostTaskExec command after ticking this box.
  - [x] 17.2 Guide. `shell-info.test.ts` gains "R42.1: ...", `shell-source-words.test.ts` gains "R42.5: ..." in place of the storage part of "R8.4: ...", the changed "R2.1: ..." in `shell-page.test.ts`, and `e2e/help.spec.ts` gains "R44.3: ...". Then the Guide in `render.ts` and `root-page.ts`, `bindGuide` and `guideClosed` in `help-dom.ts`, and its styles. Done when the touched files, `npm run typecheck`, `npm run build` and `npm run test:browser` pass.
    - Failing run: Dec 3, 2026, 3 Vitest files run: 4 failing tests (`shell-info.test.ts` R42.1, no Guide; `shell-page.test.ts` the changed R2.1 and R2.6, no Guide and no close button; `shell-source-words.test.ts` R42.5, no Guide flag), 28 passing. `npx tsc -p tsconfig.json`: 7 errors, from the missing texts and the `renderPage` option. `npx playwright test e2e/help.spec.ts -g "R44.3"`: 3 of 3 failing. One run.
    - Result: Dec 3, 2026, the 26 Shell, site and budget test files pass (132 tests), `npm run typecheck` and `npm run build` pass, and `npx playwright test` passes 51 of 51. The Guide is `renderGuide` in the new `skeleton/browser/guide.ts`, used by `render.ts` and `root-page.ts`; its flag is the only browser storage the Shell names, in `help-dom.ts`, inside 2 `try` blocks.
    - Size fix (Dec 3, 2026, during 17.2): with the Guide, `pay-range/app.js` reached 99,885 bytes, 115 under its R46 budget. The Root_Page's own Info_Texts moved from `INFO` to `ROOT_INFO` in `shell-text.ts`, which the App bundles leave out, so each `app.js` is about 2,500 bytes smaller (funeral 97,250, pay-range 97,347). No budget was raised.
    - CI of 17.1 (https://github.com/usv240/shall/actions/runs/47048468515): red, 2 of 48 browser checks, "R31.6: ... at 390 px", with the Summary_Line just above the top of the viewport on the Linux runner; locally it passed. The Info_Buttons give lines fractional heights and scrolling rounds to whole pixels, so the check now allows up to 1 px above the top and prints the measured top. The Pages run of 17.1 was green.
    - Hook commands run by hand from the Kiro CLI: the PostTaskExec command after ticking this box.
  - [x] 17.3 Principles. `e2e/help.spec.ts` gains "R43.2: ...", "R43.3: ...", "R43.4: ..." and "R43.5: ...", `e2e/visual.spec.ts` adds 320 px, and `skeleton/test/repo/judge-audit.test.ts` gains "R43.1: ...". Then fix what they find. Done when the touched files and `npm run test:browser` pass.
    - Failing run: Dec 3, 2026, `npx playwright test e2e/help.spec.ts e2e/visual.spec.ts -g "R43|R39"`: 4 of 20 failing. "R43.2: ..." on both Apps: the 2 footer links were 21 px tall. "R43.3: ..." on both Apps: the Paste_Box counted as out of view, because the check asked for the whole element in view. "R43.4: ...", "R43.5: ..." and the 320 px visual checks passed. `judge-audit.test.ts` "R43.1: ..." passed at once, because the table and its tests were written in this task and 17.1. One run.
    - Fixes: links on their own line (footer, "Show in your document", the list of R36.5) are now at least 24 px tall. R43.3 now follows WCAG 2.4.11 (minimum), which asks that a focused element is not entirely hidden: some of it must be in the viewport, and the middle of that part must not be covered. `requirements.md` R43.3 says so.
    - Result: Dec 3, 2026, `npx playwright test` passes 63 of 63, and `shell-css.test.ts`, `judge-audit.test.ts` and `byte-budget.test.ts` pass (16 tests). CI_Workflow run of 17.2, https://github.com/usv240/shall/actions/runs/47049981552, and its Pages run were green.
    - Hook commands run by hand from the Kiro CLI: `npm run check:pack-spec` after saving `requirements.md` (passes), and the PostTaskExec command after ticking this box.
  - [x] 17.4 Judge audit. `judge-audit.test.ts` gains "R45.3: ...". Run the Clause_Auditor with `--v3` over the revision 4 copy, save its report to `docs/agent-runs/clause-auditor-2026-12-03.md` and log it with `node scripts/evidence.mjs note --via manual`. Read `C:/Hackathons/Kiroween 2026/Rules.md` (read only), score the live site, the README and `.kiro/`, save `docs/agent-runs/judge-audit-2026-12-03.md`, fix every gap that fits the conditions, and list the rest. Record each finding here. Done when R45.3 passes and a CI_Workflow run on the last commit is green.
    - Failing run: Dec 3, 2026, `judge-audit.test.ts`: 1 failing test (R45.3, no audit file), R43.1 passing. One run.
    - Clause_Auditor run: Dec 3, 2026, at ab505f2, `kiro-cli chat --agent clause-auditor --no-interactive --v3 --trust-workspace --trust-tools=read_file,grep_search,file_search,list_directory` with a prompt file that added a fourth check over the revision 4 copy. Exit code 0, 177 s, 48 file reads, no write or shell tool. Report: `docs/agent-runs/clause-auditor-2026-12-03.md`, logged with `node scripts/evidence.mjs note --via manual`. Checks 1 and 2 had no finding.
    - Clause audit finding 1 (the README's 2 copyright citations have no source file, as on Dec 2): not changed in the README, which already says they are not clauses Shall checks or shows. The auditor suggested writing that exemption into the audit rules, so `.kiro/agents/prompts/clause-auditor.md` now says it; `kiro-cli agent validate` still accepts the agent.
    - Clause audit finding 2 (the "possible violation" Info_Text did not say what the verdict carries, and used "X, not Y"): fixed. It now reads "The text may not meet this rule. The card quotes the clause and its citation, and shows the exact words or the missing item."
    - Clause audit finding 3 (Guide step 3 said every card gives its proof, which a needs human review card does not): fixed in both Guides: "each card gives a verdict and the reason for it."
    - Judge audit: `docs/agent-runs/judge-audit-2026-12-03.md`. Scores: Potential Impact 4, Technological Implementation 4.5, Design 4, Innovation 4, Presentation 3, out of 5. Fixed in this round, beyond tasks 17.1 to 17.3: "may break" and "every clause it breaks" became "may not meet" in the README, `.kiro/steering/product.md` and `docs/brief.md`; the README names the guide, the "i" buttons, the one stored flag, the new checks, the property tests and the 2 new reports. Not fixed, each with its reason in the audit: the demo video and the MCP and powers part of the write-up (the entrant's), PDF, photo and web intake and deeds (later specs, and they would need network requests), the hooks that the Kiro CLI does not fire, the number of Tab stops, and no Halloween look.
    - Live check (`npm run test:live`, opt-in) on Dec 3, 2026: 3 of 3 pass.
    - Result: Dec 3, 2026, `judge-audit.test.ts` (R43.1, R45.3), `readme.test.ts`, `clause-auditor.test.ts`, `steering-hooks.test.ts`, `shell-info.test.ts`, P7 and P18 pass (27 tests), `npm run typecheck`, `npm run build`, `byte-budget.test.ts` and `site-build.test.ts` pass, and `npx playwright test` passes 63 of 63.
    - Hook commands run by hand from the Kiro CLI: `npm run check:pack-spec` is not needed (no matched file saved); the PostTaskExec command after ticking this box.
  - Done when every subtask above is ticked and a CI_Workflow run and a Pages run on the last commit are green; their addresses go here.
  - Result: Dec 3, 2026, CI_Workflow run https://github.com/usv240/shall/actions/runs/47053865182 on 12fcdf8 is green: `npm run typecheck`, `npx vitest --run` (114 files, 1246 tests), `npm run test:browser` (63 of 63) and `npm run build`. Pages run https://github.com/usv240/shall/actions/runs/47053865167 on the same commit passed. The CI runs of 17.2 and 17.3 were green; the one of 17.1 was red on "R31.6: ... at 390 px", fixed in 17.2. Ticked by hand from the Kiro CLI; the PostTaskExec hook command was run by hand after ticking.
  - _Requirements: R2.1, R2.6, R8.4, R29.3, R31.5, R39.3, R41.1 to R46.2. Properties: P18, P19._

- [x] 18. People and judges (revision 5)
  - Approved in advance Dec 3, 2026 by the user, as spec 03 revision 5, task 18, on the conditions in `requirements.md` (revision 5). Builds Requirements 47 to 56, the changed R1.1, R1.4, R2.1, R2.10, R8.4, R24.1, R24.2, R27.1, R27.2, R28.1, R29.1, R29.3, R29.4, R31.5, R36.6, R38.1, R38.3, R39.1, R41.8, R42.1, R42.5 and R46.1, and properties P20 to P22 (design, "Revision 5: design for people and judges"). Run from the Kiro CLI, as tasks 15 to 17 were: each hook command is run by hand at the moment the hook would fire, and the notes say so. Locally each subtask runs only the test files it touches, with `--no-file-parallelism --maxWorkers=1`, plus `npm run typecheck`, `npm run build` and the browser checks it touches; the full suite runs in the CI_Workflow. Each subtask writes its tests first, records the failing run, then builds until they pass, and is committed and pushed on its own.
  - [x] 18.1 Light first and Night reading (R47). Tests: `shell-css.test.ts` (the Night_Set under `[data-theme="night"]`, no `prefers-color-scheme` query, the `color-scheme` values, the new contrast pairs), `shell-source-words.test.ts` (storage only in `prefs.ts`, only the 2 keys), `shell-page.test.ts` (the toggle on App pages), `site-build.test.ts` (the toggle and `theme.js` on the Root_Page), `byte-budget.test.ts` (`theme.js`), and `e2e/theme.spec.ts`; the "dark" runs of `visual.spec.ts`, `pages.spec.ts` and `help.spec.ts` set night through the Theme_Flag. Then `prefs.ts`, `theme-boot.ts`, `bindTheme`, the builds, the 2 `index.html` files, the tokens and `.kiro/steering/design-system.md`.
    - Failing run: Dec 3, 2026, 7 Vitest files run: 15 failing tests, 75 passing. `shell-css.test.ts` 4 (R28.1 and R28.2 find no night set, R47.5 twice: a `prefers-color-scheme` query and no new tokens), `shell-source-words.test.ts` 2 (R8.4 and R42.5: no `prefs.ts`), `shell-page.test.ts` 2 (R47.2 and R2.6: no Theme_Toggle), `site-build.test.ts` 3 (R29.3, R29.4 and R47.2: no `theme.js`), `app-build.test.ts` 2 (R20.3 and R20.6: no `theme.js`), `byte-budget.test.ts` 1 (no `theme.js`), `workspace.test.ts` 1 (the 2 new browser-only files). `npx playwright test e2e/theme.spec.ts`, with the site built before any change: 10 of 10 failing (no toggle; the dark system setting gave the dark set). One run each.
    - Result: Dec 3, 2026, the 9 touched Vitest files pass (104 tests), `npm run typecheck` and `npm run build` pass, and `npx playwright test` passes 73 of 73 (the 63 earlier checks, with the "night" runs set by the Theme_Flag, and 10 new "R47: ..." checks). `.kiro/steering/design-system.md` is changed in this commit with the wording of the approval. Sizes after the build, in bytes: `theme.js` 366 (each of 3), `funeral/app.js` 98,847, `app.css` 10,148, Root_Page `index.html` 17,335, `help.js` 6,145.
    - Test changes, each because the page now has the Theme_Toggle or the Theme_Script, with no check weakened: "R2.6: ..." lists `theme-toggle` as the first action button; "R20.3: ...", "R20.6: ...", "R29.3: ...", "R29.4: ..." and "R31.5: ..." list `theme.js`; "R28.1: ...", "R28.2: ..." and "R28.3: ..." read the night set from `html[data-theme="night"]`, and the band colours and the 2 background tokens are checked as pairs in "R47.5: ..."; "R25.2: ..." no longer names the dark media query.
    - Hook commands run by hand from the Kiro CLI: `npm run check:pack-spec` after saving `requirements.md` (passes), and the PostTaskExec command after ticking this box.
  - [x] 18.2 The person's moment (R48, R49.1, R49.2, R49.5). Tests: `shell-config.test.ts` (every new `checkAppConfig` code, both configs clean, the Fact address in `docs/brief.md` and `docs/sources.md`), `shell-page.test.ts` (the band order, `a.home`, the Moment, the Fact link with `rel="noreferrer"`, the marked Featured_Clauses, `data-voice`, the paste label, hint and `aria-describedby`, the sample prompt and the Check label), P7 over every new string. Then the App_Config members, both App_Configs, the band and the form.
    - Failing run: Dec 3, 2026, 4 Vitest files run: 13 failing tests, 34 passing. `shell-config.test.ts` 4 (R48.3, R48.4 twice, R49.1: no new members or codes), `shell-page.test.ts` 5 (R48.1, R48.2, R49.2, R49.5 and the changed R1.4: no Header_Band), `shell-info.test.ts` 2 (R41.7 reads the App's label, R42.1 has no `guideSteps`), P7 1 (no `appWords`), and R23.1 1, because the first version of the generator drew new values and so changed the configs the earlier seeds give. The generator now derives the new members from the values it already draws, so every earlier seed gives the same config. One run.
    - Result: Dec 3, 2026, the 10 touched Vitest files pass (95 tests, P7 and P18 included), then `byte-budget.test.ts`, `app-build.test.ts`, `site-build.test.ts` and `readme.test.ts` pass; `npm run typecheck` and `npm run build` pass; `npx playwright test` passes 73 of 73. `npm run check:repo` passes after saving `docs/sources.md`.
    - Decision (Dec 3, 2026, R46): with the Header_Band and the new App_Config members, `funeral/app.js` reached 104,077 bytes and `pay-range/app.js` 103,851, over the 100,000 budget. As the approval says, `scripts/build-app.mjs` now sets `minifyWhitespace: true` in the one set of esbuild options that the App, Help_Script and Theme_Script builds share; names and strings stay as written. Sizes after: `funeral/app.js` 82,397, `pay-range/app.js` 81,490, `help.js` 4,553, `theme.js` 234. No budget was raised.
    - Source (addendum of Dec 3, 2026): the FTC press release was read again with the Kiro web_fetch tool on Dec 3, 2026, and `docs/sources.md` gains "Facts shown on the pages" with its address, the figures (278 providers, 73 or 26% with no price information after business hours, at least 33% with package prices and no itemized prices) and the retrieval date. The funeral Fact says 278.
    - Copy choices: the pay-range App_Config sentence keeps its Info_Term "states its pay" ("..., to see whether it states its pay, and quotes the words each result rests on."), and the funeral one keeps "general price list" and "FTC Funeral Rule". The Lead's Info_Text names the App's document, so it sits in the pay-range App_Config as `feature.info` (D37, R1.6). The excerpt note's Info_Text moved from `ROOT_INFO` to `INFO`, because the App pages show it now.
    - Test changes, with no check weakened: "R1.4: ..." names the Header_Band (`.band`) in place of the title bar; "R2.1: ..." and "R27.1: ..." read the App's label and prompt; "R37.4: ..." and "R2.7: ..." know the 2 fluid steps of the band, read at their smallest size; "R44.3: ..." measures the main action on the page instead of the viewport, because the taller band can make the click on "Close the guide" scroll; "R31.2: ..." also walks from the top of the page after the check, because the band above the results now holds links (the wordmark and the Fact's source).
    - Hook commands run by hand from the Kiro CLI: `npm run check:repo` after saving `docs/sources.md` (passes), and the PostTaskExec command after ticking this box.
  - [x] 18.3 Checklist and scope (R50, P22). Tests: `shell-page.test.ts`, `shell-dom.test.ts` (the Checklist comes back), `skeleton/test/property/shell-checklist.property.test.ts`, the clause count check in `shell-config.test.ts`. Then `renderChecklist`, the scope line and the jump target.
    - Failing run: Dec 3, 2026, 4 Vitest files run: 8 failing tests, 43 passing. `shell-page.test.ts` 2 (R50.1 and R50.2: no Checklist, no scope line), `shell-config.test.ts` 1 (R50.3: no `clause_count_mismatch`), `shell-dom.test.ts` 4 (R50.1 and the changed R2.2, R2.3 and R36.6: the results column is left empty), P22 1 (no `renderChecklist`). One run.
    - Result: Dec 3, 2026, the touched files pass with every Shell property (`skeleton/test/property`, 47 files, 180 tests, with `shell-page.test.ts`, `shell-cards.test.ts`, `shell-document.test.ts` and `shell-run.test.ts`), `npm run typecheck` and `npm run build` pass, and `npx playwright test` passes 73 of 73. The funeral page lists 4 items under "FTC Funeral Rule: general price list"; the pay-range page lists 1 California item and 2 Washington items. After a check, the funeral section says "This checks 4 clauses of this law, not all of it.", California 2 and Washington 3. The generated App_Configs state their count, derived from the values already drawn, so the earlier seeds still give the same configs.
    - Test changes, with no check weakened: "R2.2: ...", "R2.3: ..." and "R36.6: ..." in `shell-dom.test.ts`, and "R36: ..." in `pages.spec.ts`, expect the Checklist where they expected an empty results column (R50.1); "R36.1: ..." lists `paste-hint` in the paste area (R49.5); "R36.4: ..." counts the page's `#scope` as a jump target; the keyboard walk of "R31.2: ..." ends on an element it has seen, not on a repeated label, because each Pack_Section has its own "What is not checked" link.
    - Hook commands run by hand from the Kiro CLI: the PostTaskExec command after ticking this box.
  - [x] 18.4 Next steps (R51, P20). Tests: `shell-cards.test.ts`, `shell-page.test.ts`, `skeleton/test/property/shell-next-step.property.test.ts`; the funeral sample shows exactly one Next_Step (embalming) and the pay-range sample exactly one (benefits); P2 still reads only `data-quote="law"`. Then `nextStep` in `cards.ts` and its render.
    - Failing run: Dec 3, 2026, 4 Vitest files run: 6 failing tests, 66 passing. `shell-cards.test.ts` 3 (R51.1, R51.3 and the changed R4.2: no `nextStep`), `shell-config.test.ts` 1 (R51.2: no Next_Step codes), `shell-page.test.ts` 1 (R51.1: no `div.next-step`), P20 1. One run.
    - Result: Dec 3, 2026, the 9 touched Vitest files pass (84 tests, P2, P7, P13, P18 and P20 included), `npm run typecheck` and `npm run build` pass, and `npx playwright test` passes 73 of 73. The funeral sample shows exactly one Next_Step, on the embalming card; the pay-range sample exactly one, on the Washington benefits card. Each of the 6 quotes is a verbatim part of a law Clause its Check implements, and P20 also finds it in the saved source file. A card takes the citation from the Clause that holds the quote.
    - Test changes, with no check weakened: "R4.2: ..." lists `nextStep` as the card's last member; "R2.6: ..." accepts `law-excerpt` block quotes; P13 leaves the `law-excerpt` block quote to P20, so P2 and P13 still read only `data-quote="law"` and `"guidance"`.
    - CI of 18.2 (https://github.com/usv240/shall/actions/runs/47061652190) and 18.3 (https://github.com/usv240/shall/actions/runs/47062688838): red on 1 test, "R43.1: every test the principles table names exists", because 18.2 renamed "R1.4: ..." to name the Header_Band and the principles table in `design.md` still gave the old title. Their Pages runs stopped at the same test, so the live site kept the 18.1 build. The table now gives the new title, and `judge-audit.test.ts` passes. From here each subtask also runs `judge-audit.test.ts` locally.
    - Hook commands run by hand from the Kiro CLI: the PostTaskExec command after ticking this box.
  - [x] 18.5 Results order (R52, P21). Tests: `shell-cards.test.ts`, `skeleton/test/property/shell-section-order.property.test.ts`, the changed R24.1 and R24.2 tests, and `pages.spec.ts` (the Washington section first with card 1; at 1440 px `scrollY` stays 0 and focus is on the Summary_Line; at 390 px the Summary_Line is in view). Then the order, the card head and `revealSummary`.
    - Failing run: Dec 3, 2026, 5 Vitest files and the browser check run: 6 failing tests, 65 passing. `shell-cards.test.ts` 1 (R52.2: sections keep App_Config order), `shell-page.test.ts` 3 (the changed R24.1, R52.1 and R52.3), `shell-dom.test.ts` 1 (R52.4: no `revealSummary`), P21 1. `npx playwright test e2e/pages.spec.ts -g "R52"`: 3 of 3 failing (California first; at 1440 px the page scrolled to the Summary_Line). One run each.
    - Result: Dec 3, 2026, the touched files pass with every Shell property (50 files, 190 tests, then the 3 files changed after it), `judge-audit.test.ts` passes, `npm run typecheck` and `npm run build` pass, and `npx playwright test` passes 76 of 76. On the pay-range sample the Washington section comes first with the possible violation as card 1; at 1440 px the page stays at `scrollY` 0 after Check, with focus and the Summary_Line in view; at 390 px the Summary_Line is scrolled to the top.
    - Test changes, with no check weakened: P14, P16 and "R35.1: ..." find the Summary_Line container by its id, because the Results heading now comes first (R52.1); the principles table in `design.md` names the renamed "R24.1: ...".
    - Hook commands run by hand from the Kiro CLI: the PostTaskExec command after ticking this box.
  - [x] 18.6 App_Features (R49.3, R49.4). Tests: `shell-page.test.ts`, `shell-dom.test.ts` (print opens and restores `details`, with `window.print` stubbed) and `e2e/features.spec.ts`. Then the print button and styles, and the Lead.
    - Failing run: Dec 3, 2026, 2 Vitest files and the browser check run: 3 failing tests, 40 passing (`shell-page.test.ts` R49.3 and R49.4: no App_Feature; `shell-dom.test.ts` R49.3: no `onPrint`). `npx playwright test e2e/features.spec.ts`: 2 of 3 failing (no print button, no Lead); "R49.3 and R49.4: ..." passed, as it should, because neither page had either part yet. One run each.
    - Result: Dec 3, 2026, `skeleton/test/unit` (51 files with the 4 properties it touches, 843 tests) passes after one fix below, `judge-audit.test.ts` passes, `npm run typecheck` and `npm run build` pass, and `npx playwright test` passes 79 of 79. The funeral print button calls `window.print` once with every disclosure open; with print styles emulated, the toggle, the wordmark link, the Info_Buttons, the buttons, "Edit the text" and the footer links are hidden, every card shows, the page uses the light set even with Night reading on, and axe finds nothing. The pay-range Lead quotes exactly "$78,000 - $96,000 per year", and its link moves focus to the Highlight with no change to the address bar.
    - Found by this run: "R3.7: ..." in `shell-run.test.ts` read the section with the input error as the first one, which R52.2 (task 18.5) now puts last; it now finds each section by its pack and checks that the error section is last. That file was not in the 18.5 run, so the CI run of 18.5 is red on it.
    - Test changes, with no check weakened: P13 and "R23.1: ..." let the Lead quote the document under its own label (`.lead-label`), and still require the quote to be in the Pasted_Text; P18 counts the Lead's Info_Text as an App text, like the Info_Terms (D37).
    - Hook commands run by hand from the Kiro CLI: the PostTaskExec command after ticking this box.
  - [x] 18.7 Primary action (R53). Tests: `shell-page.test.ts`, `shell-css.test.ts`, the R43.5 check, and the browser sizes and status checks. Then the form styles and the quiet status.
    - Failing run: Dec 3, 2026, 3 Vitest files and the browser check run: 6 failing tests, 61 passing (`shell-css.test.ts` R53.1 to R53.4, `shell-page.test.ts` R53.3: 14 rows, `shell-dom.test.ts` R53.4: no quiet status). `npx playwright test e2e/help.spec.ts -g "R53"`: 2 of 2 failing (the Check_Button 42 px tall, the Sample_Button with a border). One run each.
    - Result: Dec 3, 2026, the 3 touched files and `judge-audit.test.ts` pass (69 tests), `npm run typecheck` and `npm run build` pass, and `npx playwright test` passes 81 of 81, with "R43.5: ..." still finding exactly one accent-filled control, the Check_Button, in the paste state. The Check_Button is 48 px tall at 1.125rem, weight 600; "Use the sample" is an underlined text button 44 px tall; the Paste_Box has 10 rows and `clamp(12rem, 40vh, 22rem)`. "Checking" and "Results are ready" are clipped to 1 px but stay in the live region; the empty-paste message and the load message are shown.
    - Test changes: "R31.6: ..." measured the Sample_Button as the same size as the Check_Button with a border (R27.2); it now checks the sizes of R53.1 and R53.2 and no border (the changed R27.2).
    - Hook commands run by hand from the Kiro CLI: the PostTaskExec command after ticking this box.
  - [x] 18.8 Root_Page and Skeleton_Plate (R54, R55). Tests: `site-build.test.ts`, `shell-info.test.ts` (the changed R41.8), `shell-css.test.ts` (no 1 px border outside the 2 places, the plate tokens) and `visual.spec.ts`; the opt-in live check names the new heading and buttons. Then `root-page.ts`, `build-site.mjs` and the styles.
    - Failing run: Dec 3, 2026, 3 Vitest files run: 13 failing tests, 31 passing. `site-build.test.ts` 8 (the changed R29.1 and R38.1, R54.1 to R54.5 and R38.5: the old heading, App cards and diagram, no generated block), `shell-info.test.ts` 3 (R41.2, R41.8 and R42.1: the Root_Page data has no Panel members), `shell-css.test.ts` 3 (R55.1: 1 px borders on the footer, `.doc-text` and `.part`; R55.2: boxed cards; R54.4: no plate tokens). One run.
    - Result: Dec 3, 2026, `skeleton/test/unit` with the touched repository files and P7 and P18 (54 files, 912 tests) pass, `npm run typecheck` and `npm run build` pass, and `npx playwright test` passes 82 of 82, with no sideways scroll at 320, 390, 768 and 1440 px and both Panel action links in the first screen at 1440 px.
    - Decision (Dec 3, 2026, R1.6): the approved lead sentence names "a funeral home's price list" and "a job posting", and R1.6 forbids those words in `skeleton/browser/`. So `ROOT_LEAD` holds "Paste <documents>. ..." and each App_Config's `rootPanel` gains `document` ("a funeral home's price list", "a job posting"); the Root_Page joins them with " or ". The page shows the approved sentence word for word, and `site-build.test.ts` checks it.
    - Decision (Dec 3, 2026, R46): with the Panels, the Skeleton_Plate and the surfaces, each `app.css` reached 14,880 bytes, over its 14,000 budget. As with the scripts in 18.2, the builds now write the shared styles through esbuild with `minifyWhitespace: true` (`shellCss()` in `scripts/build-app.mjs`); selectors, properties and values stay as written, and `skeleton/browser/shell.css` is unchanged on disk. Sizes after: `app.css` 10,755 (each App) and 10,892 (Root_Page, with the generated block). No budget was raised.
    - Copy changes beyond the approved table, each because the "Open" link is gone: `ROOT_GUIDE_STEPS` step 2 says "the button on one of the 2 apps below, then "Use the sample" and the check button", and the Info_Text of the action link says "... Then press "Use the sample" and the check button." The App footers also carry the Kiroween line (R54.5). The README now names the check buttons, the root heading and the 2 stored flags.
    - Test changes, with no check weakened: "R29.1: ...", "R38.1: ..." and "R41.8: ..." read Panels and action links in place of App cards and "Open" links; "R29.3: ..." allows one address to another site, the Fact's source link with `rel="noreferrer"`; "R38.5: ..." compares the built styles with `shellCss()`; "R34.1: ..." looks for the 2 check button names in the README.
    - Hook commands run by hand from the Kiro CLI: the PostTaskExec command after ticking this box.
  - [x] 18.9 Motion (R56, the changed R2.10). Tests: `shell-css.test.ts`, `shell-dom.test.ts` (`data-landed`), and `pages.spec.ts` with reduced motion. Then the motion styles, `data-instant` and `data-landed`.
    - Failing run: Dec 3, 2026, 2 Vitest files run: 8 failing tests, 34 passing (`shell-css.test.ts` the changed R2.10 and R56.2 to R56.6: no motion rules and no hover query; `shell-dom.test.ts` R56.3 and R56.5: no `instantOpen`, no `markLanded`). One run.
    - Result: Dec 3, 2026, `shell-css.test.ts`, `shell-dom.test.ts`, P19, `shell-info.test.ts`, `byte-budget.test.ts`, `judge-audit.test.ts`, `site-build.test.ts` and `app-build.test.ts` pass, `npm run typecheck` and `npm run build` pass, and `npx playwright test` passes 82 of 82, with "R31.4: ..." finding no running animation and no transition under reduced motion. Every `transition` and `animation` sits in `@media (prefers-reduced-motion: no-preference)` and moves only `transform` and `opacity`: the 120ms press, the 125ms Info_Tip growth (none when it opens within 300ms of a close), the 200ms entry of the Summary_Line and the Pack_Sections (delays 60, 120 and 180ms, with `backwards` fill so nothing stays hidden), and the 900ms landing fade. Hover styles sit in `@media (hover: hover) and (pointer: fine)`.
    - Found by the first browser run: axe "color-contrast (serious)" on every element of the results in "R31.3: ...", because axe read the colours while the 200ms entry was still running at partial opacity. The page is right once the entry ends, and the entry never blocks focus or reading. The axe, position and screenshot checks after a Check_Run (`pages.spec.ts` R31.3, `help.spec.ts`, `features.spec.ts`, `visual.spec.ts`) now wait until `document.getAnimations()` are all finished before they measure.
    - Test changes: the CSS parser of `shell-css.test.ts` reads `@keyframes` blocks as it reads `@media` blocks; "R2.10: ..." now checks the rules of R56.1 instead of "no motion at all" (the changed R2.10), and the principles table is unchanged because it does not name R2.10.
    - Hook commands run by hand from the Kiro CLI: the PostTaskExec command after ticking this box.
  - [x] 18.10 Look, measure, record. Rebuild, save screenshots of the Root_Page and both Apps at 320, 390, 768 and 1440 px, light and night, before and after checking the sample, under `test-results/`, and look at every one. Run axe as the conditions say. Fix what is found, record the sizes in "Build record", and record the CI_Workflow and Pages runs.
    - Screenshots: Dec 3, 2026, `npx playwright test e2e/visual.spec.ts` saved 40 full-page screenshots under `test-results/` (the Root_Page and both Apps at 320, 390, 768 and 1440 px, light and night, before and, for the Apps, after "Use the sample" and the check button); the CI_Workflow keeps them as an artifact. Looked at by eye, among them the funeral App before checking at 1440 px light, the pay-range App after checking at 1440 px light, the funeral App after checking at 390 px night and the Root_Page at 1440 px light. Each first screen names the page and shows the person's moment in the band; the funeral band is in the serif with the FTC figure and its source, the pay-range band in the sans with its clauses in a second column, so the 2 Apps read as 2 products; before Check the right column holds the Checklist, so there is no empty half screen at 1440 px; nothing overlaps; the night set is in place on every page at `DOMContentLoaded` ("R47.3: ..."), so there is no light flash between pages.
    - Fixed in this round, found by looking: the Root_Page Panel action links sat below the first screen at 1440 by 900 px (bottom at 1,013 px). The band's padding and heading margin are smaller, and a `ui` band uses 2 columns only when it holds clauses, so the Root_Page heading fits on one line; the links now end inside the first screen ("R54: ...", task 18.8).
    - axe: no violation of any impact on every page before and after checking the sample, in both colour sets ("R31.3: ..."), with an Info_Tip open ("R44.4: ..."), with the Guide closed ("R44.3: ...") and with the print styles emulated ("R49.3: ..."), in the run of 18.9.
    - Sizes: recorded under "Build record", revision 5. Every R46 budget holds; `dist/` is 235,213 bytes.
    - Copy scan: no U+2013, U+2014 or U+2212 in the 59 files added or changed since the revision 5 spec commit (228769a), without the evidence log.
    - Hook commands run by hand from the Kiro CLI: the PostTaskExec command after ticking this box. A first `node scripts/evidence.mjs note --via manual` was run without `--text` and logged an empty note; the next note says so.
  - Done when every subtask above is ticked and a CI_Workflow run and a Pages run on the last commit are green; their addresses go here, then the opt-in live check is run against https://usv240.github.io/shall/ and recorded.
  - Result: Dec 3, 2026, CI_Workflow run https://github.com/usv240/shall/actions/runs/47067270301 on 5b66595 (task 18.9, the last code commit) is green: `npm run typecheck`, `npx vitest --run`, `npm run test:browser` and `npm run build`. Pages run https://github.com/usv240/shall/actions/runs/47067270461 on the same commit passed, so the live site runs revision 5. The CI and Pages runs of 18.1, 18.4 (fix), 18.6, 18.7 and 18.8 were green. Red runs, each fixed in a later subtask: 18.2 (https://github.com/usv240/shall/actions/runs/47061652190) and 18.3 (https://github.com/usv240/shall/actions/runs/47062688838) on the principles table title, fixed in 70c674c; 18.5 (https://github.com/usv240/shall/actions/runs/47063897364) on "R3.7: ..." in `shell-run.test.ts`, fixed in 18.6. Their Pages runs stopped at the same tests, so the live site never served a red build.
  - Live check (Dec 3, 2026, `npm run test:live`, opt-in) against https://usv240.github.io/shall/ at 5b66595: 3 of 3 pass. The Root_Page has the heading "Hold a document up to the law" and both Panel action links; the funeral App checks the sample and shows "1 possible violation" over "3 pass"; the pay-range App shows "1 possible violation" over "1 pass, 1 not applicable"; no console error, and every request went to https://usv240.github.io. Logged with `node scripts/evidence.mjs note --via manual`. Ticked by hand from the Kiro CLI; the PostTaskExec hook command was run by hand after ticking.
  - _Requirements: R1.1, R1.4, R2.1, R2.10, R8.4, R24.1, R24.2, R27.1, R27.2, R28.1, R29.1, R29.3, R29.4, R31.5, R36.6, R38.1, R38.3, R39.1, R41.8, R42.1, R42.5, R46.1, R47.1 to R56.6. Properties: P20, P21, P22._
## Build record

Dec 2, 2026, esbuild 0.28.2, `npm run build:funeral` and `npm run build:pay-range`. Sizes in bytes:

| App | index.html | app.js | app.css | Total |
|---|---|---|---|---|
| funeral | 678 | 75,569 | 2,265 | 78,512 |
| pay-range | 684 | 75,707 | 2,265 | 78,656 |

Revision 3, Dec 2, 2026, esbuild 0.28.2, `npm run build:site`. Sizes in bytes of `dist/`, before task 15 (at 9c1de46) and after task 16 (at c0b4fbf):

| File | Before | After |
|---|---|---|
| `index.html` (Root_Page) | 1,472 | 5,482 |
| `app.css` (each of 3 copies) | 3,606 | 7,356 |
| `funeral/index.html` | 678 | 678 |
| `funeral/app.js` | 78,076 | 84,544 |
| `pay-range/index.html` | 684 | 684 |
| `pay-range/app.js` | 78,206 | 84,709 |
| Total of `dist/` | 169,934 | 198,165 |

No font, image or other new file type was added.
Revision 4, Dec 3, 2026, esbuild 0.28.2, `npm run build`. Sizes in bytes of `dist/` at 12fcdf8, against the budgets of R46:

| File | Before task 17 | After task 17 | Budget |
|---|---|---|---|
| `index.html` (Root_Page) | 5,482 | about 17,200 | 20,000 |
| `help.js` (Help_Script) | none | about 4,800 | 8,000 |
| `app.css` (each of 3 copies) | 7,356 | about 9,200 | 14,000 |
| `funeral/app.js` | 84,544 | about 97,300 | 100,000 |
| `pay-range/app.js` | 84,709 | about 97,400 | 100,000 |
| each App `index.html` | 678 and 684 | 678 and 684 | 1,000 |

`byte-budget.test.ts` measures the exact sizes on every run. No font, image or icon file was added.

Revision 5, Dec 3, 2026, esbuild 0.28.2, `npm run build`, after task 18.9. Sizes in bytes of `dist/`, against the budgets of R46. The scripts and the styles are written with `minifyWhitespace` from task 18.2 (scripts) and 18.8 (styles), as recorded there; no budget was raised.

| File | After task 17 | After task 18 | Budget |
|---|---|---|---|
| `index.html` (Root_Page) | about 17,200 | 18,057 | 20,000 |
| `help.js` (Help_Script) | about 4,800 | 4,795 | 8,000 |
| `theme.js` (each of 3) | none | 234 | 1,000 |
| `app.css` (Root_Page, with the generated Panel block) | about 9,200 | 12,034 | 14,000 |
| `app.css` (each App) | about 9,200 | 11,897 | 14,000 |
| `funeral/app.js` | about 97,300 | 87,662 | 100,000 |
| `pay-range/app.js` | about 97,400 | 86,741 | 100,000 |
| `funeral/index.html`, `pay-range/index.html` | 678 and 684 | 711 and 717 | 1,000 |
| Total of `dist/` | | 235,213 | 260,000 |
### Traceability, revision 4

| Criterion or property | Test file | Test title |
|---|---|---|
| R2.1 (changed) | `skeleton/test/unit/shell-page.test.ts` | R2.1: the page shows its parts in order |
| R2.6 (changed) | `skeleton/test/unit/shell-page.test.ts` | R2.6: buttons, label, headings in order, block quotes and lists |
| R8.4 (changed) | `skeleton/test/unit/shell-source-words.test.ts` | R8.4: no Shell or App source touches storage, cookies, location or history |
| R29.3 (changed) | `skeleton/test/repo/site-build.test.ts` | R29.3: the root page carries the CSP, loads only the Help_Script and loads only files in dist |
| R31.5 (changed) | `e2e/pages.spec.ts` | R31.5: ${path} requests only its own files |
| R39.3 (changed) | `e2e/visual.spec.ts` | R39.1 and R39.3: ${path} in the ${scheme} theme at 320, 390, 768 and 1440 px, before and after checking the sample |
| R41.1 | `skeleton/test/unit/shell-info.test.ts` | R41.1: every Info_Button comes from info() in skeleton/browser/info.ts |
| R41.2 | `skeleton/test/unit/shell-info.test.ts`, `skeleton/test/unit/shell-css.test.ts` | R41.2: an Info_Button is a button with an About name, its text in data-info, no text and no title, followed by an empty status tip; R41.2: the Info_Button is at least 24 by 24 px, draws its i with CSS, and its tip is hidden until open, below the button |
| R41.3, R41.4 | `skeleton/test/property/toggletip.property.test.ts`, `e2e/help.spec.ts` | P19: the toggletip follows its rules; R44.1: ${path} opens an Info_Tip on hover, focus, Enter and tap, and closes it on Escape, a tap outside and blur |
| R41.5 | `e2e/help.spec.ts` | R44.2: ${path} at ${width} px: every Info_Tip starts below its button and stays in the viewport |
| R41.6 | `skeleton/test/unit/shell-info.test.ts` | R41.6: every Info_Text is 1 or 2 sentences of fewer than 30 words and passes the copy checks |
| R41.7 | `skeleton/test/unit/shell-info.test.ts` | R41.7: every place on the App page and the results holds an Info_Button |
| R41.8 | `skeleton/test/unit/shell-info.test.ts` | R41.8: every place on the Root_Page holds an Info_Button |
| R41.9 | `skeleton/test/unit/shell-info.test.ts` | R41.9: checkAppConfig reports a blank Info_Term, one not in the sentence, and a bad Info_Text |
| R42.1 | `skeleton/test/unit/shell-info.test.ts` | R42.1: the Guide sits above the main action, with a heading, 3 steps and a close button |
| R42.2, R42.3 | `e2e/help.spec.ts` | R44.3: ${path} closes the Guide with no box left, and keeps it closed in the tab; R42.2: ${path} at ${width} px: closing the Guide leaves no box, moves nothing else and shifts nothing |
| R42.4, R42.5 | `skeleton/test/unit/shell-source-words.test.ts` | R42.5: only help-dom.ts names browser storage, and only to read and write the Guide flag |
| R43.1 | `skeleton/test/repo/judge-audit.test.ts` | R43.1: every test the principles table names exists |
| R43.2 | `e2e/help.spec.ts` | R43.2: ${path} has targets of at least 24 by 24 px |
| R43.3 | `e2e/help.spec.ts` | R43.3: ${path} keeps every focused element in view and uncovered |
| R43.4 | `e2e/help.spec.ts` | R43.4: ${path} does not scroll sideways at 320 px, also with an Info_Tip open |
| R43.5 | `e2e/help.spec.ts` | R43.5: ${path} shows at most one primary action |
| R44.1 to R44.3 | `e2e/help.spec.ts` | the R44.1, R44.2 and R44.3 checks above |
| R44.4 | `e2e/help.spec.ts` | R44.4: ${path} has no axe finding with an Info_Tip open in the ${scheme} theme (and the axe run inside R44.3, with the Guide closed) |
| R45.1 to R45.3 | `skeleton/test/repo/judge-audit.test.ts` | R45.3: the judge audit scores all 5 criteria and the clause audit of Dec 3 is saved |
| R46.1, R46.2 | `skeleton/test/repo/byte-budget.test.ts` | R46.1: the built site keeps every byte budget |
| P18 | `skeleton/test/property/shell-info.property.test.ts` | P18: info buttons add help and no words |
| P19 | `skeleton/test/property/toggletip.property.test.ts` | P19: the toggletip follows its rules |
### Traceability, revision 5

Each criterion of Requirements 47 to 56, each changed criterion of revision 5 and properties P20 to P22 map to the test files and titles in the table "Tests (revision 5)" at the end of `design.md`; every title there was checked against the test files on Dec 3, 2026. The properties:

| Property | Test file | Test title |
|---|---|---|
| P20 | `skeleton/test/property/shell-next-step.property.test.ts` | P20: next steps quote the law |
| P21 | `skeleton/test/property/shell-section-order.property.test.ts` | P21: most serious first |
| P22 | `skeleton/test/property/shell-checklist.property.test.ts` | P22: the checklist becomes the results |
## Final checks

Dec 2, 2026. `npx vitest --run --maxWorkers=1`: 98 files, 1158 tests, all passing. This run also covers tasks 11 and 12. `npm run typecheck` passes (both configurations). `npm run check:repo` passes (3 tests). `node scripts/evidence.mjs verify`: ""evidence log ok: 154 entries"".

Character scan, Dec 2, 2026, over the 100 files added or changed since the spec 03 documents were first committed (`git diff --name-only 9270127~1 HEAD`, without `package-lock.json` and the evidence log): this file, `requirements.md`, `design.md`, the 3 Pack_Spec `requirements.md` files, `README.md`, the 2 app READMEs, `.kiro/steering/product.md`, `.kiro/steering/design-system.md`, `.kiro/hooks/pack-spec-check-on-save.json`, and every new or changed source and test file. No literal U+2013, U+2014 or U+2212 was found. In the 11 Markdown files, 3 exclamation marks were found, all in code in `design.md`: 2 regex lookaheads `(?!` at lines 223 and 230, and `<!doctype html>` at line 726. None is in prose. The hook description holds none.

## Traceability

Every criterion R1.1 to R22.4 (139) and every property P1 to P12 maps to at least one passing test of the final run. Where a criterion has several tests, the table names the first; the coverage plan above lists the tasks. R7.1, R8.1, R9.3, R13.3 and R18.2 are covered by the properties named in their rows.

| Criterion | Test file | Test title |
|---|---|---|
| R1.1 | `skeleton/test/unit/shell-config.test.ts` | R1.1: an App_Config has packs, title, sentence, accent, sample and Not_Checked_Lines |
| R1.2 | `skeleton/test/unit/shell-config.test.ts` | R1.2: a blank title, sentence, sample or Not_Checked_Line is refused |
| R1.3 | `skeleton/test/unit/shell-config.test.ts` | R1.3: a malformed accent or one below 4.5 to 1 with white is refused |
| R1.4 | `skeleton/test/unit/shell-page.test.ts` | R1.4: the accent is used only by the title bar and the Check_Button |
| R1.5 | `skeleton/test/unit/shell-config.test.ts` | R1.5: the funeral App lists exactly the funeral pack |
| R1.6 | `skeleton/test/unit/shell-source-words.test.ts` | R1.6: no file under skeleton/browser holds an app word |
| R2.1 | `skeleton/test/unit/shell-page.test.ts` | R2.1: the page shows its parts in order |
| R2.2 | `skeleton/test/unit/shell-dom.test.ts` | R2.2: the sample button fills the box and moves focus to Check |
| R2.3 | `skeleton/test/unit/shell-dom.test.ts` | R2.3: editing the box after a run clears the results |
| R2.4 | `skeleton/test/unit/shell-page.test.ts` | R2.4: the scope section lists packs, citations, Not_Checked_Lines and the 3 sentences |
| R2.5 | `skeleton/test/unit/shell-page.test.ts` | R2.5: buttons and collapsed cards are native keyboard controls with a focus style |
| R2.6 | `skeleton/test/unit/shell-dom.test.ts` | R2.6: toDom builds elements and text nodes, never HTML |
| R2.7 | `skeleton/test/unit/shell-css.test.ts` | R2.7: body text is 16px or more with line height 1.5 or more |
| R2.8 | `skeleton/test/unit/shell-dom.test.ts` | R2.8: the live region says Checking, then Results are ready |
| R2.9 | `skeleton/test/unit/shell-css.test.ts` | R2.9: every text colour meets 4.5 to 1 and every border colour 3 to 1 |
| R2.10 | `skeleton/test/unit/shell-css.test.ts` | R2.10: the styles hold no animation or transition |
| R3.1 | `skeleton/test/unit/shell-run.test.ts` | R3.1: packs are validated with the local calendar date |
| R3.2 | `skeleton/test/unit/shell-page.test.ts` | R3.2: on load_failed the Check_Button is disabled and the status line holds the load message |
| R3.3 | `skeleton/test/unit/shell-run.test.ts` | R3.3: the Text_Document is the paste unchanged, with CRLF, NBSP and BOM kept |
| R3.4 | `skeleton/test/unit/shell-run.test.ts` | R3.4: a paste of only whitespace shows the empty message and runs no Check |
| R3.5 | `skeleton/test/unit/shell-run.test.ts` | R3.5: a paste over the limit shows the document_too_long message |
| R3.6 | `skeleton/test/unit/shell-run.test.ts` | R3.6: each pack runs once in person mode with no answers |
| R3.7 | `skeleton/test/unit/shell-run.test.ts` | R3.7: a pack with input errors shows the pack message and no cards |
| R3.8 | `skeleton/test/unit/shell-run.test.ts` | R3.8: the same paste gives the same screen |
| R4.1 | `skeleton/test/unit/shell-cards.test.ts` | R4.1: one card per Check result, ordered by D5 |
| R4.2 | `skeleton/test/unit/shell-cards.test.ts` | R4.2: a card shows its parts in order |
| R4.3 | `skeleton/test/unit/shell-cards.test.ts` | R4.3: each law clause shows text, citation, retrieval date and source file |
| R4.4 | `skeleton/test/unit/shell-cards.test.ts` | R4.4: a passage shows the paste between its offsets |
| R4.5 | `skeleton/test/unit/shell-cards.test.ts` | R4.5: an absence shows Not found in the document and the Field description |
| R4.6 | `skeleton/test/unit/shell-cards.test.ts` | R4.6: a review card shows one reason line per reason |
| R4.7 | `skeleton/test/unit/shell-cards.test.ts` | R4.7: guidance is labelled Agency guidance, not law |
| R4.8 | `skeleton/test/unit/shell-cards.test.ts` | R4.8: a Not applicable card is collapsed and shows its reading and label |
| R4.9 | `skeleton/test/unit/shell-cards.test.ts` | R4.9: the Verdict_Label is the verdictLine |
| R5.1 | `skeleton/test/unit/shell-cards.test.ts` | R5.1: Found |
| R5.2 | `skeleton/test/unit/shell-cards.test.ts` | R5.2: Missing |
| R5.3 | `skeleton/test/unit/shell-cards.test.ts` | R5.3: Cannot tell |
| R5.4 | `skeleton/test/unit/shell-cards.test.ts` | R5.4: Does not apply |
| R5.5 | `skeleton/test/unit/shell-cards.test.ts` | R5.5: See the clause |
| R5.6 | `skeleton/test/unit/shell-cards.test.ts` | R5.6: violation appears only after possible |
| R5.7 | `skeleton/test/unit/shell-cards.test.ts` | R5.7: no Forbidden_Word outside quotes |
| R6.1 | `skeleton/test/unit/shell-reasons.test.ts` | R6.1: each review code has its Reason_Line, compared with the table in requirements.md |
| R6.2 | `skeleton/test/unit/shell-reasons.test.ts` | R6.2: a reason with no Field ends at the colon with a full stop |
| R6.3 | `skeleton/test/unit/shell-reasons.test.ts` | R6.3: the check_error line equals CHECK_ERROR_TEXT |
| R7.1 | `skeleton/test/property/shell-disclaimer.property.test.ts` | P11: the results screen holds the disclaimer once, before the first pack |
| R7.2 | `skeleton/test/unit/shell-cards.test.ts` | R7.2: one section per pack, in order, headed by name and jurisdiction |
| R7.3 | `skeleton/test/unit/shell-cards.test.ts` | R7.3: no Shell text speaks of what a court or agency may decide |
| R8.1 | `skeleton/test/property/shell-no-network.property.test.ts` | P1: a Check_Run makes no network or storage call |
| R8.2 | `skeleton/test/repo/app-build.test.ts` | R8.2: index.html carries the CSP |
| R8.3 | `skeleton/test/repo/app-build.test.ts` | R8.3: the built files load nothing from outside dist |
| R8.4 | `skeleton/test/unit/shell-source-words.test.ts` | R8.4: no Shell or App source touches storage, cookies, location or history |
| R8.5 | `skeleton/test/unit/shell-source-words.test.ts` | R8.5: no Shell or App source calls console |
| R9.1 | `skeleton/test/unit/extract-rules.test.ts` | R9.1: one status per declared Field and no other key |
| R9.2 | `skeleton/test/unit/extract-plan.test.ts` | R9.2: a plan missing a rule, with an extra rule or with an unsupported type is refused |
| R9.3 | `skeleton/test/property/shell-offsets.property.test.ts` | P4 (Field part): every found Field's passage text equals the text sliced at its offsets |
| R9.4 | `skeleton/test/unit/extract-rules.test.ts` | R9.4: a value that does not fit its shape is unsure |
| R9.5 | `skeleton/test/unit/extract-rules.test.ts` | R9.5: a number not in the passage is unsure |
| R9.6 | `skeleton/test/unit/absence-folded.test.ts` | R9.6: absenceSearchFindsIn on the folded text gives the same answer as absenceSearchFinds |
| R9.7 | `skeleton/test/unit/extract-rules.test.ts` | R9.7: two labelled lines, two ranges or a qualified count are unsure |
| R9.8 | `skeleton/test/unit/extract-rules.test.ts` | R9.8: the extractor runs with every network and storage global replaced by a throwing stub |
| R9.9 | `skeleton/test/unit/text-index.test.ts` | R9.9: indexText gives deeply equal indexes for equal texts |
| R9.10 | `skeleton/test/repo/extract-budget.test.ts` | R9.10: extraction takes under 500 ms for every Shipped_Pack on a 200,000 character text |
| R10.1 | `skeleton/test/unit/extract-plan.test.ts` | R10.1: a statement rule applies only to text and needs a Quote_Form |
| R10.2 | `skeleton/test/unit/extract-rules.test.ts` | R10.2: statements are found with findQuotePlaces |
| R10.3 | `skeleton/test/unit/extract-rules.test.ts` | R10.3: the first place wins, and the first form on a tie |
| R10.4 | `skeleton/test/unit/extract-rules.test.ts` | R10.4: a split expansion is unsure |
| R10.5 | `skeleton/test/unit/extract-plan.test.ts` | R10.5: every Quote_Form has a searched run of 3 words |
| R11.1 | `skeleton/test/unit/extract-plan.test.ts` | R11.1: a label rule applies to text, number and location only |
| R11.2 | `skeleton/test/unit/extract-rules.test.ts` | R11.2: a label matches at line start after White_Space, not before a letter, with an amount when asked |
| R11.3 | `skeleton/test/unit/extract-rules.test.ts` | R11.3: text, number and location values |
| R11.4 | `skeleton/test/unit/extract-rules.test.ts` | R11.4: two matching lines or not one number is unsure |
| R11.5 | `skeleton/test/unit/states.test.ts` | R11.5: a full state name sets the state in any case |
| R12.1 | `skeleton/test/unit/extract-plan.test.ts` | R12.1: a pay range rule applies to money_range only |
| R12.2 | `skeleton/test/unit/extract-rules.test.ts` | R12.2: each joiner, optional second $, optional period |
| R12.3 | `skeleton/test/unit/extract-rules.test.ts` | R12.3: $85k-$120k is unsure |
| R12.4 | `skeleton/test/unit/extract-rules.test.ts` | R12.4: one range gives min, max, USD and period |
| R12.5 | `skeleton/test/unit/extract-rules.test.ts` | R12.5: two different ranges are unsure |
| R12.6 | `skeleton/test/unit/extract-rules.test.ts` | R12.6: $25 per hour alone is unsure |
| R13.1 | `skeleton/test/unit/extract-plan.test.ts` | R13.1: a search only rule applies to any type |
| R13.2 | `skeleton/test/unit/extract-rules.test.ts` | R13.2: search only gives absent or unsure |
| R13.3 | `skeleton/test/property/extract-proves.property.test.ts` | P8: the extractor fills only what the text proves |
| R14.1 | `skeleton/test/repo/workspace.test.ts` | R14.1: skeleton/src imports no package, Node builtins included |
| R14.2 | `apps/funeral/test/ftc-funeral-rule.test.ts` | R14.2: 4 law clauses with citations and source text |
| R14.3 | `apps/funeral/test/ftc-funeral-rule.test.ts` | R14.3: one Check per clause, Checks 2 to 4 scoped on the caption |
| R14.4 | `apps/funeral/test/ftc-funeral-rule.test.ts` | R14.4: caption found gives Pass, absent gives Needs human review |
| R14.5 | `apps/funeral/test/ftc-funeral-rule.test.ts` | R14.5: choose-only statement Pass and Possible violation |
| R14.6 | `apps/funeral/test/ftc-funeral-rule.test.ts` | R14.6: embalming Pass, Possible violation with the price line, and Needs human review with no price |
| R14.7 | `apps/funeral/test/ftc-funeral-rule.test.ts` | R14.7: alternative container Pass, Possible violation with the price line, and Needs human review with no price |
| R14.8 | `apps/funeral/test/ftc-funeral-rule.test.ts` | R14.8: the plan uses statement and label rules |
| R14.9 | `apps/funeral/test/ftc-funeral-rule.test.ts` | R14.9: Quote_Forms are the quoted statements and their allowed variants |
| R14.10 | `apps/funeral/test/ftc-funeral-rule.test.ts` | R14.10: a remedy relies only on law clauses |
| R15.1 | `apps/pay-range/test/ca-lab-432-3.test.ts` | R15.1: the pack, plan and spec are where D13 says |
| R15.2 | `apps/pay-range/test/ca-lab-432-3.test.ts` | R15.2: 2 law and 2 guidance clauses, equal to the test pack's and quoted from the sources |
| R15.3 | `apps/pay-range/test/ca-lab-432-3.test.ts` | R15.3: one Check on both law clauses, scoped on size and location, with no scope question |
| R15.4 | `apps/pay-range/test/ca-lab-432-3.test.ts` | R15.4: fewer than 15 employees gives Not applicable with the size line |
| R15.5 | `apps/pay-range/test/ca-lab-432-3.test.ts` | R15.5: a state other than California gives Not applicable with the location line |
| R15.6 | `apps/pay-range/test/ca-lab-432-3.test.ts` | R15.6: a remote job with no state gives Needs human review and quotes the FAQ as guidance |
| R15.7 | `apps/pay-range/test/ca-lab-432-3.test.ts` | R15.7: a location with no state and no remote gives Needs human review |
| R15.8 | `apps/pay-range/test/ca-lab-432-3.test.ts` | R15.8: a stated pay scale in California gives Pass with the range |
| R15.9 | `apps/pay-range/test/ca-lab-432-3.test.ts` | R15.9: no pay scale in California gives Possible violation with an absence |
| R15.10 | `apps/pay-range/test/ca-lab-432-3.test.ts` | R15.10: a pay that cannot be read as one range gives Needs human review with both FAQ clauses |
| R15.11 | `apps/pay-range/test/ca-lab-432-3.test.ts` | R15.11: the plan uses the pay range rule and label rules |
| R15.12 | `skeleton/test/repo/apps-packs.test.ts` | R15.12: the test pack is unchanged and no App imports it |
| R16.1 | `apps/pay-range/test/wa-rcw-49-58-110.test.ts` | R16.1: the pack, plan and spec are where D13 says |
| R16.2 | `apps/pay-range/test/wa-rcw-49-58-110.test.ts` | R16.2: 3 law clauses quoted from the source and no guidance |
| R16.3 | `apps/pay-range/test/wa-rcw-49-58-110.test.ts` | R16.3: a pay Check and a benefits Check, each scoped on size and location |
| R16.4 | `apps/pay-range/test/wa-rcw-49-58-110.test.ts` | R16.4: fewer than 15 employees, or another state, gives Not applicable with that line |
| R16.5 | `apps/pay-range/test/wa-rcw-49-58-110.test.ts` | R16.5: a location with no state gives Needs human review |
| R16.6 | `apps/pay-range/test/wa-rcw-49-58-110.test.ts` | R16.6: a stated range gives Pass, and no pay gives Possible violation |
| R16.7 | `apps/pay-range/test/wa-rcw-49-58-110.test.ts` | R16.7: a single, shorthand or second amount gives Needs human review |
| R16.8 | `apps/pay-range/test/wa-rcw-49-58-110.test.ts` | R16.8: no benefit words gives Possible violation, and any benefit word gives Needs human review |
| R16.9 | `apps/pay-range/test/wa-rcw-49-58-110.test.ts` | R16.9: the plan uses the pay range, search only and label rules |
| R17.1 | `skeleton/test/repo/apps-packs.test.ts` | R17.1: each Pack_Spec has one requirement per law clause with cited criteria |
| R17.2 | `skeleton/test/repo/apps-packs.test.ts` | R17.2: each Quoted_Text appears Verbatim in its Pack_Spec |
| R17.3 | `skeleton/test/repo/apps-packs.test.ts` | R17.3: each Pack_Spec starts with the approval line |
| R17.4 | `skeleton/test/repo/apps-packs.test.ts` | R17.4: every Shipped_Pack passes validatePack and the Repository_Check |
| R17.5 | `skeleton/test/repo/apps-packs.test.ts` | R17.5: each App registers its packs in packs/index.ts |
| R17.6 | `skeleton/test/repo/apps-packs.test.ts` | R17.6: pack text shown on cards follows Requirement 18 |
| R18.1 | `skeleton/test/repo/sample-documents.test.ts` | R18.1: samples, App_Configs, reason lines, check reasons and Field descriptions hold no emoji, dash or exclamation mark |
| R18.2 | `skeleton/test/property/shell-copy.property.test.ts` | P7: no accusing word, dash, emoji or exclamation mark in Shell copy |
| R18.3 | `skeleton/test/unit/shell-cards.test.ts` | R18.3: verdicts are named only by their 4 names and the 5 readings |
| R19.1 | `skeleton/test/repo/sample-documents.test.ts` | R19.1: each sample starts with the Sample_Label |
| R19.2 | `skeleton/test/repo/sample-documents.test.ts` | R19.2: each sample gives a Found and a Missing card |
| R19.3 | `skeleton/test/repo/sample-documents.test.ts` | R19.3: samples use placeholders for names, addresses and contacts |
| R19.4 | `skeleton/test/repo/sample-documents.test.ts` | R19.4: no 7-digit run, @, http or www in a sample |
| R20.1 | `skeleton/test/repo/app-build.test.ts` | R20.1: esbuild is the only new dev dependency, pinned exactly |
| R20.2 | `skeleton/test/repo/app-build.test.ts` | R20.2: build:funeral, build:pay-range and build exist |
| R20.3 | `skeleton/test/repo/app-build.test.ts` | R20.3: a build writes index.html, app.js and app.css |
| R20.4 | `skeleton/test/repo/app-build.test.ts` | R20.4: the bundle reads only skeleton/src, skeleton/browser and its App |
| R20.5 | `skeleton/test/repo/app-build.test.ts` | R20.5: no UI framework, runtime dependency or server |
| R20.6 | `skeleton/test/repo/app-build.test.ts` | R20.6: index.html loads a classic same-folder script |
| R20.7 | `skeleton/test/repo/app-build.test.ts` | R20.7: apps/*/dist is ignored by Git |
| R21.1 | `skeleton/test/repo/readme.test.ts` | R21.1: the README names Shall, the skeleton, both Apps, their packs and citations |
| R21.2 | `skeleton/test/repo/readme.test.ts` | R21.2: the README gives install, test, build and open commands |
| R21.3 | `skeleton/test/repo/readme.test.ts` | R21.3: the README lists every deferred item |
| R21.4 | `skeleton/test/repo/readme.test.ts` | R21.4: the README holds the disclaimer and follows the copy rules |
| R22.1 | `skeleton/test/repo/steering-hooks.test.ts` | R22.1: design-system.md matches every Shell and App source file |
| R22.2 | `skeleton/test/repo/steering-hooks.test.ts` | R22.2: the pack-spec hook matches every pack, plan, registry and spec file |
| R22.3 | `skeleton/test/repo/steering-hooks.test.ts` | R22.3: the hook matcher accepts / and \\ for every registered pack |
| R22.4 | `skeleton/test/repo/steering-hooks.test.ts` | R22.4: product.md starts with the Shipped for Dec 4 block |

| Property | Test |
|---|---|
| P1 | `skeleton/test/property/shell-no-network.property.test.ts`: P1: a Check_Run makes no network or storage call |
| P2 | `skeleton/test/property/shell-clause-text.property.test.ts`: P2: every quoted clause on a card equals the pack text and its saved source<br>`skeleton/test/property/shell-clause-text.property.test.ts`: P2: kept counterexample (seed -1611653928), two guidance clauses with one Citation each show their own text |
| P3 | `skeleton/test/property/shell-unrelated-text.property.test.ts`: P3: unrelated text around the paste changes no verdict or reading<br>`skeleton/test/property/shell-unrelated-text.property.test.ts`: P3: no Quote_Form, Label, Period_Phrase or Absence_Search_Term holds an unrelated character |
| P4 | `skeleton/test/property/shell-offsets.property.test.ts`: P4 (Field part): every found Field's passage text equals the text sliced at its offsets<br>`skeleton/test/property/shell-offsets.property.test.ts`: P4 (card part): every passage on a card equals the paste sliced at its offsets |
| P5 | `skeleton/test/repo/apps-packs.test.ts`: P5: every Shipped_Pack passes validatePack and the Repository_Check<br>`skeleton/test/property/confirmation.property.test.ts`: P5 (confirmation part): with Answers, every Not_Applicable on generated packs carries an accepted passage or a no for a Confirmable_Scope_Field of its Check<br>`skeleton/test/property/confirmation.property.test.ts`: P5 (confirmation part): the same holds for the real Checks of every registered pack, with Answers |
| P6 | `skeleton/test/property/shell-card-wording.property.test.ts`: P6: every Card_Reading and Verdict_Label follows D2 |
| P7 | `skeleton/test/property/shell-copy.property.test.ts`: P7: no accusing word, dash, emoji or exclamation mark in Shell copy |
| P8 | `skeleton/test/property/extract-proves.property.test.ts`: P8: the extractor fills only what the text proves |
| P9 | `skeleton/test/property/extract-statement.property.test.ts`: P9: a Quote_Form makes its statement found, and its absence makes it absent |
| P10 | `skeleton/test/property/shell-unsure.property.test.ts`: P10: an unsure Field gives Cannot tell with its reason line |
| P11 | `skeleton/test/property/shell-disclaimer.property.test.ts`: P11: the results screen holds the disclaimer once, before the first pack |
| P12 | `skeleton/test/property/shell-deterministic.property.test.ts`: P12 (extractor part): two calls of extractFields give deeply equal Extraction_Results<br>`skeleton/test/property/shell-deterministic.property.test.ts`: P12 (screen part): two Check_Runs give deeply equal outcomes and equal toHtml output |
### Traceability, revision 2

| Criterion | Test file | Test title |
|---|---|---|
| R2.1 (changed) | `skeleton/test/unit/shell-page.test.ts` | R2.1: the page shows its parts in order |
| R4.2 (changed) | `skeleton/test/unit/shell-cards.test.ts` | R4.2: a card shows its parts in order |
| R20.6 (changed) | `e2e/pages.spec.ts` | R31.6 and R31.2 tests, served by `scripts/serve.mjs` |
| R21.2 (changed) | `skeleton/test/repo/readme.test.ts` | R21.2: the README gives install, test, build and open commands |
| R23.1 | `skeleton/test/unit/shell-page.test.ts` | R23.1: words from the document sit only in a From the document block |
| R23.2 | `skeleton/test/unit/shell-page.test.ts` | R23.2: law text sits only in a The law says block |
| R23.3 | `skeleton/test/unit/shell-page.test.ts` | R23.3: an absence statement sits outside both blocks |
| R24.1 | `skeleton/test/unit/shell-cards.test.ts` | R24.1: the Summary_Line counts verdicts in the order of D5 |
| R24.2 | `skeleton/test/unit/shell-dom.test.ts` | R24.2: after Check the page scrolls to the Summary_Line and moves focus to it |
| R25.1 | `skeleton/test/unit/shell-css.test.ts` | R25.1: at 1024 px and wider the layout has 2 columns |
| R25.2 | `skeleton/test/unit/shell-css.test.ts` | R25.2: below 1024 px the layout has 1 column |
| R25.3 | `e2e/pages.spec.ts` | R31.6: <app> at 1440 px and at 390 px |
| R26.1 | `skeleton/test/unit/shell-cards.test.ts` | R26.1: a card leads with what the law asks for |
| R26.2 | `skeleton/test/unit/shell-cards.test.ts` | R26.2: the Required_Item is the first read Field that is not a Scope_Field, or the first read Field |
| R26.3 | `skeleton/test/unit/shell-page.test.ts` | R26.3: the clause sits in a collapsed Show the full clause disclosure |
| R27.1 | `skeleton/test/unit/shell-page.test.ts` | R27.1: the sample prompt sits above the paste box |
| R27.2 | `skeleton/test/unit/shell-page.test.ts` | R27.2: the sample button is a button (size and border in R31.6) |
| R28.1 | `skeleton/test/unit/shell-css.test.ts` | R28.1: the dark set sets every colour of the light set |
| R28.2 | `skeleton/test/unit/shell-css.test.ts` | R28.2: every colour of the dark set meets 4.5 to 1 with its background |
| R28.3 | `skeleton/test/unit/shell-css.test.ts` | R28.3: no colour is written outside the 2 colour sets, except white text on the accent |
| R29.1 | `skeleton/test/repo/site-build.test.ts` | R29.1: the root page shows one skeleton, two apps, with a card and a link per App |
| R29.2 | `skeleton/test/unit/shell-page.test.ts` | R29.2: the footer names the skeleton and links to the App_Config links |
| R29.3 | `skeleton/test/repo/site-build.test.ts` | R29.3: the root page carries the CSP, loads no script and loads only files in dist |
| R29.4 | `skeleton/test/repo/site-build.test.ts` | R29.4: each App is written to dist/<app> with its three files |
| R30.1 | `skeleton/test/repo/pages-workflow.test.ts` | R30.1: the workflow tests, builds the site and publishes dist on a push to main and on demand |
| R30.2 | `skeleton/test/repo/pages-workflow.test.ts` | R30.2: the workflow uses no secret and asks only for the 3 permissions |
| R30.3 | `skeleton/test/repo/readme.test.ts` | R30.3: the README gives the GitHub Pages address, each App address and the repository address |
| R31.1 | `skeleton/test/repo/browser-checks.test.ts` | R31.1: the browser checks run from e2e with Playwright, apart from Vitest, on a local server |
| R31.2 | `e2e/pages.spec.ts` | R31.2: <app> works by keyboard alone, with visible focus |
| R31.3 | `e2e/pages.spec.ts` | R31.3: <page> has no serious or critical axe finding in the <theme> theme |
| R31.4 | `e2e/pages.spec.ts` | R31.4: <app> has no animation or transition with reduced motion |
| R31.5 | `e2e/pages.spec.ts` | R31.5: <page> requests only its own files |
| R31.6 | `e2e/pages.spec.ts` | R31.6: <app> at <width> px: columns, no sideways scroll, focus on the summary |
| R32.1 | `skeleton/test/property/normalize-fast-path.property.test.ts` | P15 (imports both functions) |
| R32.2 | `skeleton/test/property/normalize-fast-path.property.test.ts` | P15: normalizeMapped and normalizeMappedFull give the same text and the same offsets |

| Property | Test |
|---|---|
| P13 | `skeleton/test/property/shell-evidence-law.property.test.ts`: P13: every text under From the document is in the paste, and every text under The law says is in its source file |
| P14 | `skeleton/test/property/shell-summary.property.test.ts`: P14: the Summary_Line counts each verdict's cards, in the order of D5 |
| P15 | `skeleton/test/property/normalize-fast-path.property.test.ts`: P15: normalizeMapped and normalizeMappedFull give the same text and the same offsets |

### Traceability, revision 3

| Criterion | Test file | Test title |
|---|---|---|
| R2.4 (changed) | `skeleton/test/unit/shell-page.test.ts` | R2.4: the scope section lists packs, citations, Not_Checked_Lines and the 3 sentences |
| R4.5 (changed) | `skeleton/test/unit/shell-page.test.ts` | R35.4: a card drops the Not found line when it repeats What the law asks for, and keeps it otherwise |
| R24.1 (changed) | `skeleton/test/property/shell-summary.property.test.ts` | P14: the Summary_Line counts each verdict's cards, in the order of D5 |
| R29.1 (changed) | `skeleton/test/repo/site-build.test.ts` | R29.1: the root page shows one skeleton, two apps, with a card and a link per App |
| R33.1 to R33.4 | `skeleton/test/repo/ci-workflow.test.ts` | R33.1: ... to R33.4: ... |
| R34.1 to R34.4 | `skeleton/test/repo/readme.test.ts` | R34.1: ... to R34.4: ... |
| R35.1 | `skeleton/test/unit/shell-cards.test.ts`, `shell-page.test.ts`, `shell-css.test.ts`, `e2e/visual.spec.ts` | R35.1: ...; R39.4: ... |
| R35.2, R35.3 | `skeleton/test/unit/shell-cards.test.ts` | R35.2: ..., R35.3: ... |
| R35.4 | `skeleton/test/unit/shell-page.test.ts` | R35.4: a card drops the Not found line when it repeats What the law asks for, and keeps it otherwise |
| R36.1 to R36.8 | `skeleton/test/unit/shell-document.test.ts` | R36.1: ... to R36.8: ... |
| R36.1, R36.6 (events) | `skeleton/test/unit/shell-dom.test.ts` | R36.1: ..., R36.6: ... |
| R36.3, R36.4, R36.6, R36.7 (browser) | `e2e/pages.spec.ts` | R36: <app> shows the document beside its verdicts, with links both ways and Edit the text; R31.6: ... |
| R37.1 to R37.4 | `skeleton/test/unit/shell-css.test.ts` | R37.1: ... to R37.4: ... (R37.1 also in `shell-page.test.ts` and `e2e/visual.spec.ts`) |
| R38.1, R38.3, R38.4, R38.5 | `skeleton/test/repo/site-build.test.ts` | R38.1: ..., R38.3: ..., R38.4: ..., R38.5: ... (widths in `e2e/visual.spec.ts`) |
| R38.2 | `skeleton/test/unit/shell-config.test.ts` | R38.2: ... (2 tests) |
| R39.1, R39.3 | `e2e/visual.spec.ts` | R39.1 and R39.3: <page> in the <theme> theme at 390, 768 and 1440 px, before and after checking the sample |
| R39.1 (structure), R39.2 | `skeleton/test/unit/shell-page.test.ts` | R39.1: ..., R39.2: ... |
| R39.4 | `e2e/visual.spec.ts`, `e2e/pages.spec.ts` | R39.4: ...; R36: ... |
| R39.5 | `e2e/pages.spec.ts` | R31.3: <page> has no axe finding in the <theme> theme, also with the Document_View shown |

| Property | Test |
|---|---|
| P16 | `skeleton/test/property/shell-headline.property.test.ts`: P16: the Headline counts the possible violation cards, and the line under it counts the others |
| P17 | `skeleton/test/property/shell-document-view.property.test.ts`: P17: the Document_View text equals the paste, each passage has one numbered link at its start, and only quoted words are highlighted |
## Coverage plan

Every criterion R1.1 to R22.4 (139 criteria: R1 has 6, R2 10, R3 8, R4 9, R5 7, R6 3, R7 3, R8 5, R9 10, R10 5, R11 5, R12 6, R13 3, R14 10, R15 12, R16 9, R17 6, R18 3, R19 4, R20 7, R21 4, R22 4) and every property P1 to P12 is named by at least one task. Task 13 replaces this plan with the test-level traceability table.

| Criteria | Tasks |
|---|---|
| R1.1 to R1.3 | 6 |
| R1.4 | 7 |
| R1.5 | 8 (funeral), 9 (pay-range) |
| R1.6 | 7 |
| R2.1 | 7 |
| R2.2, R2.3 | 10 |
| R2.4 to R2.7 | 7 |
| R2.8 | 7 (live region), 10 (events) |
| R2.9, R2.10 | 7 |
| R3.1 | 6 |
| R3.2 | 6 (load_failed), 7 (disabled button) |
| R3.3 to R3.7 | 6 |
| R3.8 | 6 (example, P3), 7 (P12 screen part) |
| R4.1 to R4.8 | 6 (R4.3 also P2 in 8; R4.4 also P4 card part in 6) |
| R4.9 | 6, 7 (P6) |
| R5.1 to R5.5 | 6, 7 (P6) |
| R5.6, R5.7 | 6, 7 (P7) |
| R6.1 to R6.3 | 6 (R6.1 also P10) |
| R7.1 | 7 (P11) |
| R7.2, R7.3 | 6 |
| R8.1 | 7 (P1) |
| R8.2, R8.3 | 10 |
| R8.4, R8.5 | 7 |
| R9.1 | 4 (example, P8) |
| R9.2 | 2, 8, 9 |
| R9.3 | 4 (P4 Field part, P8) |
| R9.4 to R9.7 | 4 (R9.6 also 1 and P9; R9.7 also P10 in 6) |
| R9.8 | 5, 7 (P1) |
| R9.9 | 3, 4 (P12 extractor part) |
| R9.10 | 8, 9 |
| R10.1 | 2 |
| R10.2 to R10.4 | 4 (R10.3 also P9, P3) |
| R10.5 | 2 |
| R11.1 | 2 |
| R11.2 | 3 (Lines), 4 |
| R11.3, R11.4 | 4 (R11.3 also P3) |
| R11.5 | 3, 4 |
| R12.1 | 2 |
| R12.2 | 3 (Period_Phrases), 4 |
| R12.3 to R12.6 | 4 (R12.4 also P3) |
| R13.1 | 2 |
| R13.2, R13.3 | 4 (R13.3 through P8) |
| R14.1 to R14.10 | 8 (R14.2 also P2) |
| R15.1 to R15.12 | 9 (R15.2 also P2) |
| R16.1 to R16.9 | 9 (R16.2 also P2) |
| R17.1 to R17.6 | 8, 9 (R17.4 also P5) |
| R18.1 | 7 (P7), 8, 9 |
| R18.2 | 7 (P7) |
| R18.3 | 6 |
| R19.1 to R19.4 | 8, 9 |
| R20.1 | 1 |
| R20.2 to R20.7 | 10 |
| R21.1 to R21.4 | 11 |
| R22.1 to R22.4 | 12 |

| Property | Task and file |
|---|---|
| P1 | 7, `shell-no-network.property.test.ts` |
| P2 | 8, `shell-clause-text.property.test.ts` (rerun in 9) |
| P3 | 6, `shell-unrelated-text.property.test.ts` |
| P4 | 4 (Field part) and 6 (card part), `shell-offsets.property.test.ts` |
| P5 | 8, `skeleton/test/repo/apps-packs.test.ts` (covers the new packs in 9) |
| P6 | 7, `shell-card-wording.property.test.ts` |
| P7 | 7, `shell-copy.property.test.ts` |
| P8 | 4, `extract-proves.property.test.ts` |
| P9 | 4, `extract-statement.property.test.ts` |
| P10 | 6, `shell-unsure.property.test.ts` |
| P11 | 7, `shell-disclaimer.property.test.ts` |
| P12 | 4 (extractor part) and 7 (screen part), `shell-deterministic.property.test.ts` |

## Manual checks

These are the "Checks in tasks (manual)" of the design. They need a person and a browser, so they are not coding tasks. The user runs them after task 10 and records the result here. Check 1 decides Q6.

| Check | Requirement | Date | Browsers | Result | Checked by |
|---|---|---|---|---|---|
| Open each App from a local server (revision 2: not from disk), press "Use the sample" and "Check", see the cards, and see no request but the page's own files | R20.6, R8.1, R8.2 | Dec 2, 2026 | Chromium (Playwright) | pass, by R31.5 and R31.6; Edge, Firefox and Safari not yet checked | Playwright |
| Use the page with a keyboard only and with NVDA or VoiceOver, and hear both live region texts | R2.5, R2.8 | Dec 2, 2026 | Chromium (Playwright) | keyboard pass, by R31.2; a screen reader not yet checked | Playwright |
| Turn on reduced motion and see that nothing moves | R2.10 | Dec 2, 2026 | Chromium (Playwright) | pass, by R31.4 | Playwright |

## Notes

- Every task is required. No sub-task is optional.
- The design puts every generator in `skeleton/test/arbitraries-shell.ts`. Task 4 creates that file with the extractor generators (`arbRangeCandidate`, `arbLocationText`, `arbUnrelatedText`, `arbWord`, `arbPlannedPack`, `arbPackText`), because P8, P9 and the Field parts of P4 and P12 need them. Task 5 adds the shell generators (`arbAppConfig`, `arbSampleVariant`, `arbAppText`), `loadApps` and the global spies. Both re-export through `skeleton/test/arbitraries.ts`, as testing.md asks.
- P4 and P12 each have 2 parts, titled `P4 (Field part):`, `P4 (card part):`, `P12 (extractor part):` and `P12 (screen part):`, so each part runs as soon as the code it tests exists. The evidence reporter logs both title forms.
- The R9.8 example needs `installGlobalSpies`, so it is written in task 5, not task 4.
- R3.2 and R2.8 are split: task 6 tests `load_failed` and task 7 the disabled Check_Button and the live region in the view; task 10 tests the live region texts set by the event handlers.
- The design lists the R2.2, R2.3 and R2.8 event tests in `shell-page.test.ts`. They go in `skeleton/test/unit/shell-dom.test.ts` instead, because they import `dom.ts`, which needs the DOM types of `tsconfig.browser.json`. Task 10.1 adds that test file to `tsconfig.browser.json` and excludes it from `tsconfig.json`.
- Task 1.2 writes `skeleton/browser/dom.ts` as a stub so `tsc -p tsconfig.browser.json` has an input before task 10.
- R1.5 has one test per App, so task 8 can pass before the pay-range App exists.
- Tests that iterate Shipped_Packs ("R9.2: every Shipped_Pack's plan passes", "R9.10: ...", "P5: ...", "R17.<m>: ...") fail while no App registers a pack, so each has a failing run in task 8.
- Several tasks extend a test file an earlier task wrote (`app-build.test.ts` in 1 and 10, `arbitraries-shell.test.ts` in 4 and 5, `extract-rules.test.ts` in 4 and 5, `shell-offsets.property.test.ts` in 4 and 6, `shell-deterministic.property.test.ts` in 4 and 7, `shell-config.test.ts` in 6, 8 and 9, `extract-plan.test.ts` in 2 and 8, `apps-packs.test.ts` and `sample-documents.test.ts` in 8 and 9). The dependency graph puts each pair in different waves.
- Tasks 2.2 and 4.2 both write `skeleton/src/extract/index.ts`; task 3.2 does not touch it, so tasks 2 and 3 can run in the same waves.
- A shrunk counterexample from a failed property becomes a new example test in the matching unit file.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1", "3.1"] },
    { "id": 3, "tasks": ["2.2", "3.2"] },
    { "id": 4, "tasks": ["4.1"] },
    { "id": 5, "tasks": ["4.2"] },
    { "id": 6, "tasks": ["5.1"] },
    { "id": 7, "tasks": ["5.2"] },
    { "id": 8, "tasks": ["6.1"] },
    { "id": 9, "tasks": ["6.2"] },
    { "id": 10, "tasks": ["7.1"] },
    { "id": 11, "tasks": ["7.2"] },
    { "id": 12, "tasks": ["8.1"] },
    { "id": 13, "tasks": ["8.2"] },
    { "id": 14, "tasks": ["9.1"] },
    { "id": 15, "tasks": ["9.2"] },
    { "id": 16, "tasks": ["10.1"] },
    { "id": 17, "tasks": ["10.2"] },
    { "id": 18, "tasks": ["11.1", "12.1"] },
    { "id": 19, "tasks": ["11.2", "12.2"] },
    { "id": 20, "tasks": ["14.1"] },
    { "id": 21, "tasks": ["14.2"] },
    { "id": 22, "tasks": ["15.1"] },
    { "id": 23, "tasks": ["15.2"] },
    { "id": 24, "tasks": ["15.3"] },
    { "id": 25, "tasks": ["15.4"] },
    { "id": 26, "tasks": ["15.5"] },
    { "id": 27, "tasks": ["15.6"] },
    { "id": 28, "tasks": ["15.7"] },
    { "id": 29, "tasks": ["16.1"] },
    { "id": 30, "tasks": ["16.2"] }
  ]
}
```
| R31.5 (changed Dec 4), R8.3 | `e2e/pages.spec.ts`, `skeleton/test/repo/app-build.test.ts`, `skeleton/test/repo/site-build.test.ts` | R31.5: ${path} logs no console error and asks for no /favicon.ico; R8.3: each index.html has an inline icon before the CSP, so no /favicon.ico is asked for; R8.3: the built files load nothing from outside dist; R29.3: the root page carries the CSP, loads only the Help_Script and loads only files in dist |
