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

- [ ] 3. The hearing
  - [ ] 3.1 The 3 agents and their prompts in `.kiro/agents/`.
  - [ ] 3.2 Run the hearing on the 8 Doubted_Pass documents; save the transcripts.
  - [ ] 3.3 Each disagreement: a failing test and a fix toward needs human review, or a recorded limit.
  - [ ] 3.4 "Why this needs a person" on the samples' needs human review cards.
  - _Requirements: R5._

- [ ] 4. The round 3 judge loop and the submission text
  - [x] 4.1 The opening order on the Root_Page (R6.2).
  - [ ] 4.2 Judge rounds, saved in `docs/agent-runs/judge-r3-<n>-2026-12-04.md`, and their fixes.
  - [ ] 4.3 README, write-up and demo script; `docs/kiro-feedback.md`.
  - _Requirements: R6._
