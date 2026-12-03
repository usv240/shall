# Clause auditor run, Dec 2, 2026

- Agent: `.kiro/agents/clause-auditor.json` (prompt `.kiro/agents/prompts/clause-auditor.md`), accepted by `kiro-cli agent validate`.
- Command, from the repository root, Kiro CLI 3.8.1: `kiro-cli chat --agent clause-auditor --no-interactive --v3 --trust-workspace --trust-tools=read_file,grep_search,file_search,list_directory "Run the clause audit on this repository now, following your instructions, and give the full report as your final answer in Markdown."`
- `--v3` was added because a headless run without it starts the V2 engine, which answered "Mode 'clause-auditor' not found" (exit code 4) for this V3 agent. `--trust-tools` names read tools only.
- Exit code 0. The agent made 42 file reads, of which 1 failed; the report does not name that file. It used no write or shell tool.
- Repository at commit 69c776e.
- Below is the agent's final answer, unchanged. PowerShell had decoded the CLI's UTF-8 output as code page 437, so it was decoded back (for example the section sign and curly quotation marks). The agent's progress lines are left out.
- What was done about each finding is recorded in `.kiro/specs/03-checks-on-pasted-text/tasks.md`, task 16.2.
- Dec 3, 2026: the user decided to keep the card readings of Finding 1. Decision D2 stands. `docs/agent-runs/write-up-check-2026-12-03.md` records it too.

---
# Clause audit report

## Summary
I checked 11 quoted clauses in Check 1, 32 files in Check 2 and 22 citations in Check 3. I found 2 findings. Both are for you to rule on, because the specs treat the first as intended wording and the second is a citation that is not a rule clause.

## Checked
### Check 1: quoted clause text
In every item below, the Pack_Spec quote, the pack module `quotedText` and the source file text are word for word equal. The retrieval date is 2026-11-15 in each module. It matches the date in the file name and in the "Retrieved:" header.

One reading rule applies to the "word for word" results. The quotes contain curly quotation marks and the section sign. I compared them as the tool displayed them, so a difference invisible in that display would not show up.

Spec 04, funeral pack, source `docs/sources/16-cfr-453_2026-11-15.txt`, kind `law`, file name has no `guidance-` prefix:
- Requirement 1, 16 CFR 453.2(b)(4)(i)(C)(2), caption: pass. The module drops only the trailing "; and", and so does the spec.
- Requirement 2, 16 CFR 453.4(b)(2)(i)(A), choose-only statement: pass.
- Requirement 3, 16 CFR 453.3(a)(2)(ii), embalming statement: pass.
- Requirement 4, 16 CFR 453.3(b)(2), alternative container statement: pass.

Spec 05 CA, source `docs/sources/ca-lab-432.3_2026-11-15.txt`, kind `law`:
- Requirement 1, Cal. Lab. Code 432.3(c)(3): pass.
- Requirement 2, Cal. Lab. Code 432.3(m)(1): pass. The spec and module omit the leading "(1) " of the source line. The remaining text is an exact substring.

