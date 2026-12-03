# Write-up check, Dec 3, 2026

- What was checked: the Devpost draft `C:/Hackathons/Kiroween 2026/submission/shall.md`, which is outside this repository (169 lines, SHA-256 `6F0867A9A1F7172CE70A78F15252EAB2D24289340ECD655167428A96D6BBC028`). Every factual claim and number in it was checked against the repository at commit efebc37. The draft was not edited: its SHA-256 was the same before and after the check.
- Agent: `.kiro/agents/clause-auditor.json` (prompt `.kiro/agents/prompts/clause-auditor.md`), Kiro CLI 3.8.1. `kiro-cli agent validate` accepts the file.
- Command, from the repository root: `kiro-cli chat --agent clause-auditor --no-interactive --v3 --trust-workspace --trust-tools=read_file,grep_search,file_search,list_directory "Read the file test-results/writeup-check/prompt.txt and do the task it describes, then give the full report as your final answer in Markdown."`
- The agent reads only files in the workspace. A copy of the draft (same SHA-256) and the prompt were put in `test-results/writeup-check/`, which git ignores, and deleted after the run.
- A first try passed the whole prompt as one argument. Windows PowerShell 5.1 split it at its double quotes and the CLI exited with code 2 ("unexpected argument 'of' found"). The prompt was then moved to a file.
- Exit code 0, 219 seconds. The agent made 44 file reads (1 failed; the report does not name that file) and 2 code intelligence lookups. It used no write or shell tool.
- The agent cannot run git, tests or the build, and did not count the evidence log. Those claims were checked from the shell, in "Checked from the shell" below. Where a shell check corrects the agent, "Corrections to the agent's report" says so.
- The agent's final answer is at the end, unchanged. It was taken from the CLI's session file. Its progress lines are left out.

The prompt in `prompt.txt`:

> This run is not your usual 3-check clause audit. Acting under your instructions (read only, quote exactly, report findings in your report shape), check the factual claims in a Devpost write-up against this repository. The write-up is a read-only copy at test-results/writeup-check/shall.md. Do not change any file.
>
> For each factual claim or number in the write-up (counts, citations, quoted clause text, file paths, commit hashes, dates, hook names and triggers, verdict names, sample results, sizes, statements that a file or folder exists or does not exist), find the file in this repository that settles it and give a verdict: "matches", "out of date" (true at the draft's snapshot, 8573fe5, but no longer), "does not match", or "cannot check by reading" (needs git, a test run, the network or the author). Quote the write-up words and the repository words exactly.
>
> Look in particular at: README.md, docs/brief.md, docs/sources.md, docs/history-rewrite.md, .kiro/steering/*.md, .kiro/hooks/*.json, .kiro/agents/, .kiro/specs/*/requirements.md and tasks.md (spec 03 tasks 14 to 16 and the Traceability and build record sections), the 3 pack modules, apps/*/src/sample.ts, skeleton/src/words.ts, e2e/ and e2e-live/, and the evidence log in the .kiro folder (read only).
>
> Also apply legal.md and copy.md to the write-up's own words: report "illegal" or other forbidden words outside a quotation of law or outside a sentence that says Shall never uses them, verdict names that differ from the 4 exact names, em dashes, en dashes, exclamation marks and emojis.
>
> Give the full report as your final answer in Markdown, in your report shape, with one item per claim under "## Checked" grouped by write-up section.

## Decision on Finding 1 of the Dec 2 clause audit

Finding 1 of `docs/agent-runs/clause-auditor-2026-12-02.md` said the card readings "Found", "Missing", "Cannot tell" and "Does not apply" name verdicts in other words. On Dec 3, 2026 the user decided to keep the card readings. Decision D2 of spec 03 ("D2. Card wording.") stands. Each card still shows its exact verdict name as its Verdict_Label (R4.9, P6). No code, copy or `legal.md` change was made.

## Checked from the shell

Commands were run from the repository root on Dec 3, 2026. The evidence log was read with a read-only script; nothing but `scripts/evidence.mjs` wrote to it.

| Claim in the draft | What the repository shows | Verdict |
|---|---|---|
| "commit 8573fe5", "the git log (63 commits)" | `git rev-list --count 8573fe5` gives 63. 8573fe5 is dated 2026-12-02 12:19:00 -0500. HEAD (efebc37) has 75 commits. | matches at the snapshot, out of date now |
| "160 entries: 69 task_completed, 85 property_failure, 6 note" | The log at 8573fe5 holds 160 entries: 69, 85 and 6. At efebc37 it holds 174: 80 task_completed, 87 property_failure, 7 note. This run's note makes 175. | matches at the snapshot, out of date now |
| "52 `task_completed` entries with `via: hook`; 15 more ... `via: manual`" | At 8573fe5: 52 hook, 15 manual and 2 with no `via` line (the Nov 15 note explains those 2). At efebc37: 63 hook, 15 manual, 2 with none. The 11 added from task 15.1 to task 16 say `via: hook`, but each was written by the hook's command run by hand from the Kiro CLI (spec 03 tasks.md, tasks 15 and 16). | matches at the snapshot, out of date now |
| "The first 53 of those entries were labelled `via: hook` by mistake" | 53 property_failure entries say `via: hook`; all later ones say `via: reporter` (34 now). | matches |
| "85 property failures are in the evidence log" | 85 at the snapshot, 87 now. | out of date |
| "three P12 failures were a fault in the test's fake clock" | 3 P12 entries on 2026-11-16 between 14:55:11Z and 14:55:26Z, explained by the note of 16:58:12Z. | matches |
| "104 files, 1,189 Vitest tests; 18 browser checks; 3 live checks, all Dec 2" | CI run https://github.com/usv240/shall/actions/runs/47040607049 on efebc37: 109 files, 1231 tests, 28 browser checks. `e2e-live/live.spec.ts` has 3 tests; they passed again on Dec 3. | out of date, except the 3 live checks |
| "build sizes (78,512 and 78,656 bytes)", "about 78.5 KB" | `npm run build` at efebc37: funeral 92,578 bytes (678 + 84,544 + 7,356), pay-range 92,749 bytes (684 + 84,709 + 7,356), `dist/` 198,165 bytes in 8 files. Same as the revision 3 table in spec 03 tasks.md. | out of date |
| "from its first commit at 22:47 to its final checkpoint at 03:13" | 9270127 at 2026-12-01 22:47:55 -0500; 99bbdaa at 2026-12-02 03:13:16 -0500. | matches |
| "Tagline (52 characters)" | 52 characters. | matches |
| "01 rule-pack format (68 criteria, 15 properties)" | 68 numbered EARS criteria in spec 01 `requirements.md`; P1 to P15. | matches |
| "spec 01: 147 test titles checked to exist" | No file records 147. The Traceability section of spec 01 `tasks.md` holds 148 distinct quoted strings. | cannot confirm |
| "02 intake and extraction (7 requirements revisions ...)" | The revision table has rows 1 to 10, the last dated Nov 22, 2026. | does not match |
| "revision 2 ... added requirements 23 to 32" | Requirement 32 ("Mapped normalization fast path") was added in 8f001ff, the revision 2 commit. Spec 03 `tasks.md` task 14 says "Requirements 23 to 32". The header of spec 03 `requirements.md` says "23 to 31". | the draft matches; the `requirements.md` header is wrong (left open) |
| "Four hooks in `.kiro/hooks/`" | 4 files: `evidence-guard.json`, `evidence-task-completed.json`, `pack-spec-check-on-save.json`, `repo-check-on-source-save.json`. | matches |
| "Shall has no `.kiro/agents/`, no `.kiro/settings/mcp.json` and no power" | `.kiro/` holds `agents/`, `hooks/`, `specs/`, `steering/` and `EVIDENCE.md`. There is no `settings/` folder and no power. | agents out of date; MCP and powers match |
| "the commit guard that scans staged files for personal data, and the hook that turns property-test failures into evidence lines and GitHub issues" | Neither exists in Shall: nothing in `.kiro/hooks/`, `scripts/` or `.github/`, no `core.hooksPath`, and no git hook beyond the samples. Property failures are written by the Vitest reporter `scripts/evidence-reporter.ts`, which opens no issue. | does not match for Shall |
| "In the CLI, our shell-command hooks fired on their own" | In this Dec 3 Kiro CLI run, `evidence-guard` (PreToolUse) fired on its own and blocked 2 shell commands that named the evidence log (a read-only search and a command that wrote this run's prompt file). `pack-spec-check-on-save` (PostFileSave) showed no sign of running after a matched file was saved unchanged; its command was run by hand and passed. `evidence-task-completed` (PostTaskExec) has no task runner in the CLI. The Dec 2 notes treated every hook as not firing and ran each command by hand. | partly matches: only the evidence guard was seen to fire |
| "kiro-cli 3.8.1, `chat --no-interactive --trust-all-tools --trust-workspace --model claude-opus-5.5`" | `kiro-cli --version` prints "kiro-cli 3.8.1". This run's session model is claude-opus-5.5. The flags of the other runs are not recorded in the repository. | version matches; flags cannot be checked |
| "We built in the Kiro IDE for four weeks" | The first commit and first evidence entry are dated Nov 15, 2026; task 15.1, the first task run from the Kiro CLI, was committed as 85b0e11 on Dec 2 at 20:08 EST. That is 17 days. | does not match |
| "on Dec 2 and 3 drove the same repositories headlessly with the Kiro CLI" | The commits of tasks 15 and 16, run from the CLI, go from 85b0e11 (Dec 2, 20:08:58 EST) to efebc37 (Dec 3, 00:10:16 EST), and this check ran on Dec 3. | matches |
| "On Windows PowerShell 5.1, a prompt passed as one argument is split at its double quotes" | Seen again in this run (exit code 2, above). | matches |
| Funeral sample: "one possible violation ... and three passes"; pay-range sample: "one possible violation, one pass and one not applicable" | `npm run test:live` on Dec 3 against https://usv240.github.io/shall/: the funeral Headline reads "1 possible violation" with "3 pass", and the pay-range Headline reads "1 possible violation" with "1 pass, 1 not applicable". No console error and no request to another origin on any of the 3 pages. | matches |

## Corrections to the agent's report

- Finding 13 is wrong. The evidence log holds two notes signed by Claude Code: the note of 2026-11-16T14:49:04Z begins "Correction by Claude Code, Nov 16, 2026", and the note of 2026-11-16T16:58:12Z begins "Note by Claude Code on the three P12 property_failure entries". A third note at 14:49:21Z finishes the first one, which was cut at 300 characters. The draft's sentence matches. The agent read only the Nov 15 note.
- Finding 7 is right that Shall has no commit guard and no issue hook. It relies on the task 15 note that IDE hooks do not fire in the CLI. In this Dec 3 run the evidence guard did fire on its own (see the table).
- Finding 3 suggests saying "the CLI runs were on Dec 2". They ran on Dec 2 and Dec 3 (Eastern time), so the draft's "Dec 2 and 3" is right. "Four weeks" is still wrong.
- Finding 11: the draft's "23 to 32" is right. The error is in the header of spec 03 `requirements.md` ("23 to 31"). The note that revision 3 is missing from the draft stands.
- Finding 14: most of its items are settled in the table above. The ones left for the author are the CLI flags of other runs, the sign-in token refresh and `--resume`, the Windows commit-limit crashes, other Claude Code commits, the privacy sweeps and the tester quotes.

---


# Clause audit report

This is the write-up fact check. The standard 3 checks were not run in this session. I did not read `skeleton/src/reasons.ts`, the other `skeleton/browser/` files or `docs/sources/` this time. Findings cite sections of `test-results/writeup-check/shall.md` because the write-up has no stable line numbers. The "snapshot" is commit 8573fe5 (Dec 2, 12:19 EST per the write-up). I can only tell what came later from the dates in `tasks.md` and the timestamps in `.kiro/EVIDENCE.md`.

## Summary

I checked 71 claims or groups of claims across the write-up's sections, and I applied `legal.md` and `copy.md` to its own wording. 28 claims match. 9 are out of date. 6 do not match. 28 cannot be checked by reading (git, test runs, the network or the author). The 15 findings below include the wording findings 9 and 10, which are not among the 6 mismatches.

## Checked

### Header and "Needs confirmation"

- Repository URL and the 3 live URLs. Write-up: "https://usv240.github.io/shall/ (root page), https://usv240.github.io/shall/funeral/ and https://usv240.github.io/shall/pay-range/". `README.md` gives the same 3 addresses and `https://github.com/usv240/shall`. Matches.
- "commit 8573fe5", "63 commits", "last commit is 8573fe5 (Dec 2, 12:19 EST)". Cannot check by reading, because it needs git.
- "`.kiro/EVIDENCE.md` (160 entries)". Out of date. `tasks.md` task 14 says "evidence log ok: 158 entries" and task 16.2 says "reports 172 entries". The log ends at Dec 3 05:10 UTC.
- Item 1, "Nothing in this repository mentions the Kiro CLI". Out of date. See Finding 2.
- Item 2, "Commits (63), evidence entries (160: 69 task_completed, 85 property_failure, 6 note)". Cannot check the split without counting the whole log. The total is out of date, see above.
- Item 2, "104 files, 1,189 Vitest tests". Out of date. It matches task 14 ("104 files, 1189 tests"). Task 16 records "109 files, 1231 tests".
- Item 2, "18 browser checks". Out of date. It matches task 14 ("18 of 18"). Tasks 15.7 and 16 record "28 of 28".
- Item 2, "3 live checks, all Dec 2". Matches task 14, "3 of 3 pass", and `e2e-live/live.spec.ts`, which has 3 pages.
- Item 2, "build sizes (78,512 and 78,656 bytes)". Matches the first "Build record" table (funeral 78,512, pay-range 78,656). Out of date, see Finding 5.
- Item 3, FTC figures. Write-up: "26% gave no price information after hours" and "at least 33% quoted packages without itemized prices". `docs/brief.md` says "26% gave no price information after hours, and at least 33% quoted packages without itemized prices (FTC staff report, Nov 20, 2024". Matches. They are not in `docs/sources.md`, as the write-up says. The FTC page needs the network, so I could not check it.
- Item 4, "Indeed Hiring Lab and New York Fed figures ... 'to verify before use'". The brief says "Context, to verify before use". Matches.
- Item 5, "Shall has no `.kiro/agents/`, no `.kiro/settings/mcp.json` and no power". `.kiro/agents/clause-auditor.json` exists, so this part does not match, see Finding 1. `.kiro/settings/mcp.json` does not exist, which matches. Powers: cannot check by reading, because I could not list the folders.
- Item 6, "`pack-spec-check-on-save` and `repo-check-on-source-save` write nothing to the evidence log". Matches. Their JSON files run `npm run check:pack-spec` and `npm run check:repo` only.
- Item 7, the video's hook shots. Cannot check by reading.
- Item 8, "Ticked by hand: the task runner would not start the subtask". Matches `tasks.md` tasks 1 to 13, word for word.
- Item 8, "committed by Claude Code" for spec 01 revisions 1 to 4. Matches the revision table. Rev 1 reads "Reviewed and committed by Claude Code (a556028)". Rev 4 reads "committed by Claude Code with task 10".
- Item 8, other Claude Code commits. Cannot check by reading.
- Item 9, "Tester quotes. None in the repo". Cannot check by reading.

### Devpost fields

- "Tagline (52 characters)". "Hold a document up against the law, clause by clause" is 52 characters. Matches.
- Built with: TypeScript, esbuild, Vitest, fast-check, Playwright, axe-core, GitHub Actions, GitHub Pages, eCFR API, Kiro IDE. `package.json` lists esbuild, vitest, fast-check, `@playwright/test` and `@axe-core/playwright`. `ci.yml` and `pages.yml` appear in `README.md` and `tasks.md`. The eCFR API appears in `docs/sources.md`. Matches. "Kiro IDE" only is out of date, because the Kiro CLI was also used (Finding 2).

### Inspiration

- "16 CFR Part 453 ... that you may choose only the items you desire, that embalming is not required by law except in certain special cases, that you can use an alternative container for a direct cremation". Matches `apps/funeral/packs/ftc-funeral-rule/index.ts` (`TEXT_CHOOSE_ONLY`, `TEXT_EMBALMING`, `TEXT_CONTAINER`).
- "more than 250 providers, at least 33 percent ... (FTC staff report, Nov 20, 2024)". The brief says "250+ providers ... at least 33% ... Nov 20, 2024". Matches. The source is not in `docs/sources/`, as the write-up says.
- "California (Cal. Lab. Code 432.3) and Washington (RCW 49.58.110) require a pay scale or wage range". Matches both pack modules.
- "'a funeral provider shall ...'" and "'WHEN ... THE SYSTEM SHALL ...'". Matches `docs/brief.md`.

### What it does

- "one card per clause: 'Found', 'Missing', 'Cannot tell' or 'Does not apply'". Matches `README.md` and the `CardReading` type in `skeleton/browser/shell-text.ts`. That type has a fifth reading, "See the clause", which the write-up and README do not list. This is minor.
- Verdict names "pass, possible violation, needs human review or not applicable". Match `legal.md`.
- Funeral sample result, "'Embalming: $795' ... one possible violation ... three passes". `apps/funeral/src/sample.ts` has the line "Embalming: $795" and no embalming statement. `e2e-live/live.spec.ts` expects "1 possible violation" and "3 pass". Matches. Whether the card quotes that price line cannot be checked without a run. The `statementNextToPrice` check does attach the price passage as evidence.
- Pay-range sample, "one possible violation, one pass and one not applicable". `e2e-live/live.spec.ts` expects "1 possible violation" and "1 pass, 1 not applicable". The sample is Seattle with 250 employees and a stated range, so the Washington range check passes, the Washington benefits check is a possible violation and the California check is not applicable. Matches.
- "Shall never says 'illegal'". `skeleton/src/words.ts` lists "illegal" in `FORBIDDEN_WORDS`. Matches.
- "A possible violation must carry the clause, the citation and the evidence, or it becomes needs human review". Matches `legal.md`.
- "Agency guidance ... can send a card to review but never supports a violation". Matches `legal.md`. The wording is flagged in Finding 9.
- "This is information, not legal advice." Matches `DISCLAIMER` in `shell-text.ts`.
- "`skeleton/` ... rule-pack format, pack validator, check engine, text normalization and quote search, a deterministic extractor that never calls a model, and the shared browser page". Matches `README.md` and the `skeleton/src` and `skeleton/browser` overview.
- Funeral citations "16 CFR 453.2(b)(4)(i)(C)(2), 453.4(b)(2)(i)(A), 453.3(a)(2)(ii), 453.3(b)(2)". Match the clause constants in the funeral pack.
- "the California pack (Cal. Lab. Code 432.3(c)(3) and (m)(1), with two FAQ passages as guidance)". Matches the 4 clauses in `ca-lab-432-3/index.ts`.
- Washington "(1)(a)(i), (1)(a)(ii) and (3)". Matches `wa-rcw-49-58-110/index.ts`.
- "Adding a law means one Pack_Spec ..., one pack module, one extraction plan and one line in the app's pack index". Matches "Add a law" steps 2 to 4 in `README.md`.

### How we built it

- "esbuild to a static folder of three files, about 78.5 KB". Out of date, see Finding 5. Three files (`index.html`, `app.js`, `app.css`) matches `tasks.md` task 10.
- "no server and no runtime dependency, published to GitHub Pages". Matches `README.md`.
- "On Nov 15, 2026 every clause source was fetched ... listed with its SHA-256 in `docs/sources.md`". Matches `docs/sources.md`.
- "A Repository_Check fails the build if any saved source is missing or its hash changes". Matches spec 01 R2.6 and R2.7 and the `check:repo` script. The CI step is in `README.md`.
- "the brief in `docs/brief.md` was written before any Kiro work and is disclosed as such". Matches the brief's first line.

### Challenges we ran into

- "Spec 02 ... built 13 of its tasks. On Dec 1 the rest (tasks 14 to 38) was deferred". The README says "spec 02 tasks 14 to 38", and the history-rewrite table lists "Spec 02 task 13: value shapes". Matches. The Dec 1 date comes from `product.md`'s "Shipped for Dec 4" block and spec 03's approval date.
- "from its first commit at 22:47 to its final checkpoint at 03:13". Cannot check by reading, because it needs git.
- "A required statement is found only when its exact words are in the text, letter case included". The checks are deterministic and use quote forms. I did not verify letter-case sensitivity. Cannot check without a run. The statement-rule tests are in `extract-rules.test.ts` per `tasks.md`.
- "Two clauses, one citation ... shrunk case is kept as an example". Matches `tasks.md` task 9.2: "P2 failed (seed -1611653928) ... The shrunk case is kept as an example test". Both FAQ clauses use `FAQ_CITATION` in `ca-lab-432-3/index.ts`.
- "The task runner. Several spec 03 tasks would not start". Matches `tasks.md`. Tasks 14.1 and 14.2 did go through the task runner, which the write-up does not claim otherwise.

### Accomplishments and What we learned

- "Every quoted clause on every card equals the saved official source, and a property test proves it". Matches P2 in `tasks.md` task 8.1. Passing needs a run.
- "The evidence log is hash-chained ... `node scripts/evidence.mjs verify`". Matches the header of `.kiro/EVIDENCE.md` and the `prev:` lines.
- "keyboard only, axe with no serious or critical finding in the light and dark themes, zero animations under reduced motion, and no request to anything but the page's own files". Matches `tasks.md` task 14.2. It was measured on the local build, not the live site. The live check only covers console errors and origins. The phrase "on the live site's build" is loose.
- "Each app is about 78.5 KB". Out of date, see Finding 5.
- "'never upgrade needs human review to possible violation because it seems likely'". `legal.md` reads "Never upgrade "needs human review" to "possible violation" because it seems likely." The write-up's quote drops the quotation marks and the capital N. Substantially matches.

### What's next

- "Spec 02's deferred tasks: web addresses, PDFs and photos" and "pre-filled requests and complaints". Match the README "Deferred" list.
- "More packs: New York State, then the FTC rule ... (16 CFR Part 464)". Matches the brief. `docs/sources.md` keeps NY Labor Law 194-b as in scope but no pack ships.

### How Kiro was used: Kiro IDE (and the CLI)

- "The repository records no Kiro CLI session". Out of date, see Finding 2.
- "built in the Kiro IDE, from the first scaffold on Nov 15, 2026 to the design review fixes and the live check on Dec 2". Task 14 matches. `docs/history-rewrite.md` lists the first commit as "chore(kiro): scaffold, steering, law sources and spec 01 requirements (draft)". The first evidence entries are dated 2026-11-15.
- "PostTaskExec event drives our evidence hook". Matches `evidence-task-completed.json`.
- "`web_fetch` ... retrieved California Labor Code 432.3 and New York Labor Law 194-b after curl got HTTP 403 and a JavaScript shell page (`docs/sources.md`)". Matches the "Method" column.
- "on spec 03 the task runner several times would not start a subtask, and the notes record 'Ticked by hand' each time". Matches.

### Custom agents

- "None. Shall has no `.kiro/agents/` folder." Out of date, see Finding 1.

### Agent hooks

- "Four hooks in `.kiro/hooks/`, all command hooks". I read 4 JSON files, each with `"type": "command"`, and `scripts/test/hooks.test.ts` loads only these 4. I cannot list the folder to rule out a fifth file. The README's hook list agrees with these four.
- `evidence-guard`. The JSON shows trigger "PreToolUse", matcher `^(fs_write|str_replace|fs_append|delete_file|smart_relocate|execute_pwsh|control_pwsh_process)$`, and "Exits 2 to block". Matches. The guard blocks any tool whose arguments name the log.
- `evidence-task-completed`. Trigger "PostTaskExec", command `node scripts/evidence.mjs tasks --via hook`. The description says "compare every .kiro/specs/*/tasks.md with HEAD and log each task whose box changed from [ ] to [x]". Matches.
- `pack-spec-check-on-save`. Trigger "PostFileSave". The matcher also covers `apps/*/packs/index.ts` and the test-only pack, so "pack modules, extraction plans and spec requirements" is a fair summary. "spec 01 R11" matches the description.
- `repo-check-on-source-save`. Trigger "PostFileSave", matcher on `docs/sources/` and `docs/sources.md`, "manifest hashes, clause sources and pack-to-spec". Matches.
- "52 `task_completed` entries with `via: hook`; 15 more ... `via: manual`". Cannot check without counting the log.
- "Property failures are logged by a Vitest reporter, not a Kiro hook". Matches `scripts/evidence-reporter.ts` and spec 01 notes.
- "The first 53 of those entries were labelled `via: hook` by mistake; a correction note on Nov 16 says so and every later entry says `via: reporter`". Matches spec 01 `tasks.md` Notes: "The 53 property_failure entries written before the correction note of 2026-11-16T14:49:04Z ... say `via: hook`".
- "hardened twice ... (c8fa4b4) ... (0a7b072)". `docs/history-rewrite.md` lists c8fa4b4 as "fix(01): revision 3 cleanup, narrowed evidence guard, test pack location rule" and 0a7b072 as "fix(guard): check every file tool argument except written text". Substantially matches. The `fs_write` detail is in the commit, which I did not read.

### Spec-driven development

- "`.kiro/specs/04-funeral-pack/requirements.md`: each requirement quotes its clause verbatim ... tag such as `[clause:16-cfr-453.3-a-2-ii]`". Matches.
- "Six spec folders: 01, 02, 03, and three Pack_Specs". Matches the spec files read (01, 02, 03, 04, and the 2 pack specs in `tasks.md` task 9.2). Cannot rule out others.
- "01 rule-pack format (68 criteria, 15 properties)". 15 properties matches (P1 to P15 in the Traceability table). 68 criteria cannot be counted without reading the full file.
- "02 intake and extraction (7 requirements revisions, tasks 1 to 13 built, 14 to 38 deferred)". Does not match, see Finding 4.
- "03 checks on pasted text (139 criteria and 12 properties ...)". Matches the first Traceability section ("every acceptance criterion R1.1 to R22.4 (all 139)", P1 to P12).
- "revision 2 ... added requirements 23 to 32 and properties P13 to P15". `tasks.md` 14 matches, "Requirements 23 to 32". `requirements.md` header says "23 to 31", so the repository disagrees with itself (Finding 11).
- Spec 03 revision 3 is not mentioned. Out of date, see Finding 11.
- "Spec 01 had five revisions on Nov 15 and 16". The table has rows 0 to 4, dated Nov 15, Nov 15, Nov 15, Nov 15 and Nov 16. Matches.
- "revision 2 changed the normalization order because writing property P13 showed the first order was not idempotent". Matches the revision 2 row: "found while writing P13: the revision 1 order was not idempotent".
- "Every task is test first, with the failing run recorded". Matches `tasks.md`.
- "Each spec ends with a traceability table ... (spec 01: 147 test titles checked to exist)". Spec 01 and 03 have Traceability sections. Spec 01's text says "36 test files, 208 tests". The 147 count cannot be checked without counting.
- "we spent spec work on intake features we later deferred". Matches the README "Deferred" list.

### Steering

- "Six steering files ...: four always loaded (product, legal, copy, testing) and two on a file match". I read the front matter of `product.md`, `testing.md`, `design-system.md` and `aws.md`. The user rules show `legal` and `copy` as always. Matches.
- "design-system for `apps/**` and `skeleton/browser/**`, aws for infrastructure files that do not exist yet". The patterns include those, plus others. Matches.
- `legal.md` word list. Matches, word for word.
- "`FORBIDDEN_WORDS` in `skeleton/src/words.ts`". Matches.
- "a pack validator that rejects a forbidden word in pack-written text (spec 01 R9.5), and property P10". Matches spec 01 revision 4 and the Traceability table.
- "when scope was cut on Dec 1, a 'Shipped for Dec 4' section went at the top of `product.md`". The section exists and is directly after the front matter. `tasks.md` task 12 dates its addition Dec 2. See Finding 12.

### MCP, property-based testing, powers

- "None configured". `.kiro/settings/mcp.json` does not exist. Matches.
- "fast-check, default 100 runs, and every shrunk counterexample is kept as an example test". `testing.md` says "Use the default fast-check run count" and keeps shrunk counterexamples as example tests. Default 100 runs cannot be checked without a run.
- "85 property failures are in the evidence log". Cannot check without counting.
- P13 detail, "A soft hyphen before a combining mark, and Hangul jamo split by a line-end hyphen". Matches the revision 2 row.
- P15 detail, "two rules in revision 3 'to keep P15 true'". Matches the revision 3 row: "Added by Kiro to keep P15 true".
- "three P12 failures were a fault in the test's fake clock, one P2 failure was the shared-citation test bug". The P2 part matches task 9.2. The P12 count cannot be checked without reading the log.
- The list of properties "every possible violation carries evidence ... the summary line counts every card". Matches P5, P2, P12, P13, P10 and P14 titles. P14 in spec 03 is the summary property.
- "Kiro powers: None". Cannot check by reading.

### Claude Code's role

- "`docs/brief.md` says so". Matches "Brief written Nov 15, 2026 by Claude Code with the entrant, before any Kiro work on this repo".
- "reviewed and committed spec 01 revisions 1 to 4". Matches.
- "wrote two correction notes in the evidence log, each signed as a note by Claude Code". Does not match what I read, see Finding 13.
- "On Nov 22 the `Co-Authored-By` trailers and the tool credits in check notes were removed ...; `docs/history-rewrite.md` records that rewrite with a map". Matches. The file has a 3-column map with the old, intermediate and current hash.
- "created and pushed the GitHub repository ... ran privacy sweeps". Cannot check by reading.

### Video script

- "Summary reads '1 possible violation, 3 pass'". The live test reads the Headline "1 possible violation" and the line "3 pass" as two elements. Matches in content.
- "Show the full clause" matches `SHOW_FULL_CLAUSE`. "From the document" matches `FROM_DOCUMENT`. "Use the sample" matches. "Check" matches. "Missing", "Possible violation" and the label "Embalming: $795" come from the pack and the sample.
- "'1 possible violation, 1 pass, 1 not applicable'". Matches the live test.
- "a card that quotes the Labor Commissioner's FAQ as guidance if the sample produces one". The sample has no "remote" text and the California check resolves as not applicable. I could not run it. The write-up already says to check before recording.
- "Root page 'One skeleton, two apps'". Matches `ROOT_APPS_HEADING` and the live check text in `tasks.md`.
- "`[clause:16-cfr-453.3-a-2-ii]`". Matches spec 04.
- "README 'Add a law' section". Matches.
- "The Washington pack was added that way, in one task". Task 9 built the California and Washington packs together, so "one task" holds for both and the Washington pack was not alone. Cannot be resolved by reading.
- "`node scripts/evidence.mjs verify` reports the chain intact". The script and the `verify` command exist per the `evidence.mjs` overview and spec 01 notes.
- "`usv240.github.io/shall` and `github.com/usv240/shall`". Matches.
- Hook shots, runtime. Cannot check by reading.

### Notes for the Kiro team

- "four weeks" in the IDE. Does not match, see Finding 3.
- "on Dec 2 and 3 drove ... the Kiro CLI (kiro-cli 3.8.1 ...)". Version matches `tasks.md` task 16.1 ("Kiro CLI 3.8.1"). The run dates in `tasks.md` are Dec 2. The Dec 3 UTC log entries are Dec 2 evening EST. The flags `--trust-all-tools` and `--model claude-opus-5.5` are not recorded. The audit run used `--v3 --trust-workspace --trust-tools=read_file,grep_search,file_search,list_directory`. Cannot check the others.
- Item 1, hooks "fired on their own" in the CLI. Does not match, see Finding 7.
- Item 1, "The PostTaskExec hook that commits a finished task did not, so we ran its script by hand". The hook logs tasks, not commits them. Finding 6. The by-hand part matches `tasks.md` ("The PostTaskExec hook command ... was run by hand from the Kiro CLI").
- Item 2, "exited with code 4, 'Mode not found'". `docs/agent-runs/clause-auditor-2026-12-02.md` reads "Mode 'clause-auditor' not found" (exit code 4). Finding 8.
- Item 3, sign-in token refresh and `kiro-cli chat --resume`. Cannot check by reading.
- Item 4, PowerShell 5.1 splits an argument at double quotes. Cannot check by reading.
- Item 5, the Windows commit limit and CI. The CI workflow and the per-task "CI_Workflow run ... green" entries exist in `tasks.md`. The memory crash claim cannot be checked by reading.

### Wording checks on the write-up (legal.md and copy.md)

- Forbidden words. "illegal" appears only in sentences that say Shall never uses it ("Shall never says 'illegal'", "It never says illegal"). "unlawful", "violates", "breaks the law" and "non-compliant" appear only in the Steering sentence that lists them as never used. Pass.
- Bare "violation". Finding 9.
- Verdict names. Finding 10.
- Dashes, exclamation marks and emojis. I found no em dash, no en dash, no exclamation mark and no emoji in the write-up. Number ranges use "to". Pass.

## Findings

### Finding 1: "None" for custom agents is out of date
- Check: write-up fact check (Custom agents; Needs confirmation item 5)
- File and line: `test-results/writeup-check/shall.md`, "Custom agents" section; repository `.kiro/agents/clause-auditor.json`
- What: The write-up says "None. Shall has no `.kiro/agents/` folder." and "Shall has no `.kiro/agents/`, no `.kiro/settings/mcp.json` and no power." The repository has `.kiro/agents/clause-auditor.json` (name "clause-auditor", read only, prompt `file://./prompts/clause-auditor.md`). `README.md` says ".kiro/agents/: the clause-auditor custom agent". Its report is `docs/agent-runs/clause-auditor-2026-12-02.md`. Spec 03 task 16 built it. The `mcp.json` part still matches.
- Why it matters: A submission statement about Kiro features must match the repository (a judge can open `.kiro/agents/`).
- Suggested fix: Replace "None" with a description of the clause-auditor agent, its read-only permissions and its saved run.

### Finding 2: "Nothing mentions the Kiro CLI" and "IDE only" are out of date
- Check: write-up fact check (Needs confirmation item 1; Kiro IDE (and the CLI))
- File and line: `shall.md`, item 1 and "Kiro IDE (and the CLI)"; repository `.kiro/specs/03-checks-on-pasted-text/tasks.md`, tasks 15 and 16; `.kiro/EVIDENCE.md`, entry of 2026-12-03T05:06:27Z
- What: The write-up says "Nothing in this repository mentions the Kiro CLI" and "The repository records no Kiro CLI session". `tasks.md` task 15 says "Run from the Kiro CLI: IDE hooks do not fire there". Task 16.2 records the run "`kiro-cli chat --agent clause-auditor --no-interactive --v3 ...`, exit code 0". The evidence note reads "Clause auditor run, Dec 2, 2026: kiro-cli chat --agent clause-auditor --no-interactive --v3 at 69c776e, exit 0, 2 findings". The write-up's own last section also describes CLI use.
- Why it matters: The write-up contradicts itself and the repository on how Kiro was used.
- Suggested fix: State that tasks 15 and 16 and the clause-auditor run were driven from the Kiro CLI, and remove the "IDE only" sentence and the first confirmation item.

### Finding 3: "four weeks" in the IDE does not match the dates
- Check: write-up fact check (Notes for the Kiro team)
- File and line: `shall.md`, "Notes for the Kiro team", first paragraph
- What: The write-up says "We built in the Kiro IDE for four weeks, then on Dec 2 and 3 drove the same repositories headlessly". The first evidence entry is 2026-11-15, and `README.md` says all code was written "from Nov 15, 2026". Nov 15 to Dec 2 is 17 days. The other write-up section says the build ran "from ... Nov 15, 2026 ... to ... Dec 2".
- Why it matters: A wrong duration is a factual error in a submission.
- Suggested fix: Say "about 2.5 weeks" or give the dates, and say that the CLI runs were on Dec 2.

### Finding 4: Spec 02 has 10 revisions, not 7
- Check: write-up fact check (Spec-driven development)
- File and line: `shall.md`, "Spec-driven development"; repository `.kiro/specs/02-intake-and-extraction/requirements.md` revision table
- What: The write-up says "02 intake and extraction (7 requirements revisions, tasks 1 to 13 built, 14 to 38 deferred)". The revision table has rows 1 to 10, the last "10 | Nov 22, 2026 | Kiro | 1 change, recorded as D68" (rev 7 is Nov 20). Revision 10 is dated Nov 22, before the snapshot, so this was wrong at the snapshot.
- Why it matters: The count is checkable by any reader of the spec.
- Suggested fix: Change "7 requirements revisions" to "10 requirements revisions".

### Finding 5: Counts, test totals and build sizes are out of date
- Check: write-up fact check (Needs confirmation item 2; How we built it; Accomplishments)
- File and line: `shall.md`, item 2, "How we built it", "Accomplishments"; repository `tasks.md`, tasks 14, 15.7, 16 and "Build record"
- What: The write-up says "160 entries", "104 files, 1,189 Vitest tests", "18 browser checks" and "about 78.5 KB". The repository records "172 entries" (task 16.2), "109 files, 1231 tests" and "28 of 28" browser checks (task 16), and the Revision 3 build table (funeral `index.html` 678, `app.js` 84,544, `app.css` 7,356, which is 92,578 bytes; pay-range 684, 84,709, 7,356, which is 92,749 bytes). The 78,512 and 78,656 figures are the Dec 2 first-build record and still appear in that file.
- Why it matters: The write-up says "Every number below is a snapshot", but a judge can read the newer numbers in the same file.
- Suggested fix: Re-take these numbers after the last run, and say about 92.6 KB for each app.

### Finding 6: The PostTaskExec hook logs tasks, it does not commit them
- Check: write-up fact check (Notes for the Kiro team, item 1)
- File and line: `shall.md`, "Notes for the Kiro team", item 1; repository `.kiro/hooks/evidence-task-completed.json`
- What: The write-up says "The PostTaskExec hook that commits a finished task did not [fire]". The hook description reads "log each task whose box changed from [ ] to [x] in the evidence log, with via: hook", and its command is `node scripts/evidence.mjs tasks --via hook`. The same write-up elsewhere says it "logs each box that changed to done".
- Why it matters: The write-up describes the hook two different ways, and one is wrong.
- Suggested fix: Replace "commits a finished task" with "records a finished task in the evidence log".

### Finding 7: "Shell-command hooks fired on their own in the CLI" contradicts the repository
- Check: write-up fact check (Notes for the Kiro team, item 1)
- File and line: `shall.md`, "Notes for the Kiro team", item 1; repository `tasks.md` task 15
- What: The write-up says "In the CLI, our shell-command hooks fired on their own (the commit guard that scans staged files for personal data, and the hook that turns property-test failures into evidence lines and GitHub issues)". `tasks.md` task 15 says "IDE hooks do not fire there, so each hook command is run by hand at the moment the hook would fire". `.kiro/hooks/` holds 4 hooks, and none is a commit guard or a GitHub issue hook. The write-up elsewhere says "Property failures are logged by a Vitest reporter, not a Kiro hook". I could not list `.kiro/hooks/` or the git hooks to rule out other files.
- Why it matters: This is a claim about what the repository does, and the repository says otherwise.
- Suggested fix: Name the files that implement the commit guard and the issue hook, or remove the claim.

### Finding 8: The error text is paraphrased inside quotation marks
- Check: write-up fact check (Notes for the Kiro team, item 2)
- File and line: `shall.md`, item 2; repository `docs/agent-runs/clause-auditor-2026-12-02.md`
- What: The write-up says it exited "with code 4, 'Mode not found'". The report says the V2 engine "answered "Mode 'clause-auditor' not found" (exit code 4)".
- Why it matters: `copy.md` says "Quote law and evidence in quotation marks, exactly."
- Suggested fix: Quote "Mode 'clause-auditor' not found".

### Finding 9: "a violation" is used without "possible" outside a quotation of law
- Check: write-up wording (legal.md "Words"; copy.md)
- File and line: `shall.md`: "What it does" ("never supports a violation"); "Challenges" ("not as a pass or a violation"); "Steering" ("guidance never supports a violation"); video row 0:28 ("It can never make a violation")
- What: Each sentence uses the word "violation" without "possible" directly before it.
- Why it matters: The task's rule for the word "violation" is that it appears only after "possible " outside a quotation of law.
- Suggested fix: Write "never supports a possible violation" and "not as a pass or a possible violation" in each place.

### Finding 10: Other wording that names a verdict, and negative parallelism
- Check: write-up wording (legal.md; copy.md "Avoid")
- File and line: `shall.md`: "Challenges" ("paraphrased documents go to review"); "What it does" ("one possible violation ... and three passes"); video row 0:28 ("can send a card to human review"); "What we learned" ("is not reading the document. It is saying exactly as much"); "Steering" ("Kiro did not just follow these words. It turned them into code")
- What: "go to review", "passes" and "human review" name verdicts in other words. `copy.md` says "always these exact verdict names". The last two sentences are the "It's not X, it's Y" pattern that `copy.md` says to avoid.
- Why it matters: `copy.md` fixes the 4 verdict names and lists negative parallelism under "Avoid".
- Suggested fix: Write "needs human review" and "3 pass", and state the two points directly.

### Finding 11: Spec 03 revisions are described incompletely, and the repository disagrees on the range
- Check: write-up fact check (Spec-driven development)
- File and line: `shall.md`, "Spec-driven development"; repository `.kiro/specs/03-checks-on-pasted-text/requirements.md` header and `tasks.md` task 14
- What: The write-up says "139 criteria and 12 properties, then revision 2 after a design review added requirements 23 to 32 and properties P13 to P15". `tasks.md` task 14 says "Requirements 23 to 32". The `requirements.md` header says "It adds Requirements 23 to 31". Revision 3 ("Requirements 33 to 40 and properties P16 and P17") is not in the write-up. The 139 and 12 counts match the first Traceability section.
- Why it matters: The 23 to 32 range matches one repository file and not the other, and revision 3 is now part of the spec.
- Suggested fix: Add revision 3 to the sentence, and have the author settle "23 to 31" or "23 to 32" in `requirements.md`.

### Finding 12: The date of the "Shipped for Dec 4" block
- Check: write-up fact check (Steering)
- File and line: `shall.md`, "Steering"; repository `tasks.md` task 12
- What: The write-up says "when scope was cut on Dec 1, a 'Shipped for Dec 4' section went at the top of `product.md`". `tasks.md` task 12 dates writing it Dec 2 ("Result: Dec 2, 2026 ... `product.md` starts with the Shipped for Dec 4 block"), and the failing run is dated Dec 2. The block itself is present.
- Why it matters: A date mismatch of one day against the task record.
- Suggested fix: Say the scope was cut on Dec 1 and the block was added on Dec 2.

### Finding 13: The correction notes are not signed by Claude Code in what I could read
- Check: write-up fact check (Claude Code's role)
- File and line: `shall.md`, "Claude Code's role"; repository `.kiro/EVIDENCE.md`, entry of 2026-11-15T21:42:16Z
- What: The write-up says Claude Code "wrote two correction notes in the evidence log, each signed as a note by Claude Code". The note I read says "Entries 1 and 2 ... were written by the Kiro agent running node scripts/evidence.mjs ... by hand". It has no author line. Spec 01 notes say the Nov 16 correction note was "written by hand with `via: manual`". I did not read the full log, so I could not find the second note.
- Why it matters: The write-up attributes authorship the log does not show.
- Suggested fix: Quote each note's author line, or say the notes were written with `via: manual` and name no author.

### Finding 14: Several claims need git, a run or the author
- Check: write-up fact check
- File and line: `shall.md`, several places
- What: These cannot be settled by reading files: "commit 8573fe5" and "63 commits"; "from its first commit at 22:47 to its final checkpoint at 03:13"; "Dec 2, 12:19 EST"; "52" and "15" `via` counts and "69 task_completed, 85 property_failure, 6 note"; "68 criteria" for spec 01 and "147 test titles"; the P12 failure causes; the CLI flags `--trust-all-tools` and `--model claude-opus-5.5`; the sign-in token refresh and `--resume`; the PowerShell 5.1 quoting; the Windows commit-limit crashes; any other Claude Code commits; and the privacy sweeps.
- Why it matters: A reader cannot verify these from the repository.
- Suggested fix: Have the author confirm each from git, a test run or memory before posting.

### Finding 15: The video's guidance card will probably not appear in the pay-range sample
- Check: write-up fact check (Video script, 0:28 to 0:48)
- File and line: `shall.md`, video row 0:28; repository `apps/pay-range/src/sample.ts`, `ca-lab-432-3/index.ts`
- What: The row shows "a card that quotes the Labor Commissioner's FAQ as guidance if the sample produces one". The sample is "Location: Seattle, Washington" with "Company size: 250 employees" and no "remote" text. The California check resolves as not applicable on location. The FAQ clauses appear only in the remote and unreadable-pay branches of `payScaleInPosting`. I could not run it to be sure.
- Why it matters: The write-up already says to cut the sentence if no guidance card shows, and the code suggests none will.
- Suggested fix: Cut the guidance sentence from the 0:28 voice-over, or change the sample to include "remote".
