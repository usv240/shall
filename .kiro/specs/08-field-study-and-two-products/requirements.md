# Requirements Document

Spec: 08-field-study-and-two-products

Approved in advance Dec 3, 2026 by the user, on these conditions: no verdict name, verdict rule, pack clause or `legal.md` wording changes; the Apps make no network request (the Content-Security-Policy stays); axe stays at zero violations; light colours stay the default for a first visit, also when the system is dark. Summary wording, layout, copy outside `legal.md`, the number of Info_Buttons and new result modules are in scope.

This spec is the answer to the second independent judge review (`C:/Hackathons/Kiroween 2026/submission/judge-shall-r2.md`, outside this repository). It revises spec 03: where a requirement here and one of spec 03 disagree, this one wins, and spec 03's revision table names the requirement it replaces. The research behind it is in `docs/research/judge-2.md`.

How the conditions are read here (D1): a Check's verdict, its reason and its evidence come only from the pack and the engine, exactly as before. Everything this spec adds sits after the engine: the headline and its tone, notes that ask a person to look, the Word check, and the two App modules. None of them can change a verdict, and a property test checks that.

## Introduction

Everything a judge saw ran on made-up samples, so nothing showed whether Shall works on real documents. This spec runs both Apps on real public documents first, publishes the counts, and builds the rest of the round on that result: the opening figure, an honest summary, two Apps that look like two products, and the idea made visible on the root page.

The rules in `.kiro/steering/legal.md`, `copy.md`, `testing.md`, `product.md` and `design-system.md` are binding here.

## Glossary

- **Field_Study**: one run of `scripts/field-study.mjs` for one App on real public documents, with its counts in `docs/field-study/<app>.json` and its method in `docs/field-study.md`.
- **Frame**: the list of public job boards or price list addresses a Field_Study samples from. It names businesses, so it lives only in `.field-study/`, which git ignores and the run deletes.
- **Care_Note**: a sentence an App adds to a pass card when the text shows a sign that the extractor may have read it wrong. It asks the person to look. It never changes the verdict.
- **Care_Rule**: an App's function that returns a Care_Note or nothing for one card and the Pasted_Text.
- **Word_Check**: on a needs human review card whose statement was close to the law's words but not exact, the law's words and the closest words of the text, side by side, with each word that differs marked.
- **App_Module**: a result section only one App has: "Questions for the arrangement meeting" (funeral) or "What to ask the employer" (pay-range).
- **App_Theme**: an App's own colours, type and shapes, in `apps/<app>/src/theme.css`.
- **Root_Sequence**: the root page picture that turns the word "shall" in a real clause into its EARS requirement, its pack line and its card.
- **Lead_Figure**: the figure a page opens with, at display size, with its source and date.
- **Negative_Control**: `scripts/negative-control.mjs`, a seeded run of the engine on generated documents that counts results that should never happen.

## Requirements

### Requirement 1: A field study of real Washington job postings

**User Story:** As a judge, I want to see the pay-range App run on real postings, so that I know whether it works outside its sample.

#### Acceptance Criteria

1. WHEN `node scripts/field-study.mjs pay-range` runs, THE Field_Study SHALL fetch only public, keyless job board endpoints (the Greenhouse board API and the Lever postings API), with no login.
2. THE Field_Study SHALL read each host's robots.txt before its first request to that host, skip any path it disallows, and send at most one request per second in total.
3. THE Field_Study SHALL keep only postings whose location line names a place in Washington State, take at most 10 per employer and at most 300 in all, drawn with a published seed.
4. THE Field_Study SHALL run the pay-range App's own extractor and Washington pack on each posting's text, in headline scan mode, and count the pay range Field as found, absent or unsure, and the Washington pay card's verdict.
5. THE Field_Study SHALL write only counts, the date, the seed and the method's settings to `docs/field-study/pay-range.json`, and SHALL refuse to write when the output contains any identifier of the Frame.

### Requirement 2: A field study of real California price lists

**User Story:** As a judge, I want to see the funeral App run on real price lists, so that I know what it finds on them.

#### Acceptance Criteria

1. THE Field_Study SHALL sample at most 100 addresses of price lists that California funeral homes post on their own websites, the posting Cal. Bus. & Prof. Code 7685(b)(1) asks of an establishment that maintains a website, drawn with a published seed.
2. THE Field_Study SHALL follow Requirement 1.2 for every host.
3. THE Field_Study SHALL read the text of each PDF or page, count a document with fewer than 200 letters or digits as "not read", and run the funeral App's own extractor and pack on the rest.
4. THE Field_Study SHALL count the embalming statement Field as found, absent, unsure or not read, and SHALL follow Requirement 1.5 for `docs/field-study/funeral.json`.

### Requirement 3: The field study is published as it is

**User Story:** As a reader, I want the method, the counts and the limits, so that I can judge the numbers myself.

#### Acceptance Criteria

