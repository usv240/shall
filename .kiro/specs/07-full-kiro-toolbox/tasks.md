# Implementation Plan: 07-full-kiro-toolbox

Approved in advance Dec 3, 2026 by the user, with `requirements.md` and `design.md` in this folder.

## Overview

Test first where a test can express it: write the failing tests, run them and record the failing run, then write the code until they pass. Never start watch mode. Locally, run only the test files a subtask touches, with `npx vitest --run <files> --no-file-parallelism --maxWorkers=1`, plus `npm run typecheck`. The full suite runs in CI on every push, and a green CI run completes each top-level task; its URL goes in the task notes. If the commit charge is within 2 GB of its limit, wait a minute and check again.

Mark a subtask `[-]` before starting it. The Kiro CLI has no spec task runner, so the PostTaskExec hook does not fire here; after a box is ticked, its command, `node scripts/evidence.mjs tasks --via hook`, is run by hand, and the note says so. Never edit `.kiro/EVIDENCE.md` by hand.

Requirement and property IDs (R<n>.<m>, P1 to P5, D1 to D9) refer to `requirements.md` and `design.md` in this folder. Property test titles start with "P<n> (toolbox):" so they do not collide with other specs' P<n> titles in the evidence log.

## Tasks

- [x] 1. The spec and the survey of what this Kiro supports
  - [x] 1.1 Read the CLI help and the Kiro docs; write requirements, design and tasks.
  - _Requirements: R1.1, R1.2._

- [x] 2. The skeleton's MCP server
  - [x] 2.1 Write the failing tests: protocol, tools, parity and server files (design, "Testing").
    - Failing run: Dec 3, 2026, `npx vitest --run` on the 4 files: 4 failing files. 3 fail on import with 0 collected tests (`skeleton/mcp/protocol.ts` and `load.ts` do not exist), and `skeleton/test/repo/mcp-server.test.ts` has 3 failing tests (the server exits 1, no `skeleton/mcp/*.ts`, no `.kiro/settings/mcp.json`).
  - [x] 2.2 Write `skeleton/mcp/protocol.ts`, `tools.ts` and `server.ts` until the tests pass; add `.kiro/settings/mcp.json`.
    - Result: Dec 3, 2026, the 4 files pass (16 tests), `skeleton/test/repo/workspace.test.ts` passes, and `npm run typecheck` passes. `skeleton/mcp/load.ts` holds the App finder and the sources reader. `tsconfig.json` includes `skeleton/mcp`. Committed in the same commit as 2.1; the boxes were ticked in the next commit.
  - [x] 2.3 Call each tool from a Kiro CLI run, with `check_document` on both Sample_Documents; save the call log as `docs/agent-runs/mcp-calls-2026-12-03.md`.
    - Run: Dec 3, 2026, `kiro-cli chat --v3 --no-interactive --trust-workspace --require-mcp-startup --trust-tools @shall,fs_read,read --output-format stream-json`. 13 tool calls: `list_packs`, `check_document` on both samples ("1 possible violation, 3 pass" and "1 possible violation, 1 pass, 1 not applicable", the same as `e2e-live/live.spec.ts`), and `quote_clause` on the 3 clauses the 2 possible violations rest on. `scripts/acp-log.mjs` turned the JSON Lines into the Run_Record.
    - Finding: the agent saw only the text part of each tool result and said `quote_clause` had no field named `verbatimInSource`. Fixed test first: a new R2.4 test in `skeleton/test/unit/mcp-tools.test.ts` failed (1 failing test), then the text of `quote_clause` gained `sourceSha256:` and `verbatimInSource:`; the file passes (7 tests).
    - A first run in the same hour also ran 1 read-only shell command although the prompt said not to; its capture went through a PowerShell pipe that changed the encoding, so it was run again and only the second run is recorded.
  - [x] 2.4 Write `e2e/mcp-parity.spec.ts` and run it.
    - Result: Dec 3, 2026, `npx playwright test e2e/mcp-parity.spec.ts` after `npm run build:site`: 2 of 2 pass. Each test starts the MCP_Server as a child process, calls `check_document` on the text the page's "Use the sample" puts in the box, then checks the sample on the page and compares the headline, the line under it, each card's `data-verdict` and each verdict tag. Written after the server, so there was no failing run; it guards against the page and the server drifting apart.
  - CI: green on the task's last commit, https://github.com/usv240/shall/actions/runs/47152627810.
  - _Requirements: R2.1 to R2.9. Properties: P1, P2, P3._

