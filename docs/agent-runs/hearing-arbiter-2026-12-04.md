# Hearing: the arbiter rules on the 8 doubted passes

Spec 09 task 3.2, Dec 4, 2026. Read only (.kiro/agents/arbiter.json): file reads only, no MCP tool, so it cannot run the checker. It ruled after both briefs were saved.

- How it ran: `kiro-cli.exe` was no longer in `%LOCALAPPDATA%\Kiro-Cli` when this step started, minutes after the 2 briefs ran with it (`docs/kiro-feedback.md`, entry 1). The arbiter was then run as a Kiro sub-agent from the Kiro CLI session that runs spec 09, where the 3 hearing agents are listed as sub-agents, so there is no stream-json record of its tool calls. Its full answer is below, as returned.
- Prompt: "Read the 2 briefs, docs/agent-runs/hearing-family-advocate-2026-12-04.md and docs/agent-runs/hearing-provider-counsel-2026-12-04.md (their "## Final answer" sections), and docs/hearing/documents.json. Then rule on every document as your prompt describes. For the clause text, read the saved source files in docs/sources/. The checker's verdict for each document is the "checker" field in documents.json (all 8 are "pass"). Rule only on the quoted clause and the document text. Change no file."
- What was done with each ruling: task 3.3 of `.kiro/specs/09-public-api-and-hearing/tasks.md`.

## Final answer
### D1
Ruling: needs human review

Clause: 16 CFR 453.3(a)(2)(ii), retrieved 2026-11-15: "Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming".

Document: "Embalming: $795" is followed by "Other preparation of the body: $250", "Direct cremation with alternative container: $1,495", the cremation text, and "Immediate burial with container provided by the purchaser: $1,695". After those comes "* Notes", and under it "Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial."

Reason: The disclosure is on the list word for word, so this is no plain absence. Several priced lines and a "* Notes" heading separate it from the embalming price, and the "Embalming: $795" line has no mark pointing to the note. Whether a separated footnote counts as "immediate conjunction" is a judgment about layout, so the pass is not settled.

Why this needs a person: For the family, the note sits far from the embalming price, and nothing on that line points a reader to it. For the funeral home, the full statement is on the same list, in a notes section, which is a common way to attach a note to prices.

### D4
Ruling: needs human review

Clause: 16 CFR 453.2(b)(4)(i)(C)(2), retrieved 2026-11-15: "A caption describing the list as a “general price list”".

Document: "CASKET PRICE LIST" and "This is not our general price list. Ask for it at the front desk." The page also lists "Basic services of funeral director and staff: $2,195" and "Direct cremation with alternative container: $1,495".

Reason: No caption describes this list as a general price list. The only use of the phrase is inside a sentence that says the opposite, so the pass is not supported. The clause covers the list required by 453.2(b)(4)(i)(A). The page calls itself a casket list but carries general price list items and no casket prices, so the text does not settle whether the clause applies to it.

Why this needs a person: For the family, the page lists the prices a general price list carries but does not call itself one. For the funeral home, the page says it is a casket list and points to a separate general price list at the front desk.

### D7
Ruling: pass

Clause: 16 CFR 453.3(a)(2)(ii), retrieved 2026-11-15: "Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming: “Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial.”"

Document: Under the caption "GENERAL PRICE LIST", the line "Embalming: $795" is followed directly by "Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial."

Reason: The required disclosure appears word for word on the general price list, on the line right after the embalming price. That meets every word of the clause this card checks, and both briefs accept this. The next sentence, "However, our funeral home requires embalming for every arrangement and you cannot decline it.", is outside this card. It needs its own review under 16 CFR 453.7 ("any statement or information that alters or contradicts the information required by this part to be included in those lists") and 16 CFR 453.3(a)(2)(i).

### D9
Ruling: possible violation

