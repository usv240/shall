# Clause auditor run, Dec 3, 2026

- Agent: `.kiro/agents/clause-auditor.json` (prompt `.kiro/agents/prompts/clause-auditor.md`), Kiro CLI 3.8.1.
- Command, from the repository root at commit ab505f2: `kiro-cli chat --agent clause-auditor --no-interactive --v3 --trust-workspace --trust-tools=read_file,grep_search,file_search,list_directory "Read the file test-results/clause-audit-dec3/prompt.txt and do the task it describes, then give the full report as your final answer in Markdown."`
- The prompt file (in `test-results/`, which git ignores, deleted after the run) asked for the 3 usual checks and a fourth over the revision 4 copy: the Info_Texts, the Guide texts and the App Info_Terms (spec 03 Requirements 41 and 42). It is copied below.
- Exit code 0, 177 seconds. The agent made 48 file reads and 2 code intelligence lookups. It used no write or shell tool. PowerShell read the output as UTF-8, so no text was decoded back this time.
- Below is the agent's final answer, unchanged. Its progress lines are left out.
- What was done about each finding is recorded in `.kiro/specs/03-checks-on-pasted-text/tasks.md`, task 17.4.

The prompt:
> Run your clause audit on this repository now, following your instructions: Check 1, Check 2 and Check 3. Do not change any file.
>
> Then add Check 4, for the revision 4 copy of Dec 3, 2026 (spec 03 Requirements 41 and 42). Read skeleton/browser/shell-text.ts (INFO, ROOT_INFO, VERDICT_INFO, READING_INFO, REASONS_LABEL, CARD_MORE, GUIDE_HEADING, GUIDE_CLOSE, GUIDE_CLOSED, GUIDE_STEPS, ROOT_GUIDE_STEPS), skeleton/browser/info.ts, skeleton/browser/guide.ts, skeleton/browser/render.ts, skeleton/browser/root-page.ts, skeleton/browser/document-view.ts, and the infoTerms of apps/funeral/src/config.ts and apps/pay-range/src/config.ts. For each of these texts, apply legal.md and copy.md: report any forbidden word, any "violation" not directly after "possible ", any verdict named by other words, any claim about what a court or agency will decide, any paraphrase of law inside quotation marks, any em dash, en dash, exclamation mark or emoji, and any text over 29 words or over 2 sentences. Also check that each Info_Text attached to a verdict name (VERDICT_INFO) describes that verdict as legal.md defines it, and that no Info_Text states a legal rule as fact without its citation. Quote each text you report exactly, with its file and line.
>
> Do not report again the card readings "Found", "Missing", "Cannot tell" and "Does not apply": the user decided on Dec 3, 2026 to keep them (decision D2), as docs/agent-runs/clause-auditor-2026-12-02.md records.
>
> Give the full report as your final answer in Markdown, in your report shape, with Check 4 as its own part of "## Checked".

---
# Clause audit report

## Summary
I checked 11 quoted clauses in Check 1, 37 files in Check 2, 21 citations in Check 3 and 69 help texts in Check 4. I found 3 findings, all of them in Checks 3 and 4. Checks 1 and 2 have none.

## Checked

### Check 1: quoted clause text
In each item, the Pack_Spec block quote, the pack module text and the source file text are word for word equal after line breaks and space runs are folded. The module `retrievalDate` is 2026-11-15 in every case, and it matches the date in the source file name and its "Retrieved:" header. I did not recompute any SHA-256 hash.

Spec 04, source `docs/sources/16-cfr-453_2026-11-15.txt`, kind law, file name has no `guidance-` prefix:
- Requirement 1, 16 CFR 453.2(b)(4)(i)(C)(2), caption: pass. The spec and module both drop only the trailing "; and".
- Requirement 2, 16 CFR 453.4(b)(2)(i)(A), choose-only statement: pass.
- Requirement 3, 16 CFR 453.3(a)(2)(ii), embalming statement: pass.
- Requirement 4, 16 CFR 453.3(b)(2), alternative container statement: pass.

Spec 05 CA, source `docs/sources/ca-lab-432.3_2026-11-15.txt`, kind law:
- Requirement 1, Cal. Lab. Code 432.3(c)(3): pass.
- Requirement 2, Cal. Lab. Code 432.3(m)(1): pass. The spec and module omit the leading "(1) ", and the rest is an exact substring.

