# Implementation Plan: 08-field-study-and-two-products

Approved in advance Dec 3, 2026 by the user, with `requirements.md` and `design.md` in this folder.

## Overview

Test first where a test can express it. Locally, run only the test files a subtask touches, with `npx vitest --run <files> --no-file-parallelism --maxWorkers=1`, plus `npm run typecheck`. The full suite runs in CI on every push, and a green CI run completes each top-level task. If the commit charge is within 2 GB of its limit, wait and check again.

This plan runs in the Kiro CLI without `--mode spec`, so the PostTaskExec hook does not fire; after a box is ticked, its command, `node scripts/evidence.mjs tasks --via hook`, is run by hand, and the note says "run by hand". Never edit `.kiro/EVIDENCE.md` by hand.

## Tasks

- [ ] 1. Research, the Field_Studies and their publication
  - [ ] 1.1 Research notes in `docs/research/judge-2.md`; verify RCW 49.58.110, Cal. Bus. & Prof. Code 7685 and 16 CFR 453.3(a)(2)(ii) against the official text; save Bus. & Prof. Code 7685 in `docs/sources/`.
  - [ ] 1.2 Write the Field_Study helpers and their tests (P4, P5); write the runner.
  - [ ] 1.3 Build both Frames in `.field-study/`; run both Field_Studies; publish `docs/field-study.md` and the JSON files; delete the raw files and the Frames.
  - _Requirements: R1, R2, R3. Properties: P4, P5._

- [ ] 2. The Lead_Figures
  - [ ] 2.1 Failing tests: the Root_Page opens with the FTC figure, its source and date; each App page opens with its Field_Study counts, equal to the JSON.
  - [ ] 2.2 Build the Root_Page opening and the App Lead_Figures; README first lines.
  - _Requirements: R4._

- [ ] 3. An honest summary and the recorded wrong passes
  - [ ] 3.1 Failing tests: P1, P2, the 8 recorded documents, the headline wording.
  - [ ] 3.2 The review tone; `careRules` in the App_Config; the funeral and pay-range Care_Rules.
  - _Requirements: R5, R6. Properties: P1, P2._

- [ ] 4. The judge's small fixes and fewer Info_Buttons
  - [ ] 4.1 Failing tests: at most 18 Info_Buttons (P6), the guide's 3 steps, the sample button row, the tip delay, the toggle label, the closed scope block.
  - [ ] 4.2 The changes, and spec 03's revision row for R41 and R42.
  - _Requirements: R7, R8. Properties: P6._

- [ ] 5. Two products
  - [ ] 5.1 App_Themes for both Apps; the build adds them.
  - [ ] 5.2 The funeral band clause and the FTC call finding; "Questions for the arrangement meeting" and its print.
  - [ ] 5.3 "What to ask the employer" with copy and its fallback; the pay bar.
  - _Requirements: R9, R10, R11._

- [ ] 6. The idea in one moment, the Word_Check and the Negative_Control
  - [ ] 6.1 The Root_Sequence from the files, with its repo test.
  - [ ] 6.2 The Word_Check (P3).
  - [ ] 6.3 The Negative_Control script, its JSON, and its counts on the Root_Page and in the README.
  - _Requirements: R12, R13, R14. Properties: P3._

- [ ] 7. Motion, the browser checks and the write-up
  - [ ] 7.1 Press scale, ease-out curves, the shorter landing, no motion on keys.
  - [ ] 7.2 Browser checks at 390, 768 and 1440 px in both colour sets, with axe.
  - [ ] 7.3 README, demo script and write-up synced with the live site; green CI and Pages.
  - _Requirements: R15, R16._