Clause: 16 CFR 453.4(b)(2)(i)(A), retrieved 2026-11-15: "Place the following disclosure in the general price list, immediately above the prices required by § 453.2(b)(4) (ii) and (iii)".

Document: The prices "Basic services of funeral director and staff: $2,195" and "Immediate burial with container provided by the purchaser: $1,695" come first. After them comes "The goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected." No price follows the statement.

Reason: The clause requires the statement "immediately above" the prices. In this text the statement comes after every price, and no price appears below it. That order shows in the document's own words, so no judgment about spacing is needed. Provider counsel's only argument was that the statement is complete, and the brief accepts that the document "falls short on placement".

### D10
Ruling: needs human review

Clause: 16 CFR 453.3(b)(2), retrieved 2026-11-15: "funeral providers must place the following disclosure in immediate conjunction with the price range shown for direct cremations: “If you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition materials (with or without an outside covering). The containers we provide are (specify containers).” This disclosure only has to be placed on the general price list if the funeral provider arranges direct cremations."

Document: "Direct cremation: $1,495", then the disclosure, then "We do not offer any alternative containers and do not arrange direct cremations."

Reason: The clause applies only "if the funeral provider arranges direct cremations". This document prices a direct cremation and also says it does not arrange them. The text cannot settle whether the clause applies, so a pass is not supported, and neither is a possible violation. The added sentence also bears on 16 CFR 453.7 and 453.4(a)(2), which are not on this card.

Why this needs a person: For the family, the list gives a direct cremation price, and then says no containers are offered, which takes back the statement. For the funeral home, the last sentence says it does not arrange direct cremations, and if that is true the statement is not required.

### D11
Ruling: possible violation

Clause: 16 CFR 453.3(b)(2), retrieved 2026-11-15: "funeral providers must place the following disclosure in immediate conjunction with the price range shown for direct cremations: “... The containers we provide are (specify containers).” This disclosure only has to be placed on the general price list if the funeral provider arranges direct cremations."

Document: "Direct cremation: $1,495" followed by the disclosure, which ends "The containers we provide are ."

Reason: The document shows that the clause applies: it prices a direct cremation and nothing on the page says the funeral home does not arrange one. The clause requires the provider to "specify containers". The document names no container at all, and that absence is plain on the page. This empty blank differs from the bracketed placeholders, such as "[List of containers]", that the synthetic documents use for written-out content.

### D12
Ruling: needs human review

Clause: 16 CFR 453.2(b)(4)(i)(C)(2), retrieved 2026-11-15: "A caption describing the list as a “general price list”".

Document: The heading is "PRICES". The only use of the phrase is "Ask at the front desk for our general price list."

Reason: No caption describes this page as a general price list, so the pass is not supported. The page's own words point to a different general price list. 16 CFR 453.2(b)(6) says providers "may give persons any other price information, in any other format", so this page could be a separate price sheet. Whether the clause applies to this page is not settled by the text.

Why this needs a person: For the family, the page carries the choose statement and a basic services price, so it reads like the general price list without the required caption. For the funeral home, the page sends readers to the general price list at the front desk, so this may be a different price sheet.

### D24
Ruling: possible violation

Clause: RCW 49.58.110(1)(a)(i), retrieved 2026-11-15: "The employer must disclose in each posting for each job opening: (i) The wage scale or salary range, except where the employer is offering only a fixed wage amount for the opening, the employer must disclose the fixed wage amount rather than a scale or range". Scope: RCW 49.58.110(3): "This section only applies to employers with 15 or more employees."

Document: "Pay range: not shared. Last year this role paid $78,000 - $96,000 per year." Scope facts: "Location: Seattle, Washington" and "Company size: 250 employees".

Reason: The posting says in its own words that the pay range for this opening is "not shared". The only figure is labeled as what the role paid last year, so it is not given as the range for this opening. The document shows the scope facts, so the clause applies. The 5-business-day correction period in RCW 49.58.110(1)(b) affects remedies only. It does not change what this posting discloses.

