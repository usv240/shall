# Implementation Plan: 09-public-api-and-hearing

Approved in advance Dec 4, 2026 by the owner, with `requirements.md` and `design.md` in this folder.

## Overview

Locally, run only the test files a subtask touches, with `npx vitest --run <files> --no-file-parallelism --maxWorkers=1`, plus `npm run typecheck`. The full suite runs in CI on every push, and a green CI run completes each top-level task.

This plan runs in the Kiro CLI without `--mode spec`, so the PostTaskExec hook does not fire; after a box is ticked, its command, `node scripts/evidence.mjs tasks --via hook`, is run by hand, and the note says "run by hand". Never edit `.kiro/EVIDENCE.md` by hand.

## Tasks

- [x] 1. The Check_API and the Key_API
  - [x] 1.1 Write `api/src/check.ts`, `api/src/keys.ts` and their Lambda entries; tests with fakes (P1, P2, P3).
    - Not test first: the handlers were written first, to get the stack deployed early in the night, and the tests right after. Their first run failed 1 example in the test itself (a default parameter turned `undefined` into the allowed origin), fixed in the test. Result: 22 tests pass.
  - [x] 1.2 Write `infra/api/template.json` and `api/test/template.test.ts`; deploy the stack `shall-api` in us-east-1.
    - The first `validate-template` failed: "Circular dependency between resources: [KeysFunction, KeysRole, Deployment, KeysPermission, KeysPost, Stage, UsagePlan]". Fixed as design D5. Deployed Dec 4, 2026: https://dbnm2qdxe0.execute-api.us-east-1.amazonaws.com/prod.
  - [x] 1.3 The live test, `api/test/live.test.ts`.
    - First run failed: a new key gave 403 for 60 s, then worked; the wait was raised to 3 minutes. Second run passed in 117 s: 1 key made, the funeral sample checked ("1 possible violation, 3 pass"), the key turned off, then refused with 403. The 2 keys made are turned off. Deleting them needs `aws apigateway delete-api-key`, which this session's permission rules deny, so the owner deletes them (`docs/kiro-feedback.md`).
  - _Requirements: R1, R2, R3. Properties: P1, P2, P3._

- [x] 2. The Key_Page and the docs
  - [x] 2.1 `skeleton/browser/api-page.ts`, `api-main.ts`, the Site_Build step, `api/openapi.json`, `api/test/docs.test.ts`, `e2e/api-page.spec.ts`.
    - Result: 4 unit and 7 browser tests pass. axe first found `scrollable-region-focusable` on the 2 code blocks at every width; they now wrap.
  - [x] 2.2 The Root_Page link and its Info_Button; the README "API" section.
  - _Requirements: R4._

- [x] 3. The hearing
  - [x] 3.1 The 3 agents and their prompts in `.kiro/agents/`: `family-advocate` and `provider-counsel` may read files and call `shall/quote_clause` only (`check_document` denied); `arbiter` may read files only.
  - [x] 3.2 Run the hearing on the 8 Doubted_Pass documents (`docs/hearing/documents.json`, written out from the opposing-counsel record with `<A>`, `<E>` and `<C>` filled in; a first extraction missed the inline `<E>` of D7, found when D7 gave possible violation, and was redone). Records: `docs/agent-runs/hearing-family-advocate-2026-12-04.md` and `hearing-provider-counsel-2026-12-04.md` (Kiro CLI 3.8.1, `--v3 --no-interactive`, run in parallel, 82 s and 0.85 credits for the first), and `hearing-arbiter-2026-12-04.md` (a Kiro CLI sub-agent, because `kiro-cli.exe` was gone from its folder when this step began; see `docs/kiro-feedback.md`).
    - Result: the arbiter agreed with the checker on 1 document (D7, pass) and disagreed on 7: needs human review for D1, D4, D10 and D12, and possible violation for D9, D11 and D24.
  - [x] 3.3 Each disagreement: a failing test and a fix toward needs human review.
    - `apps/pay-range/test/hearing.test.ts` failed first (2 of 3, "expected 'pass' to be 'needs_human_review'"), then passed after `withdrawnPay` in `apps/pay-range/packs/scope.ts`, used by all 3 state packs. `apps/funeral/test/hearing.test.ts` was written before the layout signs in `apps/funeral/packs/ftc-funeral-rule/layout.ts`, and its failing state is the hearing itself: all 8 documents gave pass on Dec 4, 2026 (`documents.json`, "checker"); it was not run on its own before the fix.
    - All 7 now give needs human review, also D9, D11 and D24, where the arbiter ruled possible violation: `legal.md` says never to upgrade a doubt, and the signs rest on layout, which the deterministic extractor reads as a sign, not as proof. Recorded limit: the checker does not give possible violation for a statement placed after the prices (D9), a blank container list (D11) or a range the posting takes back (D24); a person decides.
    - 6 spec 08 tests that said these cards "stay pass" with a Care_Note now say needs human review, each marked "Changed in spec 09 R5.3". The 2 samples keep their cards. `npm run negative-control` gives the same counts (0, 0, 0).
  - [x] 3.4 "Why this needs a person" on the samples' needs human review cards.
    - The funeral sample has no needs human review card. The pay-range sample has 1 (New York). The arbiter ruled on it as a ninth document and wrote the 2 sides; the App shows them word for word after "For you:" and "For the employer:", on the sample only (`apps/pay-range/test/why-person.test.ts`, 3 tests).
  - _Requirements: R5._