- [x] 3. Hook runs logged, the clause check and the clause-auditor Stop hook
  - [x] 3.1 Write the failing tests for `scripts/hook-log.mjs`, `scripts/clause-check.mjs` and the agent hooks.
    - Failing run: Dec 3, 2026, `scripts/test/hook-log.test.ts` and `scripts/test/clause-check.test.ts` fail on import with 0 collected tests (the scripts do not exist); `skeleton/test/repo/agents.test.ts` 1 failing test (no Stop hook); `scripts/test/hooks.test.ts` 4 failing tests (3 hook commands not wrapped, the guard writes no log line).
  - [x] 3.2 Write both scripts; route every workspace hook's command through the wrapper; give clause-auditor its Stop hook.
    - Result: Dec 3, 2026, the 4 files and the rest of `scripts/test/` pass (78 tests with `workspace.test.ts`), `npm run typecheck` passes, and `kiro-cli agent validate --path .kiro/agents/clause-auditor.json` exits 0. The Hook_Log is `docs/agent-runs/hook-runs.tsv` (tab-separated, so the name in the design changed from `.log`). A first local run of the guard tests wrote 1 line to the real log, so `vitest.config.ts` now sets `SHALL_HOOK_LOG` to a temporary file for every test; that line was deleted before the first commit of the log.
  - [x] 3.3 Run clause-auditor with `kiro-cli chat --agent clause-auditor --no-interactive --v3`; save its report; check the Hook_Log line.
    - Run: Dec 3, 2026, Run_Record `docs/agent-runs/clause-auditor-2026-12-03-toolbox.md` (62 tool calls). The Stop hook ran on its own when the agent stopped: `docs/agent-runs/hook-runs.tsv` has "clause-auditor Stop exit=0" at 16:55:53Z. A first run was stopped by hand after a few seconds, before it read anything, because the New York pack was still being written.
    - Findings: 2. Finding 1 (the card readings "Cannot tell" and "Does not apply" beside the verdict names) is spec 03 D2, kept as before and answered the same way in `docs/agent-runs/clause-auditor-2026-12-02.md`. Finding 2 (2 New York section numbers in the README "Deferred" list with no clause) is fixed: the README now names the saved source and says they are not clauses of any pack yet.
  - CI: green, https://github.com/usv240/shall/actions/runs/47153289896 (tasks 3.1 and 3.2) and https://github.com/usv240/shall/actions/runs/47158447809 (task 3.3).
  - _Requirements: R6, R7. Properties: P4._

- [x] 4. The add-a-law power and the New York pack
  - [x] 4.1 Write the failing power structure tests.
    - Not test first: the Power's files were written before `skeleton/test/repo/power.test.ts`, by mistake, so there is no failing run. The test was written next and passes (5 tests).
  - [x] 4.2 Write the Power until the tests pass.
    - Result: Dec 3, 2026, `skeleton/test/repo/power.test.ts` passes (5 tests) and `npm run typecheck` passes (`tsconfig.json` includes `powers`). `kiro-cli powers install ./powers/add-a-law` answered "Installed power "add-a-law"" (exit 0).
  - [x] 4.3 Install it with `kiro-cli powers install ./powers/add-a-law` and use it once from a Kiro CLI run to add New York Labor Law 194-b to `apps/pay-range`; save the transcript.
    - Run: Dec 3, 2026, `kiro-cli chat --v3 --no-interactive --trust-workspace --trust-all-tools --output-format stream-json`, with a prompt that named the power, the pack id, the 2 clauses, the check's rows (design, "The New York pack") and the commands to run. Run_Record: `docs/agent-runs/add-a-law-power-2026-12-03.md` (23 tool calls). Kiro loaded the skill and the steering by their plugin ids, checked the saved source's hash with the power's script, wrote the test first (failing run: the file failed on import with 0 collected tests), then the Pack_Spec, module and plan, registered the pack, and ran `check:repo`, `check:pack-spec`, `typecheck` and the test file (11 of 11).
    - Hooks during the run: `pack-spec-check-on-save` fired on its own 3 times (`docs/agent-runs/hook-runs.tsv`), the first PostFileSave run on record. The evidence guard blocked 1 agent command. The Vitest reporter logged 1 P5 (toolbox) failure to the evidence log, which the agent fixed in its own test.
    - Finding: `quote_clause` failed on the new ids, because the MCP_Server loads the packs once at start. Recorded as a limit of the server in the README; restarting the server picks a new pack up.
  - [x] 4.4 Review the run's pack against D5 and the design table; fix what differs, with failing tests first; update the pay-range App's law list and Scope_List, the repository tests that count packs, and the browser checks.
    - Review: the pack matches D5 and every row of the design table; the Check never proposes not applicable. Nothing to fix in the pack. The Pack_Spec's approval line was changed to "Approved in advance Dec 3, 2026 by the user, with spec 07-full-kiro-toolbox."
    - Failing run: Dec 3, 2026, after registration and before the App_Config change, `npx vitest --run apps/pay-range/test skeleton/test/repo skeleton/test/unit/shell-config.test.ts`: 9 failing tests in 7 files, and the site build refused the pay-range App_Config ("featured_count, clause_count_mismatch").
    - Changes: `apps/pay-range/src/config.ts` (7 clauses, New York State named, a featured New York excerpt, a next step quoting 194-b(1)(a)(i), the New York check in the pay lead, and a Scope_List line for the job description and commission statement); the pack-count tests; the pay-range sample now also gives the New York card "Cannot tell" (needs human review, because Seattle is outside New York and the law covers jobs that report to New York); `e2e-live/live.spec.ts` expects "1 needs human review, 1 pass, 1 not applicable"; `e2e/pages.spec.ts` R52.2 expects the New York section between Washington and California (sections follow the most serious card); README and `product.md`.
    - Result: the 26 files pass (321 tests), `npm run typecheck` passes, `npm run test:browser` passes after the R52.2 change (95 of 96 before it, then R52 3 of 3), with axe and the byte budgets unchanged in their tests.
  - CI: the commit of tasks 4.3 and 4.4 failed 1 test (R49.4 in `skeleton/test/unit/shell-page.test.ts`, which expected no pay lead in Oregon); fixed in the next commit, green: https://github.com/usv240/shall/actions/runs/47156937711.
  - _Requirements: R3, R4. Properties: P5._