1. THE `docs/field-study.md` file SHALL give, for each Field_Study, the date, the sources, the Frame's size and how it was built, the sample size, the seed, the exact rerun command and the counts.
2. WHEREVER a rate is shown (page, README, write-up), THE "cannot tell" share SHALL be shown beside it.
3. THE `docs/field-study.md` file SHALL state the limits plainly, including that the counts measure Shall's reading of the text and are not findings about any business.
4. THE figures on the pages, in the README and in `docs/field-study.md` SHALL equal those in `docs/field-study/*.json`, checked by a test.
5. WHEN a Field_Study ends, THE raw downloads and the Frame SHALL be deleted with `node scripts/field-study.mjs clean`, and no business, person, address or sampled URL SHALL be committed, logged or shown.

### Requirement 4: One strong number first

**User Story:** As a first-time visitor, I want the first screen to tell me why this matters, so that I keep reading.

#### Acceptance Criteria

1. THE Root_Page's first screen SHALL open with one Lead_Figure from an official source at display size, with its source and date in a visible citation, then one plain sentence on who it hurts and what Shall lets them do, then the Moment and the main action.
2. THE Root_Page SHALL show, under the Lead_Figure, how many people face this each year, from official sources, each cited.
3. EACH App page SHALL open with its own Field_Study figure as its Lead_Figure, with the "cannot tell" share beside it and a link to the method.
4. THE README's first lines SHALL use the Root_Page's Lead_Figure and its citation.
5. IF a figure cannot be traced to a source fetched in this run or to this project's own measurement, THEN THE page SHALL leave it out.

### Requirement 5: The summary never reassures when a person must look

**User Story:** As a grieving reader, I want the first words of a result to be honest, so that I do not walk away thinking all is well when nothing was settled.

#### Acceptance Criteria

1. IF any card is possible violation, THEN THE Headline SHALL give the possible violation count in the possible violation tone, as before.
2. IF no card is possible violation and any card is needs human review or carries a Care_Note, THEN THE Headline SHALL lead with the number of those cards, as "<n> need a person to look" (or "1 needs a person to look"), in the review tone, with "No possible violation found" on the line under it in the same neutral tone.
3. THE Headline SHALL use the pass tone only when every card is pass or not applicable, at least one card is pass, and no card carries a Care_Note.
4. THE line under the Headline SHALL keep the verdict counts, and SHALL add how many pass cards carry a Care_Note when any does.

### Requirement 6: Care_Notes on the passes a person should check

**User Story:** As a reader, I want a card to tell me when its pass may rest on a wrong reading, so that I look at it myself.

#### Acceptance Criteria

1. AN App MAY give Care_Rules in its App_Config; THE Shell SHALL run them on each pass card after the engine, and show a returned Care_Note on the card under a "Check this yourself" label.
2. A Care_Rule SHALL read only the Pasted_Text and the card's own evidence, and SHALL NOT change any verdict, reason, evidence or count of the engine.
3. THE funeral App SHALL give Care_Rules for: a statement found far from the price it must sit next to (opposing-counsel D1), the "items you desire" statement found after the first price (D9), a statement followed by words that may contradict it (D7, D10), the caption inside a longer line (D4, D12), and a list of containers left blank or as a placeholder (D11).
4. THE pay-range App SHALL give a Care_Rule for a pay range found near words that may mean it is not this job's pay (D24).
5. FOR each of the 8 recorded wrong passes (D1, D4, D7, D9, D10, D11, D12, D24), THE Headline SHALL NOT be "No possible violation found" in the pass tone, checked by a test on each document.

### Requirement 7: Help a newcomer needs, and no more

**User Story:** As a newcomer, I want a few explanations where I need them, so that the ones that matter stand out.

#### Acceptance Criteria

1. AFTER the sample is checked, EACH App page SHALL have at most 18 Info_Buttons.
2. THE Info_Buttons SHALL stay on the App's own terms, the sample, the Check_Button, the Headline, the first card of each verdict, the first citation, the first reasons list, the first next step, the first guidance block and the App_Feature; THE others SHALL go.
3. THE "New here?" guide SHALL be 3 plain steps of 1 sentence each.

### Requirement 8: Small fixes from the review

**User Story:** As a first-time visitor, I want the first action to look like one, and the page to show its state.

#### Acceptance Criteria

1. THE "Use the sample" control SHALL be a secondary button in the same row as the Check_Button.
2. WHEN a pointer first rests on an Info_Button, THE tip SHALL open after 300 ms; a tip that opens within 300 ms of another closing SHALL open at once; focus and a press SHALL open it at once.
3. WHILE night colours are on, THE Theme_Toggle's label SHALL be "Day reading"; otherwise "Night reading".
4. AFTER a Check_Run, THE "What it does not check" block SHALL be closed under a disclosure, and each "What is not checked" link SHALL open it.

### Requirement 9: Two Apps that look like two products

**User Story:** As a judge, I want each App to look made for its reader, so that one skeleton plainly serves two products.

#### Acceptance Criteria