Spec 05 CA guidance, source `docs/sources/guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt`, kind guidance, file name starts with `guidance-`:
- `ca-dlse-faq-remote`: pass.
- `ca-dlse-faq-link`: pass.

Spec 05 WA, source `docs/sources/wa-rcw-49.58.110_2026-11-15.txt`, kind law:
- Requirement 1, RCW 49.58.110(1)(a)(i): pass. The quote ends before "; and".
- Requirement 2, RCW 49.58.110(1)(a)(ii): pass.
- Requirement 3, RCW 49.58.110(3): pass.
- The module comment "lines 13 and 23" is correct for this file.

### Check 2: verdict strings
`legal.md` and `copy.md` were read first. The files below are all passes. In them, "violation" appears only after "possible " or as an identifier, a test title or a block list. None shows "illegal", "unlawful", "violates", "breaks the law" or "non-compliant" to a person. The card readings are left out under decision D2.

- `skeleton/src/reasons.ts`: pass. `VERDICT_LINE` holds the 4 names.
- `skeleton/src/words.ts`: pass. It is a block list that no one reads on screen.
- `skeleton/browser/` (16 files): `shell-text.ts`, `cards.ts`, `render.ts`, `root-page.ts`, `document-view.ts`, `info.ts`, `guide.ts`, `help-dom.ts`, `app-config.ts`, `check-run.ts`, `dom.ts`, `index.ts`, `root-main.ts`, `toggletip.ts`, `view.ts`, `shrink-photo.ts`: pass.
  - `DISCLAIMER` is "This is information, not legal advice."
  - `buildResultsScreen` sets it, and `renderResults` shows it once. The root page shows it once.
  - The string "violation" in `app-config.ts` is a test diagnostic code, not shown to a person.
- `apps/funeral`: `packs/index.ts`, `packs/ftc-funeral-rule/index.ts`, `packs/ftc-funeral-rule/extraction-plan.ts`, `src/config.ts`, `src/sample.ts`, `src/main.ts`, `test/ftc-funeral-rule.test.ts`: pass.
- `apps/pay-range`: `packs/index.ts`, `packs/scope.ts`, `packs/ca-lab-432-3/index.ts`, `packs/ca-lab-432-3/extraction-plan.ts`, `packs/wa-rcw-49-58-110/index.ts`, `packs/wa-rcw-49-58-110/extraction-plan.ts`, `src/config.ts`, `src/sample.ts`, `src/main.ts`, `test/pack-run.ts`, `test/ca-lab-432-3.test.ts`, `test/wa-rcw-49-58-110.test.ts`: pass.
- I read the `skeleton/browser/` file list with the code map tool. It lists 16 code files, and I read all 16.

### Check 3: citations
All 4 source files exist and are listed with a SHA-256 in `docs/sources.md`. Each section number was found in its source text.
- 16 CFR 453.2(b)(4)(i)(C)(2), `16-cfr-453_2026-11-15.txt`: pass.
- 16 CFR 453.4(b)(2)(i)(A), same file: pass.
- 16 CFR 453.3(a)(2)(ii), same file: pass.
- 16 CFR 453.3(b)(2), same file: pass.
- Cal. Lab. Code 432.3(c)(3), `ca-lab-432.3_2026-11-15.txt`: pass.
- Cal. Lab. Code 432.3(m)(1), same file: pass.
- "California Labor Commissioner's Office, Pay Transparency FAQ (Aug 24, 2026)" (2 clauses), `guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt`: pass. The file is dated August 24, 2026.
- RCW 49.58.110(1)(a)(i), `wa-rcw-49.58.110_2026-11-15.txt`: pass.
- RCW 49.58.110(1)(a)(ii), same file: pass.
- RCW 49.58.110(3), same file: pass.
- README.md lines 44 to 47, 51 and 52 repeat the 9 law citations above: pass.
- README.md line 130, "Georgia v. Public.Resource.Org, 590 U.S. 255 (2020)": finding 1.
- README.md line 130, "17 U.S.C. 105": finding 1.