Spec 05 CA guidance quotes, source `docs/sources/guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt`, kind `guidance`, file name starts with `guidance-`:
- "ca-dlse-faq-remote" (the Labor Commissioner's reading on remote positions): pass.
- "ca-dlse-faq-link" (the answer that the pay scale must be in the posting itself): pass.

Spec 05 WA, source `docs/sources/wa-rcw-49.58.110_2026-11-15.txt`, kind `law`:
- Requirement 1, RCW 49.58.110(1)(a)(i): pass. The quote ends at "range", before "; and".
- Requirement 2, RCW 49.58.110(1)(a)(ii): pass.
- Requirement 3, RCW 49.58.110(3): pass.

The code comment in the WA module says the clauses sit on source "lines 13 and 23". That is correct.

### Check 2: verdict strings
Files read, with the result for each:
- `skeleton/src/reasons.ts`: pass. `VERDICT_LINE` holds exactly the 4 names. `VERDICT_LINE_CONFIRMED` ("Possible violation, based on what you confirmed") and `notApplicableBecauseYouSaid` ("Not applicable, because you said: ...") start with a verdict name and add the confirmation wording that legal.md sets out.
- `skeleton/src/words.ts`: pass. The 5 forbidden words are a block list, not text shown to a person.
- `skeleton/browser/shell-text.ts`: finding 1. `DISCLAIMER` is "This is information, not legal advice." The "violation" uses are all "possible violation", and the card readings are in finding 1.
- `skeleton/browser/cards.ts`: finding 1 (lines 60 to 65). Otherwise pass. The summary and headline lines use the lowercased `VERDICT_LINE` names. `buildResultsScreen` sets `disclaimer: DISCLAIMER`.
- `skeleton/browser/render.ts`: pass. It shows `s.disclaimer` once on the results screen.
- `skeleton/browser/root-page.ts`: pass. It shows `DISCLAIMER` once.
- `skeleton/browser/app-config.ts`, `check-run.ts`, `dom.ts`, `document-view.ts`, `index.ts`, `shrink-photo.ts`, `view.ts`: pass. They hold no verdict wording.
- `apps/funeral/packs/ftc-funeral-rule/index.ts`: pass.
- `apps/funeral/packs/ftc-funeral-rule/extraction-plan.ts`: pass.
- `apps/funeral/packs/index.ts`: pass.
- `apps/funeral/src/config.ts`, `sample.ts`, `main.ts`: pass.
- `apps/funeral/test/ftc-funeral-rule.test.ts`: pass.
- `apps/pay-range/packs/ca-lab-432-3/index.ts`: pass.
- `apps/pay-range/packs/ca-lab-432-3/extraction-plan.ts`: pass.
- `apps/pay-range/packs/wa-rcw-49-58-110/index.ts`: pass.
- `apps/pay-range/packs/wa-rcw-49-58-110/extraction-plan.ts`: pass.
- `apps/pay-range/packs/index.ts`, `scope.ts`: pass.
- `apps/pay-range/src/config.ts`, `sample.ts`, `main.ts`: pass.
- `apps/pay-range/test/pack-run.ts`, `ca-lab-432-3.test.ts`, `wa-rcw-49-58-110.test.ts`: pass.

None of these files contains "illegal", "unlawful", "violates", "breaks the law" or "non-compliant" outside a block list. None uses "violation" other than directly after "possible ".

I listed `skeleton/browser/` with the code map tool, which shows code files only. It showed 11 files and I read all 11. I could not list non-code files there. `app.css` is not in that folder.

### Check 3: citations
All 4 source files are listed with a SHA-256 in `docs/sources.md`. The citation structure resolves in the source text in every row.
- 16 CFR 453.2(b)(4)(i)(C)(2), file 16-cfr-453 txt: pass. The text has § 453.2, (b)(4), (i), (C) and (2) "A caption describing the list as a “general price list”".
- 16 CFR 453.4(b)(2)(i)(A), file 16-cfr-453 txt: pass.
- 16 CFR 453.3(a)(2)(ii), file 16-cfr-453 txt: pass.
- 16 CFR 453.3(b)(2), file 16-cfr-453 txt: pass.
- Cal. Lab. Code 432.3(c)(3), file ca-lab-432.3 txt: pass.
- Cal. Lab. Code 432.3(m)(1), file ca-lab-432.3 txt: pass.
- "California Labor Commissioner's Office, Pay Transparency FAQ (Aug 24, 2026)", used by 2 clauses, file guidance-ca-dlse FAQ txt: pass. The file is dated August 24, 2026.
- RCW 49.58.110(1)(a)(i), file wa-rcw-49.58.110 txt: pass.
- RCW 49.58.110(1)(a)(ii), file wa-rcw-49.58.110 txt: pass.
- RCW 49.58.110(3), file wa-rcw-49.58.110 txt: pass.
- README.md lines 44 to 47 and 51 to 52: the 4 CFR citations, 2 California citations and 3 Washington citations repeat the pack citations above. Pass.
- README.md line 130, "Georgia v. Public.Resource.Org, 590 U.S. 255 (2020)": finding 2.
- README.md line 130, "17 U.S.C. 105": finding 2.

## Findings
### Finding 1: Card reading words name verdicts in other words
- Check: 2
- File and line: `skeleton/browser/shell-text.ts:65` and `skeleton/browser/cards.ts:61-64`
- What: `export type CardReading = "Found" | "Missing" | "Cannot tell" | "Does not apply" | "See the clause";`. `cardReading` returns "Cannot tell" for needs human review, "Does not apply" for not applicable, "Found" for pass and "Missing" for possible violation. `render.ts` shows the reading as the card heading (`el("h4", {}, c.reading)`), next to the verdict label.
- Why it matters: legal.md says the only verdict names are "possible violation", "needs human review", "pass" and "not applicable". copy.md says to use "always these exact verdict names". The README (line 36) and spec 03 D2 describe these readings as intended, so this is a wording decision for you, not a coding slip.
- Suggested fix: Either keep the readings and record them as an approved exception in legal.md, or replace them with plain descriptions of what the document shows that do not stand in for a verdict.

### Finding 2: README citations that no clause or source file resolves
- Check: 3
- File and line: `README.md:130`
- What: The text reads "Georgia v. Public.Resource.Org, 590 U.S. 255 (2020)" and "17 U.S.C. 105". No pack clause carries these citations, and no file in `docs/sources/` or `docs/sources.md` holds their text.
- Why it matters: legal.md says clause text comes only from files listed in `docs/sources.md`. These two are copyright notes, not rule clauses. They fail the resolve test as written.
- Suggested fix: Either save and list the cited text in `docs/sources/`, or record in the README or the audit rules that copyright notes are outside the citation check.