1. EACH App SHALL have its own App_Theme in `apps/<app>/src/theme.css`, which the build adds after the shared styles; THE skeleton's styles SHALL hold no App's name or colour.
2. THE funeral App_Theme SHALL be calm and paper-like, with the law and the cards set like a printed General Price List in a serif.
3. THE pay-range App_Theme SHALL be crisp and job-board-like, in a sans, with pill tags and white cards.
4. EVERY App_Theme colour SHALL meet 4.5 to 1 against its own background in both colour sets, and axe SHALL find no violation.

### Requirement 10: The funeral App's own module

**User Story:** As a family, I want questions I can take to the arrangement meeting, so that I can ask for what the law gives me.

#### Acceptance Criteria

1. AFTER a Check_Run, THE funeral page SHALL show "Questions for the arrangement meeting", with one question per possible violation, needs human review or Care_Note card, each with the clause's own words in quotation marks and its citation.
2. WHEN the person presses its print button, THE printout SHALL hold the questions, the summary and "This is information, not legal advice." and SHALL fit one Letter page for the sample.
3. THE funeral page SHALL show the FTC's 2023 call finding with its source and date, from `docs/sources.md`.
4. THE funeral Header_Band SHALL feature the embalming clause, word for word; a Featured_Clause SHALL hold "shall" or "must", marked, only when its clause does (the embalming clause's duty word, "must", sits in the lead-in of 16 CFR 453.3(a)(2), outside the pack's clause).

### Requirement 11: The pay-range App's own module

**User Story:** As a job seeker, I want the words to ask the employer and a picture of the pay, so that I can decide quickly.

#### Acceptance Criteria

1. AFTER a Check_Run, THE pay-range page SHALL show "What to ask the employer", with one sentence per possible violation or needs human review card, and a "Copy the questions" button that copies them with the Clipboard API only.
2. IF copying fails, THEN THE page SHALL select the text and say "Press Ctrl+C or Command+C to copy."
3. WHEN the pay lead quotes a range with 2 amounts, THE page SHALL draw it as a bar on a scale from 0, with both amounts as text and the top's share above the bottom.

### Requirement 12: The idea in one moment

**User Story:** As a judge, I want to see how a law becomes a check in a few seconds, so that I understand what makes Shall new.

#### Acceptance Criteria

1. THE Root_Page SHALL show the Root_Sequence in 4 steps, for a clause an App_Config names that holds the word "shall": the clause with "shall" marked, its EARS criterion with its clause tag, its Check's line in the pack module, and the card the Check gives on a short example the App_Config sets, labelled as a synthetic example.
2. THE Site_Build SHALL read the 4 texts from the clause's saved source in `docs/sources/`, the pack's Pack_Spec, the pack module and a Check_Run of the example, and SHALL fail if one is not found.
3. WHILE `prefers-reduced-motion` is `no-preference`, THE steps SHALL appear one after another, each in under 300 ms with an ease-out curve; otherwise all 4 SHALL show at once with no motion.

### Requirement 13: Word_Check

**User Story:** As a reader of a "Cannot tell" card, I want to see exactly which words differ from the law, so that I can settle it in one read.

#### Acceptance Criteria

1. WHEN a needs human review card reads a statement Field that is unsure, THE card SHALL show the Word_Check if the text holds a run of words that shares at least half of the statement's words in order.
2. THE Word_Check SHALL show the law's statement exactly as the clause quotes it, and the closest words exactly as they appear in the text, with each word that is not shared marked.
3. THE Word_Check SHALL NOT change the card's verdict, reason or evidence.

### Requirement 14: A measured negative control

**User Story:** As a judge, I want a number that shows the checker refuses what it cannot prove, so that "it never says illegal" is a result, not a promise.

#### Acceptance Criteria

1. WHEN `npm run negative-control` runs, THE Negative_Control SHALL generate a seeded set of documents per Shipped_Pack and count: possible violations without clause text, citation and evidence; forbidden words in any text shown; and possible violations on documents whose statements were reworded.
2. THE Negative_Control SHALL print the same counts on every run with the same seed, and write them to `docs/negative-control.json`.
3. THE Root_Page and the README SHALL show the counts, with the number of documents and "synthetic documents" stated.

### Requirement 15: Motion and press

**User Story:** As any visitor, I want the page to answer my press and stay still for my keyboard.

#### Acceptance Criteria

1. WHILE `prefers-reduced-motion` is `no-preference`, A pressed button SHALL scale to 0.97, and every motion SHALL use an ease-out curve and last under 300 ms; the landing highlight on the result SHALL last at most 400 ms.
2. A key press SHALL start no animation.

### Requirement 16: Every page, README, script and write-up match the site

**User Story:** As a judge, I want the words I read to match what I see.

#### Acceptance Criteria

1. THE README, the demo script and the write-up SHALL give the line counts, commit hashes, counts and figures the live site shows at the final commit.
2. EVERY changed state SHALL be checked at 390, 768 and 1440 px in light and night colours by the browser checks, with the screenshots attached to the run.