- [x] 4. The round 3 judge loop and the submission text
  - [x] 4.1 The opening order on the Root_Page (R6.2).
    - The owner's line, the FTC figure, the field study, the scale, then the title and the actions; side by side from 1024 px. At 390 px the actions moved from within 1.6 screens to within 2 (`e2e/visual.spec.ts`, changed with a note), because the owner's order puts them fourth.
  - [x] 4.2 Judge rounds, saved in `docs/agent-runs/judge-r3-<n>-2026-12-04.md`, and their fixes.
    - Pass 1 (Kiro CLI sub-agent, 40 screenshots): 3.9, 4.6, 3.7, 4.3, 3.0. Fixed: forward wording on the pages ("Scope", "Outside this check", "Every result carries its proof", "Web pages, PDFs and photos come next."); source dates inside their links at 390 px; a shorter app band at 1024 px and up; sentence-case funeral headings; link underline offset; a 2-column Key_Page with the engine's own sample answer; the README test-first and body-cap sentences; the write-up and demo script rewritten.
    - Pass 2 (a fresh sub-agent, 42 screenshots, 41 script strings checked live): 4.0, 4.6, 3.8, 4.3, 3.2. Fixed: tagline count; script row 1:30; README Kiro lines in forward words and "All 5 agents"; `product.md` and `aws.md` steering name the API and GitHub Pages; a shorter Claude Code paragraph; `::selection`, `caret-color`, `text-wrap`, lining numerals, "Source:" joined to its link; the sample JSON in a keyboard-scrollable region; the 2 sides replace the generic reason line on the sample card (test in `apps/pay-range/test/why-person.test.ts`).
    - Kept, with the reason: the 4 px verdict rule on the left of each card is the design system's second signal beside the verdict name (`.kiro/steering/design-system.md`, spec 03 tests); the actions stay fourth on the root page by the owner's order; system fonts, because the pages load no file from another origin.
  - [x] 4.3 README, write-up and demo script; `docs/kiro-feedback.md`.
    - IDE hooks that do not fire in the CLI: none was needed by hand in this spec; the PostFileSave hooks fired on their own (`docs/agent-runs/hook-runs.tsv`). The PostTaskExec hook does not fire outside `--mode spec`, so `node scripts/evidence.mjs tasks --via hook` was run by hand after these boxes were ticked.
  - _Requirements: R6._

- [x] 5. Open a PDF (R7), from judge passes 1 and 2 (Impact: paste only, while 71 of 77 real lists were PDFs)
  - [x] 5.1 Failing browser checks first: `e2e/pdf.spec.ts` failed 2 of 3 on its first run ("We could not open this PDF..."): the local server sent `.mjs` as application/octet-stream, then pdf.js 6 has no `doc.destroy` (the loading task is destroyed, as the field study found). Both fixed; 4 browser checks pass, including the funeral sample printed to a PDF, which gives the same cards as pasted text.
  - [x] 5.2 `skeleton/browser/pdf-text.ts` and its tests (P4); the button in `render.ts`, the reader in `dom.ts`, the copy in `scripts/build-app.mjs`; the tests that said app.js has no import, an App folder has 4 files, and the site budget is 310,000 bytes now say why each changed (spec 09 R7.2, R7.4).
  - _Requirements: R7. Property: P4._
