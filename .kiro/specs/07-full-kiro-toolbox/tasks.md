# Implementation Plan: 07-full-kiro-toolbox

Approved in advance Dec 3, 2026 by the user, with `requirements.md` and `design.md` in this folder.

## Overview

Test first where a test can express it: write the failing tests, run them and record the failing run, then write the code until they pass. Never start watch mode. Locally, run only the test files a subtask touches, with `npx vitest --run <files> --no-file-parallelism --maxWorkers=1`, plus `npm run typecheck`. The full suite runs in CI on every push, and a green CI run completes each top-level task; its URL goes in the task notes. If the commit charge is within 2 GB of its limit, wait a minute and check again.

Mark a subtask `[-]` before starting it. The Kiro CLI has no spec task runner, so the PostTaskExec hook does not fire here; after a box is ticked, its command, `node scripts/evidence.mjs tasks --via hook`, is run by hand, and the note says so. Never edit `.kiro/EVIDENCE.md` by hand.

Requirement and property IDs (R<n>.<m>, P1 to P5, D1 to D9) refer to `requirements.md` and `design.md` in this folder. Property test titles start with "P<n> (toolbox):" so they do not collide with other specs' P<n> titles in the evidence log.

## Tasks

- [ ] 1. The spec and the survey of what this Kiro supports
  - [x] 1.1 Read the CLI help and the Kiro docs; write requirements, design and tasks.
  - _Requirements: R1.1, R1.2._

- [-] 2. The skeleton's MCP server
  - [-] 2.1 Write the failing tests: protocol, tools, parity and server files (design, "Testing").
  - [ ] 2.2 Write `skeleton/mcp/protocol.ts`, `tools.ts` and `server.ts` until the tests pass; add `.kiro/settings/mcp.json`.
  - [ ] 2.3 Call each tool from a Kiro CLI run, with `check_document` on both Sample_Documents; save the call log as `docs/agent-runs/mcp-calls-2026-12-03.md`.
  - [ ] 2.4 Write `e2e/mcp-parity.spec.ts` and run it.
  - _Requirements: R2.1 to R2.9. Properties: P1, P2, P3._

- [ ] 3. Hook runs logged, the clause check and the clause-auditor Stop hook
  - [ ] 3.1 Write the failing tests for `scripts/hook-log.mjs`, `scripts/clause-check.mjs` and the agent hooks.
  - [ ] 3.2 Write both scripts; route every workspace hook's command through the wrapper; give clause-auditor its Stop hook.
  - [ ] 3.3 Run clause-auditor with `kiro-cli chat --agent clause-auditor --no-interactive --v3`; save its report; check the Hook_Log line.
  - _Requirements: R6, R7. Properties: P4._

- [ ] 4. The add-a-law power and the New York pack
  - [ ] 4.1 Write the failing power structure tests.
  - [ ] 4.2 Write the Power until the tests pass.
  - [ ] 4.3 Install it with `kiro-cli powers install ./powers/add-a-law` and use it once from a Kiro CLI run to add New York Labor Law 194-b to `apps/pay-range`; save the transcript.
  - [ ] 4.4 Review the run's pack against D5 and the design table; fix what differs, with failing tests first; update the pay-range App's law list and Scope_List, the repository tests that count packs, and the browser checks.
  - _Requirements: R3, R4. Properties: P5._

- [ ] 5. opposing-counsel
  - [ ] 5.1 Write the failing agent tests; write the agent, its prompt, `scripts/known-limits.mjs` and the manual steering file.
  - [ ] 5.2 Run it with `kiro-cli chat --agent opposing-counsel --no-interactive --v3`; save its report.
  - [ ] 5.3 For each wrong verdict: a failing test, then a fix toward "needs human review", or a recorded limit in the Scope_List and the design's limits table.
  - _Requirements: R5, R9.2, R9.3._

- [ ] 6. A second Kiro surface
  - [ ] 6.1 Run the cloud session on a fresh clone; save its report.
  - [ ] 6.2 Fix what it finds in the README, or record why not.
  - _Requirements: R8._

- [ ] 7. Specs, steering and properties used in full
  - [ ] 7.1 Write `skeleton/test/repo/properties-covered.test.ts` and fill any gap it finds; add the steering mode test.
  - [ ] 7.2 Check every hook against the Hook_Log and the evidence log; remove or explain any hook with no run.
  - _Requirements: R7.3, R9.1, R9.2._

- [ ] 8. The write-up
  - [ ] 8.1 README "How Kiro built this" and the submission write-up "How Kiro was used", one paragraph per feature, the "Unexpected uses" paragraph, the AWS paragraph and "Needs confirmation".
  - [ ] 8.2 Green CI and Pages, and the live check.
  - _Requirements: R10._