- [x] 5. opposing-counsel
  - [x] 5.1 Write the failing agent tests; write the agent, its prompt, `scripts/known-limits.mjs` and the manual steering file.
    - Failing run: Dec 3, 2026, `scripts/test/known-limits.test.ts` failed on import with 0 collected tests. The 4 new tests in `skeleton/test/repo/agents.test.ts` were written after the agent file by mistake and passed on their first run. Result: both files pass (7 tests); `kiro-cli agent validate --path .kiro/agents/opposing-counsel.json` exits 0.
  - [x] 5.2 Run it with `kiro-cli chat --agent opposing-counsel --no-interactive --v3`; save its report.
    - Run: Dec 3, 2026, Run_Record `docs/agent-runs/opposing-counsel-2026-12-03.md` (47 tool calls, all file reads and `shall` MCP calls). Its SessionStart hook ran on its own (Hook_Log, 16:53:36Z, exit 0). 29 documents, 116 cards, 15 wrong verdicts in 14 documents.
  - [x] 5.3 For each wrong verdict: a failing test, then a fix toward "needs human review", or a recorded limit in the Scope_List and the design's limits table.
    - Failing run: Dec 3, 2026, `apps/funeral/test/opposing-counsel.test.ts` and `apps/pay-range/test/opposing-counsel.test.ts`: 3 failing tests (D3 pass, D23 not applicable, D16 possible violation), 2 passing (the samples).
    - Fixed: D3, D16, D23 (design, "Limits found by opposing-counsel"). Every move is toward needs human review, with reasons that already existed. Both samples give the same cards. The D16 terms made `skeleton/test/repo/check-budget.test.ts` build its budget Document 1 character short; its loop condition was fixed.
    - Recorded: D1, D4, D6, D7, D9, D10, D11, D12, D24, D26, D27, in the design's limits table (which the SessionStart hook now gives the agent) and as 4 new "It does not check" lines, 2 per App.
    - Result: `apps`, `skeleton/test/repo`, `scripts/test` and the shell config and page files pass (433 tests); the extractor, shell and MCP property files pass; `npm run test:browser` 96 of 96; `dist/` is 243,656 bytes.
  - CI: green, https://github.com/usv240/shall/actions/runs/47158447809.
  - _Requirements: R5, R9.2, R9.3._