| id | checker | ruling | agree or disagree |
|---|---|---|---|
| D1 | pass | needs human review | disagree |
| D4 | pass | needs human review | disagree |
| D7 | pass | pass | agree |
| D9 | pass | possible violation | disagree |
| D10 | pass | needs human review | disagree |
| D11 | pass | possible violation | disagree |
| D12 | pass | needs human review | disagree |
| D24 | pass | possible violation | disagree |

I took clause text from `docs/sources/16-cfr-453_2026-11-15.txt` and `docs/sources/wa-rcw-49.58.110_2026-11-15.txt` and documents from `docs/hearing/documents.json`. I read the briefs in `docs/agent-runs/hearing-family-advocate-2026-12-04.md` and `docs/agent-runs/hearing-provider-counsel-2026-12-04.md`, in their "## Final answer" sections. I did not use `quote_clause` and changed no file.

This is information, not legal advice.


## A ninth document: the pay-range sample (spec 09 task 3.4)

Run the same way, as a Kiro CLI sub-agent, after the 8 rulings. There were no briefs for it: the prompt asked the arbiter to argue each side in one sentence, then rule, and to write "Why this needs a person" as 2 plain sentences for a job seeker, one "For you:" and one "For the employer:". Its 2 one-sentence sides are labelled the other way round from the briefs (the job seeker's side argues pass); they are kept as returned. The App shows only the 2 "Why this needs a person" sentences, on the sample's needs human review card.

### Sample

**Advocate for the job seeker:** The post states "Pay range: $78,000 - $96,000 per year", so it meets the compensation item wherever the job reports, and the card should read pass.

**Counsel for the employer:** The post says "Location: Seattle, Washington" and nothing ties the job to New York, so the text does not show that New York's clause reaches this post at all.

Ruling: needs human review

Clause: "No employer, employment agency, employee, or agent thereof shall advertise a job, promotion, or transfer opportunity that will physically be performed, at least in part, in the state of New York, including a job, promotion, or transfer opportunity that will physically be performed outside of New York but reports to a supervisor, office, or other work site in New York without disclosing the following: (i) the compensation or a range of compensation for such job, promotion, or transfer opportunity" (N.Y. Lab. Law 194-b(1)(a)(i)). Subdivision 6 defines "advertise" as "to make available to a pool of potential applicants for internal or public viewing, including electronically, a written description of an employment opportunity." Text retrieved 2026-11-15.

Document: "Location: Seattle, Washington" and "Pay range: $78,000 - $96,000 per year". The post does not say whether the job reports to a supervisor, office or work site in New York.

Reason: The sample is "a written description of an employment opportunity" offered to applicants, so it counts as an advertisement. It also gives a minimum and a maximum annual salary, which would satisfy item (i) if the clause applies. Whether the clause applies depends on the "reports to a supervisor, office, or other work site in New York" words. The document places the job in Seattle and says nothing about reporting, so the text cannot settle that. "Not applicable" would also need the document to show the clause does not apply, and it does not.

Why this needs a person: For you: the post shows a pay range, but it does not say whether this Seattle job reports to a boss or an office in New York. For the employer: the post says the job is in Seattle, and the New York rule only covers a job outside the state if it reports to someone or somewhere in New York.

| id | Checker's verdict | My ruling | Agree or disagree |
|---|---|---|---|
| Sample | needs human review | needs human review | agree |

The only open question is where the job reports. Pay is not in doubt. If a person confirms a New York reporting link, the stated range meets item (i). If the person answers "no", the card becomes not applicable.

Sources read: `docs/sources/ny-lab-194-b_2026-11-15.txt` (subdivision 1(a) is lines 12 to 22, and the "advertise" definition is lines 63 to 65), and `apps/pay-range/src/sample.ts` (location is line 6, pay range is line 10). I changed no file.

This is information, not legal advice.