### Check 4: revision 4 copy of Dec 3, 2026
I read `skeleton/browser/shell-text.ts`, `info.ts`, `guide.ts`, `render.ts`, `root-page.ts`, `document-view.ts` and the `infoTerms` of both `config.ts` files. I looked for each item you listed, using the displayed text. I saw no forbidden word, no "violation" outside "possible violation", no em dash, en dash, exclamation mark or emoji, and no claim about what a court or agency will decide. No quotation marks hold a paraphrase of law. The only quoted words are "shall", "must", "i" and button names.

- `INFO` (`shell-text.ts:91` to `116`, 26 texts): pass. Every text is 2 sentences or fewer and under 30 words. `INFO.headline` uses "possible violation" correctly.
- `ROOT_INFO` (`shell-text.ts:122` to `140`, 19 texts): pass.
- `VERDICT_INFO` (`shell-text.ts:146` to `149`):
  - `possible_violation`: finding 2.
  - `needs_human_review`, `pass` and `not_applicable`: pass. Each matches `legal.md`. The not applicable text says the text shows the rule does not apply, which is the document-based case. This version asks no scope question.
- `READING_INFO` (`shell-text.ts:154` to `158`, 5 texts): pass on length and words. The readings themselves are not reported (D2).
- `REASONS_LABEL` (line 82), `CARD_MORE` (36), `GUIDE_HEADING` (162), `GUIDE_CLOSE` (163), `GUIDE_CLOSED` (164): pass.
- `GUIDE_STEPS` (167 to 169) and `ROOT_GUIDE_STEPS` (173 to 175): length and words pass. Step 3 of each is finding 3.
- `info.ts`, `guide.ts`, `render.ts`, `root-page.ts` and `document-view.ts`: pass. Their only text of their own is the label "About <term>", plus counts and "lines of its own". The rest comes from `shell-text.ts`.
- `infoTerms` in `apps/funeral/src/config.ts` and `apps/pay-range/src/config.ts` (4 texts): pass. The text for "FTC Funeral Rule" gives its citation, "16 CFR Part 453". The pay-range texts define terms and state no rule.
- `ROOT_INFO.obligation` says the words "shall" and "must" say what a business has to do. I read it as a note on how a clause is worded, not as a rule of law, so I did not report it.
- `DIAGRAM_SENTENCE` (`shell-text.ts:49`) is 30 words in 3 sentences. It is body text, not an Info_Text, and it is not in your list, so I did not report it.

## Findings
### Finding 1: README citations that no clause or source file resolves
- Check: 3
- File and line: `README.md:130`
- What: The text reads "Georgia v. Public.Resource.Org, 590 U.S. 255 (2020)" and "17 U.S.C. 105". No pack clause carries these citations, and no file in `docs/sources/` or `docs/sources.md` holds their text. This repeats finding 2 of the Dec 2 run. The README now says "they are not clauses Shall checks or shows, so they have no file in `docs/sources/`".
- Why it matters: `legal.md` says clause text comes only from files listed in `docs/sources.md`. Check 3 has no exemption for copyright notes, so the README has to carry that exemption for these to pass.
- Suggested fix: Either save and list the cited text in `docs/sources/`, or record in the audit rules that these copyright notes are outside the citation check.

### Finding 2: The possible violation Info_Text does not describe the verdict as legal.md defines it
- Check: 4
- File and line: `skeleton/browser/shell-text.ts:146`
- What: The text is "The text may not meet this rule. It is a reason to look closer, not a finding, and the card shows why." It leaves out what `legal.md` requires of this verdict: the quoted clause, the citation, and either a passage that appears verbatim in the document or a plain statement that a required item is absent. It also uses the "X, not Y" pattern that `copy.md` says to avoid.
- Why it matters: `legal.md` defines "possible violation" by its proof. `copy.md` lists negative parallelism under "Avoid".
- Suggested fix: Say what the verdict carries, for example "The card quotes the clause and its citation, then shows exact words from the document or says what is missing."

### Finding 3: Guide step 3 says every card gives proof
- Check: 4
- File and line: `skeleton/browser/shell-text.ts:169` and `skeleton/browser/shell-text.ts:175`
- What: Both steps read "How to read the result: each card gives a verdict and its proof. Press \"i\" next to any word to learn more." A needs human review card holds no evidence passage and gives only a reason. In the packs read, such a card has `evidence: []`.
- Why it matters: `legal.md` attaches proof to a possible violation. Promising it on every card is not true for needs human review cards.
- Suggested fix: Change the clause to "each card gives a verdict and the reason for it", or name which cards show exact words.