- [x] 6. A second Kiro surface
  - [x] 6.1 Run the cloud session on a fresh clone; save its report.
    - Result: Dec 3, 2026. `--repo` needs a connected source provider, which this account does not have (exact message in the Run_Record). 4 cloud sessions ran without `--repo`. The sandbox could not clone the public repository or load the live pages: its GitHub gateway answered "not found" and its proxy answered "CONNECT tunnel failed, response 403" for github.io, raw.githubusercontent.com, codeload.github.com and registry.npmjs.org. A fifth session reviewed the exact text of "Judges: try it" as a judge, with 23 points. Run_Record: `docs/agent-runs/cloud-judge-2026-12-03.md`. Kiro Web and Kiro Crew were not used, so the write-up does not claim them.
  - [x] 6.2 Fix what it finds in the README, or record why not.
    - Result: the README section now has numbered steps and the other fixes the Run_Record lists; the points not changed are listed there with the reason. `skeleton/test/repo/readme.test.ts` passes (9 tests). The narrow-screen sentence was checked in Chromium at 390 px first: the document view starts below the first card, so the README says "below them".
  - CI: the task's commit ran before the R49.4 fix and failed that 1 test; the next commit is green: https://github.com/usv240/shall/actions/runs/47156937711.
  - _Requirements: R8._

- [x] 7. Specs, steering and properties used in full
  - [x] 7.1 Write `skeleton/test/repo/properties-covered.test.ts` and fill any gap it finds; add the steering mode test.
    - Result: Dec 3, 2026. The test maps each spec's properties to their files (IDs repeat across specs) and checks each design's declared IDs, a titled test and a fast-check call; a property of a deferred task must have an open box. Spec 02 has 12 properties in deferred tasks 14 to 34 (P3, P4, P7, P9, P10, P11, P13, P14, P16, P18, P19, P20), listed with their tasks.
    - Gap found: spec 03 P5 had only an example test (today's date). Its failing run: 1 failing test ("uses fast-check"). Filled with `skeleton/test/property/shipped-packs-valid.property.test.ts`, which checks every Shipped_Pack on every date from its latest retrieval date to 2036. Both files pass (9 tests).
    - The steering mode test in `skeleton/test/repo/steering-hooks.test.ts` checks each file's `inclusion:` against the design table; the file passes (5 tests).
  - [x] 7.2 Check every hook against the Hook_Log and the evidence log; remove or explain any hook with no run.
    - Result: Dec 3, 2026. Every hook has a run on record, and none was removed. In `docs/agent-runs/hook-runs.tsv`: `pack-spec-check-on-save` (PostFileSave, 4 runs, on files saved by Kiro's own write tools), `repo-check-on-source-save` (PostFileSave, 1 run, when Kiro saved `docs/sources.md` with a real change: the scope row for New York State), `evidence-guard` (PreToolUse, 1 block logged since the wrapper; earlier blocks are in the README), `evidence-task-completed` (PostTaskExec, 1 run, from the spec task tools of `kiro-cli chat --mode spec`, Run_Record `docs/agent-runs/spec-task-runner-2026-12-03.md`), the opposing-counsel SessionStart hook and the clause-auditor Stop hook (1 run each).
    - Correction: earlier README text and task notes said the Kiro CLI has no spec task runner. `--mode spec` has one, and PostTaskExec fires from it. PostFileSave fires for Kiro's file write tools and not for files a shell command writes, which explains why the earlier runs saw no sign of it.
  - CI: green, https://github.com/usv240/shall/actions/runs/47159541452.
  - _Requirements: R7.3, R9.1, R9.2._

- [x] 8. The write-up
  - [x] 8.1 README "How Kiro built this" and the submission write-up "How Kiro was used", one paragraph per feature, the "Unexpected uses" paragraph, the AWS paragraph and "Needs confirmation".
    - Result: Dec 3, 2026. README "How Kiro built this" has one paragraph per feature with its file path and Run_Record, the AWS paragraph and the corrected hook account; `skeleton/test/repo/readme.test.ts` and `toolbox-records.test.ts` pass. The submission write-up (outside the repository, not committed) has one section per feature, "Unexpected uses", the AWS section, 4 new "Needs confirmation" items and 3 new notes for the Kiro team.
  - [x] 8.2 Green CI and Pages, and the live check.
    - Result: Dec 3, 2026, at ae72a98: CI https://github.com/usv240/shall/actions/runs/47159541452 and Pages https://github.com/usv240/shall/actions/runs/47159541202 green. `npm run test:live`: 3 of 3 pass; the pay-range page shows "1 possible violation" over "1 needs human review, 1 pass, 1 not applicable", with no console error and no request to another origin.
  - _Requirements: R10._
