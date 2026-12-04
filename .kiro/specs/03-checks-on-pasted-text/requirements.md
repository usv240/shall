# Requirements Document

Spec: 03-checks-on-pasted-text

Approved Dec 1, 2026 by the user.

Revision 2: Approved Dec 2, 2026 by the user, after the user's design review. It adds Requirements 23 to 31 and properties P13 to P15, and changes R2.1, R4.2, R20.6 and R21.2 as noted under each. D15 to D20 record the review decisions.

Revision 3: Approved in advance Dec 2, 2026 by the user, on these conditions: no verdict name, verdict rule, pack clause or `legal.md` wording changes; the Apps still make no network request and the Content-Security-Policy stays; the axe checks stay at zero violations. It adds Requirements 33 to 40 and properties P16 and P17, and changes R2.4, R4.5, R24.1 and R29.1 as noted under each. D21 to D26 record the decisions. Built as task 15 (and task 16 for Requirement 40).

Revision 4: Approved in advance Dec 3, 2026 by the user, on these conditions: no verdict name, verdict rule, score, review reason or `legal.md` wording changes; the byte budgets are kept; the axe checks stay at zero violations; no new network request. It adds Requirements 41 to 46 and properties P18 and P19, and changes R2.1, R2.6, R8.4, R29.3, R31.5 and R39.3 as noted under each. D27 to D33 record the decisions. Built as task 17. Goal: a judge who has never heard of this project understands every part of each page without leaving it.

Revision 5: Approved in advance Dec 3, 2026 by the user, on these conditions: no verdict name, verdict rule, review reason, card reading, pack clause, extraction plan or `legal.md` wording changes (verdict colour, border and tint may change); no network request, and the Content-Security-Policy stays exactly as it is; axe finds no violation of any impact on every page, before and after checking the sample, in both colour sets, with an Info_Tip open, with the Guide closed and with the print styles; the copy rules of `copy.md` and `legal.md`; synthetic data only, and the 2 Sample_Documents stay; every figure shown comes from `docs/brief.md` or `docs/sources.md`, with its source named next to it; the byte budgets of R46 stay, with `minifyWhitespace` first and a recorded decision for any raise, and `dist/` never above 280,000 bytes; `.kiro/steering/design-system.md` changes in the same commit as the first code that departs from it. It adds Requirements 47 to 56 and properties P20 to P22, and changes R1.1, R1.4, R2.1, R2.10, R8.4, R20.3, R20.6, R24.1, R24.2, R27.1, R27.2, R28.1, R29.1, R29.3, R29.4, R31.5, R36.6, R38.1, R38.3, R39.1, R41.8, R42.1, R42.5 and R46.1 as noted under each. D34 to D40 record the decisions. Built as task 18. Goal: a grieving family, a job seeker and a judge who has never seen Shall each understand, on the page, what Shall is, why it matters to them, what to press and what to do with the result, and the 2 Apps feel like 2 products on one skeleton.
Revision 6 (spec 08, Dec 3, 2026): `.kiro/specs/08-field-study-and-two-products/` revises this spec on the approval and conditions given there. Its requirements win where they differ: spec 08 R5 replaces R35.2 (the Headline leads with the cards a person must look at, and is in the pass tone only when every card is settled); spec 08 R7 replaces R41.7 and R41.8 (Info_Buttons only on a short keep list, at most 18 on a checked page) and the step wording of R42.1 (3 plain steps of 1 sentence each); spec 08 R8.1 replaces R53.2 (the Sample_Button is a secondary button beside the Check_Button); spec 08 R8.3 replaces the label of R47.2 ("Day reading" while night colours are on); spec 08 R15.1 replaces the 900 ms of R56.5 (400 ms); spec 08 D14 raises the R46.1 budgets for each App script, style sheet and the whole site. No verdict, reason, card reading or pack clause changes.

## Introduction

This spec ships the first working version of both apps for Dec 4, 2026. A person pastes the text of a document into a page in their browser. The page runs spec 01's Check_Engine on that text with the app's Rule_Packs and shows one card per Check: what the text shows, what the law says, and the exact words that support the result. Nothing leaves the page and nothing is stored.

The spec covers six parts:

- a shared browser shell in `skeleton/browser/` that both apps use;
- a deterministic extractor in the skeleton that turns pasted text into an Extraction_Result with no model and no network;
- three Rule_Packs, each with its own Pack_Spec: the FTC Funeral Rule (16 CFR Part 453) for `apps/funeral`, and California Labor Code 432.3 and Washington RCW 49.58.110 for `apps/pay-range`;
- one constructed sample document per app;
- static builds with esbuild;
- a root README and updates to steering and hooks.

There is one engine and one pack format. The apps call spec 01's `runPack` on packs that spec 01's `validatePack` accepts. Spec 02's web address, PDF and photo intake, the server, Amazon Textract, Amazon Bedrock, Next.js, AWS Amplify and deeds are deferred.

The rules in `.kiro/steering/legal.md`, `copy.md`, `testing.md`, `product.md` and `design-system.md` are binding here. Where this spec and those files differ, raise it as a question rather than pick one. Spec 01 requirements are cited as "spec 01 R<n>.<m>" and spec 02 requirements as "spec 02 R<n>.<m>".

## Glossary

- **Rule_Pack, Pack_Spec, Clause, Clause_Id, Kind, Citation, Quoted_Text, Retrieval_Date, Document, Origin, Field, Absence_Search_Terms, Absence_Search, Extraction_Result, Check, Scope_Field, Confirmable_Scope_Field, Scope_Question, Verdict, Pass, Possible_Violation, Needs_Human_Review, Not_Applicable, Evidence_Item, Evidence_Passage, Absence_Statement, Remedy, Pack_Validator, Repository_Check, Check_Engine, Report, Verbatim**: as in spec 01.
- **Span, White_Space, Quote_Place, Passage_Number, Value_Shape**: as in spec 02.
- **Forbidden_Word**: one of the strings in `FORBIDDEN_WORDS` in `skeleton/src/words.ts` ("illegal", "unlawful", "violates", "breaks the law", "non-compliant"), matched as `containsForbiddenWord` matches it.
- **Shipped_Pack**: a Rule_Pack that an app registers in `apps/<app>/packs/index.ts`. The test-only pack in `skeleton/test/fixtures/packs/` is not a Shipped_Pack.
- **Shell**: the shared browser page code in `skeleton/browser/`. It holds no text, rule or data about funerals or jobs.
- **App**: `apps/funeral` or `apps/pay-range`: one App_Config, its Shipped_Packs, its Sample_Document and its build entry.
- **App_Config**: what an App gives the Shell: its Shipped_Packs in display order, a title, one sentence on who the App is for, an Accent_Colour, a Sample_Document, and one or more Not_Checked_Lines.
- **Accent_Colour**: a colour written as `#` and 6 hexadecimal digits.
- **Not_Checked_Line**: one plain sentence in an App_Config that names something the App does not check.
- **Paste_Box**: the labelled multi-line text input where the person pastes text.
- **Pasted_Text**: the exact sequence of UTF-16 code units in the Paste_Box when the person presses the Check_Button.
- **Check_Button**: the button labelled "Check".
- **Sample_Button**: the button labelled "Use the sample".
- **Text_Document**: a Document with Origin `pasted_text` whose text is the Pasted_Text unchanged, as spec 02 R2.1 defines for pasted text.
- **Check_Run**: one press of the Check_Button that the Shell accepts: from reading the Pasted_Text to showing the Results_Screen.
- **Results_Screen**: what the Shell shows after one Check_Run: one Pack_Section per Shipped_Pack, the Disclaimer_Line, and the Scope_Section.
- **Pack_Section**: the part of the Results_Screen for one Shipped_Pack: a heading with the pack's name and jurisdiction, and its Verdict_Cards.
- **Verdict_Card**: the part of a Pack_Section that shows one Check result of the Report.
- **Card_Reading**: the short phrase at the top of a Verdict_Card that says what the text shows, chosen under Requirement 5.
- **Verdict_Label**: the verdict line of a Check result (`verdictLine` in spec 01's `CheckResult`), shown on the Verdict_Card as text.
- **Reason_Line**: one fixed plain sentence the Shell shows for one review reason code, listed in Requirement 6.
- **Disclaimer_Line**: the sentence "This is information, not legal advice."
- **Scope_Section**: the section of the page headed "What this checks and what it does not".
- **Sample_Document**: the constructed text an App gives for the Sample_Button.
- **Sample_Label**: the line "Sample document, not a real business".
- **Deterministic_Extractor**: the skeleton component that turns a Text_Document and a Rule_Pack with its Extraction_Plan into an Extraction_Result, using only fixed rules over the text.
- **Extraction_Plan**: a typed module next to a Shipped_Pack that names exactly one Extraction_Rule for each Field the pack declares. It is not part of the Rule_Pack and does not change spec 01's pack format.
- **Extraction_Rule**: one of Statement_Rule, Label_Line_Rule, Pay_Range_Rule or Search_Only_Rule, defined in Requirements 10 to 13.
- **Quote_Form**: one exact wording that a Statement_Rule accepts for its Field, written in the Extraction_Plan.
- **Line**: a maximal run of characters of the Document text that holds no line break. A line break is U+000A, U+000D, U+0085, U+2028 or U+2029, and U+000D followed by U+000A is one line break.
- **Line_Span**: the Span of a Line from its first character outside White_Space to its last character outside White_Space.
- **Label**: a string in a Label_Line_Rule that a Line must start with.
- **Range_Candidate**: a place in the Document text that has the form of a pay range, defined in Requirement 12.
- **Period_Phrase**: one of the fixed phrases after a Range_Candidate that name a pay period, listed in the design, each mapped to one of the `period` values of spec 02 R11.3.
- **Network_Or_Storage_Call**: a call to `fetch`, `XMLHttpRequest` (construction, `open` or `send`), `navigator.sendBeacon`, the `WebSocket` constructor, any member of `localStorage` or `sessionStorage`, or any member of `indexedDB`.
- **Unrelated_Alphabet**: the characters U+0020 and `#`, `*`, `~`, `^`, `|`, `=` and `_`.
- **Unrelated_Text**: a string, which may be empty, of characters from the Unrelated_Alphabet only.
- **Padded_Text**: for a Pasted_Text D and Unrelated_Texts U and V, the string U + U+000A + D + U+000A + V.
- **Required_Item**: the description of the first Field a Check reads that is not one of its Scope_Fields, or of the first Field it reads when every Field it reads is a Scope_Field.
- **Summary_Line**: the line at the top of a Results_Screen that gives the verdict counts.
- **Root_Page**: the page at `dist/index.html` that links to both Apps.
- **Site_Build**: the npm script `build:site`, which writes the Root_Page and both Apps into `dist/`.
- **Build_Script**: an npm script that bundles one App with esbuild into `apps/<app>/dist/`.
- **Headline**: the first line of the Summary_Line container (revision 3, R35).
- **Card_Number**: the number of a Verdict_Card, from 1, in the order the Results_Screen shows the cards (revision 3, R36).
- **Document_View**: the read-only view of the Pasted_Text that the Shell shows after a Check_Run, in place of the Paste_Box (revision 3, R36).
- **Highlight**: a marked run of the Pasted_Text in the Document_View that a Verdict_Card quotes under "From the document".
- **Law_Words**: the text that comes from a law or a pack's Field declarations: the Quoted_Text of law and guidance Clauses, the Required_Item, and the clauses on the Root_Page.
- **Featured_Clause**: the one law Clause per Shipped_Pack that an App_Config names for the Root_Page, with an optional Verbatim excerpt of its Quoted_Text.
- **Skeleton_Part**: one group of bundled files on the Root_Page diagram: the Extractor, the Check engine and the Browser shell, shared by both Apps, and each App's Rule packs and Page settings.
- **CI_Workflow**: `.github/workflows/ci.yml`.
- **Info_Button**: the small "i" button next to a term, label, verdict name, figure, badge, section heading or control (revision 4, R41).
- **Info_Term**: the words an Info_Button explains. Its accessible name is "About " followed by the Info_Term.
- **Info_Text**: the plain explanation an Info_Button shows, kept in `skeleton/browser/shell-text.ts` or in an App_Config.
- **Info_Tip**: the element right after an Info_Button that shows its Info_Text while open.
- **Guide**: the "New here?" strip of 3 steps above the main action (revision 4, R42).
- **Main_Action**: the Sample_Button on an App page, and the App cards on the Root_Page.
- **Help_Script**: `dist/help.js`, the bundle of `skeleton/browser/root-main.ts` that the Root_Page loads (D28).
- **Clause_Auditor**: the Kiro CLI custom agent at `.kiro/agents/clause-auditor.json`.
- **Light_Set** and **Night_Set**: the 2 colour sets of the Shell (revision 5, R47). The Light_Set is on `:root`; the Night_Set is on `html[data-theme="night"]`.
- **Theme_Toggle**: the "Night reading" button in every page header (R47.2).
- **Theme_Flag**: the `sessionStorage` entry `shall.theme` with the value `night` (D35).
- **Theme_Script**: `theme.js`, the bundle of `skeleton/browser/theme-boot.ts`, which each page loads in its `head` before the first paint (R47.3).
- **Header_Band**: the `header.band` at the top of each page, in the page's Accent_Colour (R48.1).
- **Moment**: 1 or 2 sentences in an App_Config, in second person, that describe the person's situation (R48, D36).
- **Fact**: an optional App_Config figure with its source name and address, taken from `docs/brief.md` or `docs/sources.md` (R48).
- **Voice**: the App_Config choice `law` (the serif Law_Words stack) or `ui` (the sans stack) for the Header_Band's heading and Moment (R49.2).
- **App_Feature**: the one App-specific part of the Results_Screen, `print` or `lead` (R49.3, R49.4).
- **Lead**: the `lead` App_Feature: the document's own words for the first listed Check, shown after the Headline.
- **Checklist**: the list of what the law asks the document to show, one item per Check, shown in the results column before a Check_Run (R50.1).
- **Next_Step**: a step the person can take on a Possible_Violation card, with a Verbatim excerpt of the Clause (R51).
- **Panel**: one `article.panel` per App on the Root_Page, in that App's Accent_Colour (R54.1).
- **Skeleton_Plate**: the Root_Page drawing of the shared parts as a spine and the 2 Apps as limbs (R54.4, D40).

## Decisions

These record the choices made for this spec. The design cites them as D1 to D14.

- **D1. One engine, one format.** The Apps run spec 01's `runPack` in mode `person` with no Answers, on packs that spec 01's `validatePack` accepts. The extraction rules live in a separate Extraction_Plan per pack, so spec 01's `RulePack` type does not change.
- **D2. Card wording.** The Card_Reading is chosen by this table. The Verdict_Label still shows the exact verdict name.

  | Check result | Card_Reading | Verdict_Label shown |
  |---|---|---|
  | Pass with at least one accepted Evidence_Passage | Found | Pass |
  | Possible_Violation with at least one accepted Absence_Statement | Missing | Possible violation |
  | Needs_Human_Review | Cannot tell | Needs human review |
  | Not_Applicable | Does not apply | Not applicable |
  | Pass with no accepted Evidence_Passage, or Possible_Violation with no accepted Absence_Statement | See the clause | Pass or Possible violation |

  "Found" means the required item is shown in the text. "Missing" means the required item is absent and the engine accepted that absence under spec 01 R7.5. "Cannot tell" means a person needs to look, and the card says why. "Does not apply" means the text shows the clause does not apply, and the card says why. The last row cannot occur with the Shipped_Packs of this spec, and exists so that the table covers every result the engine can return.
- **D3. One card per Check.** The Shell shows one Verdict_Card per Check result. A card quotes every law Clause its Check implements. Each Shipped_Pack has one Check per required item. A definition clause, such as Cal. Lab. Code 432.3(m)(1), or a scope clause, such as RCW 49.58.110(3), is quoted on the cards of the Checks that use it.
- **D4. No scope questions in this version.** No Shipped_Pack declares a Confirmable_Scope_Field. A scope fact that the text does not state, such as headcount or work location, gives Needs_Human_Review. Scope_Questions in the Shell are deferred.
- **D5. Card order.** Cards follow `design-system.md`: Possible_Violation, then Needs_Human_Review, then Pass, then Not_Applicable, and within one Verdict in the pack's Check order. Not_Applicable cards are collapsed by default.
- **D6. Locations.** A two-letter code such as "CA" or "WA" alone does not set a state, because "CA" can also mean Canada and "WA" can also mean Western Australia. Only a full state name sets a state, and a location that also names the District of Columbia sets none, so "Washington, DC" gives no state.
- **D7. Pay shorthand.** A pay amount written with a letter suffix, such as "$85k", makes the pay Field unsure, as spec 02 D8 does for model output.
- **D8. Funeral scope.** Checks 2 to 4 of the funeral pack apply to a general price list. The text shows that it is one by its caption. Without the caption, those Checks give Needs_Human_Review, and the caption Check itself gives Needs_Human_Review, never Possible_Violation.
- **D9. Benefits in Washington.** Whether a posting describes "all of the benefits and other compensation" needs judgment. The Washington benefits Check gives Possible_Violation only when no benefit term appears at all, and Needs_Human_Review when any does.
- **D10. Empty paste.** The Shell has its own message for an empty Paste_Box, because spec 02's `empty_document` message mentions files. It reuses spec 02's `document_too_long` message.
- **D11. Not_Checked_Lines.** Each App_Config lists what the App does not check, so the Scope_Section can name it. This adds one member to the App_Config the user listed.
- **D12. Retrieval date format.** The card shows the Retrieval_Date as stored, in the form YYYY-MM-DD, after the words "Text retrieved".
- **D13. Pack spec locations.** Pack_Specs live under `.kiro/specs/`, as spec 01's glossary says: `04-funeral-pack`, `05-pay-range-ca-pack` and `05-pay-range-wa-pack`. Pack modules live in `apps/<app>/packs/<pack>/`.
- **D14. Tests without a browser.** No DOM library is added. The Shell's results are built by functions that the test suite runs in Node, and only a thin binding touches the browser DOM.

- **D15. Review decisions on the open questions (Dec 2, 2026).** Q1 to Q5 and Q7 of the design keep their defaults. Q6: the App files stay separate. The Apps are opened from the GitHub Pages address or a local server, not from disk.
- **D16. Evidence and law apart.** A card shows words from the document only under "From the document" and Clause text only under "The law says". The design review found the law's text shown below "From the document" with no label of its own.
- **D17. Card lead.** A card leads with its Card_Reading, its Verdict_Label and the Required_Item. The Clause text sits in a disclosure labelled "Show the full clause", collapsed by default.
- **D18. Summary line.** The Summary_Line names each verdict by its exact name, in lower case and with no plural form, so it reads "1 possible violation, 3 pass".
- **D19. Two themes.** The Shell has a light and a dark colour set, chosen by `prefers-color-scheme`.
- **D20. One site.** A root page and both Apps build into one `dist/` folder that GitHub Pages publishes: the root page at `dist/index.html` and each App at `dist/<app>/`.

- **D21. Full runs on GitHub (Dec 2, 2026).** The development computer runs out of memory on the full suite, so the CI_Workflow runs the type check, every Vitest test, the browser checks and the build on every push. Local runs cover only the files a task touches.
- **D22. Every quoted passage is highlighted.** The Document_View highlights every Evidence_Passage any card shows under "From the document", not only those of "Found" cards, because a "Missing" or "Does not apply" card can also quote a line (such as a price line or a location) that the reader wants to find.
- **D23. Links move focus, not the address.** A link between a card and its Highlight moves focus to its target and scrolls to it with no change to the address bar (R8.4). Its `href` still names the target, so it reads as a link.
- **D24. Edit clears the results.** "Edit the text" brings back the Paste_Box with the text kept and clears the Results_Screen and the Document_View, because the Highlights would no longer match an edited text.
- **D25. Shall or must.** The Washington clauses this version checks say "must", not "shall", so the Root_Page marks both words. Its sentence says what a business "shall" do, which covers both.
- **D26. Visual checks measure, not compare pixels.** The browser checks measure sizes, colours, positions and edges, and attach a screenshot of each state to the run, rather than compare pixels with stored images, because fonts differ between Windows and the Linux CI runner.

- **D27. The Info_Text lives in an attribute (Dec 3, 2026).** An Info_Button carries its Info_Text in `data-info`, and the Shell writes it into the Info_Tip only while the tip is open, as the toggletip pattern does. So the buttons add no text to a heading's name, to a label or to the "From the document" and "The law says" blocks, and P13 and the earlier text checks still read the same words.
- **D28. The Root_Page loads one script of its own.** The toggletip and the Guide need script, and the Content-Security-Policy refuses inline script. So the Root_Page loads the Help_Script from its own folder, as it loads `app.css`. It is built from `skeleton/browser/` only, makes no Network_Or_Storage_Call other than the Guide flag of D29, and the Content-Security-Policy does not change. The condition "no new network request" is read as: no request for anything outside the site's own files, and no `fetch`, `XMLHttpRequest`, beacon or socket.
- **D29. The Guide flag.** "Stays closed for the session" is kept in `sessionStorage` under the key `shall.guide` with the value `closed`. It is the only storage the Shell uses. It holds no pasted text, Field or Report, and the browser drops it when the tab closes.
- **D30. The Guide's space collapses when it closes.** On close, the Guide is removed, so no box is left, and a status line for screen readers takes its place. The page then lays out exactly as a load with the Guide closed, and the browser records no layout shift. Later page loads in the same tab show no Guide. (Changed Dec 3, 2026, bug fix: keeping the Guide's height left a tall empty box.)
- **D31. Info on a collapsed card.** A button inside a `summary` is nested interactive content, which axe reports as serious (found in the first browser run of task 17.1, Dec 3, 2026). So a collapsed card shows its Card_Number, its Card_Reading and its Verdict_Label, each with its Info_Button, above a disclosure "Show the details" that holds the rest of the card, closed by default. R4.8 still holds: the card is collapsed and shows its Card_Reading and Verdict_Label.
- **D32. Byte budgets.** No budget was written down before this revision; the "Build record" in `tasks.md` gave the sizes. Revision 4 writes the budgets of R46 and a test keeps them.
- **D33. Every repeated term gets its own button.** Each card has its own Info_Buttons, so a person never has to find the first card to learn what a word means.

- **D34. Light first (Dec 3, 2026).** The person may be reading in daylight at a kitchen table, and the Light_Set is the designed one. So every page opens in the Light_Set, whatever `prefers-color-scheme` says, and the Night_Set is one press away.
- **D35. The theme is kept for the tab.** The Theme_Flag sits in `sessionStorage`, like the Guide flag (D29): no record outlives the tab, and nothing about the document is stored. Both flags are read and written only in `skeleton/browser/prefs.ts`, each in a `try` block.
- **D36. Moments, not testimonials.** A Moment is written in second person as the person's situation ("You may be at the kitchen table ..."), never as a quote from a person, so no words are put in anyone's mouth.
- **D37. Two products on one skeleton.** The Apps differ in Voice, in their own words and in one App_Feature, each chosen for its user: a family takes the result to a meeting with the funeral home, so the funeral App prints it; a job seeker wants the pay line first, so the pay-range App leads with it. Every such word lives in the App_Config. The Lead's Info_Text also lives there, because it names the App's document.
- **D38. The Checklist fills the empty column.** Before a Check_Run the results column shows the law's own list of items, so the page shows what it will look for, and each Pack_Section then says how many clauses it checks, so the scope is visible where the result appears.
- **D39. Next steps the person takes.** A Next_Step says what the person can do themselves and quotes the clause word for word. It never says what a court or agency would decide, and the Shell never contacts anyone.
- **D40. One Kiroween note.** The Skeleton_Plate draws the real shared code as a skeleton. There are no ghosts or pumpkins, because the subject is grief and law.

## Requirements

### Requirement 1: App configuration

**User Story:** As an app author, I want to give the Shell one configuration, so that a new App needs no new page code.

#### Acceptance Criteria

1. THE Shell SHALL take one App_Config with these members: a non-empty list of Shipped_Packs in display order, a title, one sentence on who the App is for, an Accent_Colour, a Sample_Document, and a non-empty list of Not_Checked_Lines. (Changed in revision 5: the App_Config also holds the members of R49.1.)
2. THE test suite SHALL fail for an App_Config whose title, sentence, Sample_Document or any Not_Checked_Line is empty after White_Space is removed from both ends.
3. THE test suite SHALL fail for an App_Config whose Accent_Colour is not `#` followed by 6 hexadecimal digits, or whose contrast ratio with white (#FFFFFF), computed as WCAG 2.2 defines it, is below 4.5 to 1.
4. THE Shell SHALL use the Accent_Colour only for the title bar and the Check_Button, with white text on it. (Changed in revision 5: the Accent_Colour fills the Header_Band and the Check_Button only, with `var(--band-fg)` text on it; the Root_Page Panels use their own App's Accent_Colour, R54.3.)
5. THE `apps/funeral` App_Config SHALL list exactly the funeral pack of Requirement 14, and THE `apps/pay-range` App_Config SHALL list exactly the California pack of Requirement 15 and then the Washington pack of Requirement 16.
6. THE test suite SHALL fail if any source file under `skeleton/browser/` contains, in any letter case, the word "funeral", "casket", "embalm", "posting", "employer", "salary" or "wage".

### Requirement 2: The page

**User Story:** As a person checking a document, I want one plain page with a box to paste into and a button to check, so that I can use it in one read.

#### Acceptance Criteria

1. THE Shell SHALL show, in this order: the App_Config title as the page's only level 1 heading, the App_Config sentence, the line "No document at hand?" with the Sample_Button, the Paste_Box with the visible label "Paste the text of the document", the Check_Button, the live region, the Results_Screen area, the Scope_Section, and the footer of R29.2. (Changed in revision 2: the Sample_Button moved above the Paste_Box, R27.) (Changed in revision 4: the Guide of R42 sits between the App_Config sentence and the line "No document at hand?".) (Changed in revision 5: the title sits in the Header_Band of R48.1, the sample line starts with `samplePrompt`, the Paste_Box label is `pasteLabel` with the hint `pasteHint` under it, and the Check_Button text is `checkLabel`, R49.5.)
2. WHEN the person presses the Sample_Button, THE Shell SHALL replace the Paste_Box content with the App's Sample_Document and SHALL move focus to the Check_Button.
3. WHEN the Paste_Box content changes after a Check_Run, THE Shell SHALL remove the Results_Screen of that Check_Run.
4. THE Scope_Section SHALL list, for each Shipped_Pack in App_Config order, the pack's name and the Citation of each of its law Clauses, then each Not_Checked_Line, then these 3 fixed sentences: "It reads only the text you paste. It does not read web pages, PDFs or photos in this version.", "Your text stays in this page. It is not sent anywhere and not saved." and "It does not contact the business or any agency." (Changed in revision 3, R39.2: the 3 groups sit under their own level 3 headings, "What it checks", "What it does not check" and "Your text", each a list of one level, and a pack's name is a paragraph above the list of its Citations.)
5. THE Shell SHALL make the Check_Button, the Sample_Button and every collapsed card usable with a keyboard alone, with a visible focus indicator.
6. THE Shell SHALL use HTML `button` elements for both buttons, a `label` element for the Paste_Box, headings in order with no level skipped, `blockquote` for quoted law and quoted document text, and lists for lists. (Changed in revision 4: the action buttons are the Guide close button, the Sample_Button and the Check_Button; every Info_Button is a `button` too.)
7. THE Shell SHALL show body text at 16 CSS pixels or larger, with a line height of 1.5 or more.
8. WHEN a Check_Run starts, THE Shell SHALL put the text "Checking" in a live region, and WHEN the Results_Screen is shown, THE Shell SHALL replace it with "Results are ready", so that screen readers announce both.
9. THE Shell SHALL meet WCAG 2.2 level AA colour contrast for every text and verdict colour it uses, and SHALL show every Verdict as text, so that colour is never the only signal.
10. WHERE the person's system asks for reduced motion, THE Shell SHALL use no animation. (Changed in revision 5: Requirement 56 allows short motion of `transform` and `opacity` only under `prefers-reduced-motion: no-preference`; under reduced motion nothing animates or transitions.)

### Requirement 3: Running a check

**User Story:** As a person checking a document, I want the button to run every check on exactly the text I pasted, so that the results are about my document.

#### Acceptance Criteria

1. WHEN the Shell loads, THE Shell SHALL validate every Shipped_Pack of the App_Config with spec 01's `validatePack`, using the browser's local calendar date as the date of validation.
2. IF any Shipped_Pack fails validation, THEN THE Shell SHALL show "This app could not load its rules. Check that your computer's date is right, then reload the page." and SHALL disable the Check_Button.
3. WHEN the person presses the Check_Button, THE Shell SHALL build one Text_Document from the Pasted_Text, with no trimming, no Unicode normalization and no change to line endings.
4. IF the Pasted_Text holds no character outside whitespace, THEN THE Shell SHALL show "Paste the text of a document first." and SHALL run no Check.
5. IF the Pasted_Text is longer than `MAX_DOCUMENT_CHARS` UTF-16 code units, THEN THE Shell SHALL show the message spec 02's `intakeError("document_too_long")` gives and SHALL run no Check.
6. WHEN the Shell accepts a Pasted_Text, THE Shell SHALL, for each Shipped_Pack in App_Config order, build the Extraction_Result with the Deterministic_Extractor and call spec 01's `runPack` once with mode `person`, no Answers and no logger.
7. IF `runPack` returns input errors for a Shipped_Pack, THEN THE Shell SHALL show "We could not check this text with these rules. Try pasting it again." in that pack's Pack_Section and no Verdict_Cards for that pack.
8. THE Shell SHALL give the same Results_Screen for the same App_Config and the same Pasted_Text.

### Requirement 4: Verdict cards

**User Story:** As a person checking a document, I want each card to show the law word for word, where it came from, and the words in my document, so that I can check the result myself.

#### Acceptance Criteria

1. THE Pack_Section SHALL show exactly one Verdict_Card for each Check result in the Report, ordered as D5 states.
2. THE Verdict_Card SHALL show, in this order: the Card_Reading, the Verdict_Label, the Required_Item, the Check's reason as the Report gives it, the evidence of criteria 4 to 6, and then, inside the disclosure of R26.3, each law Clause the Check implements. (Changed in revision 2, D17.)
3. THE Verdict_Card SHALL show for each law Clause its Quoted_Text in a block quote, exactly as the Rule_Pack declares it, then its Citation, then "Text retrieved " followed by its Retrieval_Date, then "Source file: " followed by its source file path.
4. WHEN a Check result holds an accepted Evidence_Passage, THE Verdict_Card SHALL show, under the label "From the document", the Pasted_Text between that passage's start and end offsets, in a block quote.
5. WHEN a Check result holds an accepted Absence_Statement, THE Verdict_Card SHALL show "Not found in the document:" followed by the description of the absent Field, with no block quote, except where R35.4 drops that line.
6. WHEN a Check result is Needs_Human_Review, THE Verdict_Card SHALL show one Reason_Line for each review reason of the result, in the Report's order.
7. WHEN a Needs_Human_Review result quotes guidance Clauses, THE Verdict_Card SHALL show each under the label "Agency guidance, not law", with its Quoted_Text in a block quote, its Citation, its Retrieval_Date and its source file path.
8. WHERE a Check result is Not_Applicable, THE Verdict_Card SHALL be collapsed by default and SHALL show its Card_Reading and Verdict_Label while collapsed.
9. WHEN a Verdict_Card shows a Verdict_Label, THE Verdict_Card SHALL show it as the `verdictLine` of the Check result, unchanged.

### Requirement 5: Card wording

**User Story:** As a person checking a document, I want each card to say in plain words what the text shows, while still naming the verdict exactly, so that I understand it and nothing reads as an accusation.

#### Acceptance Criteria

1. WHEN a Check result is Pass and holds at least one accepted Evidence_Passage, THE Verdict_Card SHALL show the Card_Reading "Found".
2. WHEN a Check result is Possible_Violation and holds at least one accepted Absence_Statement, THE Verdict_Card SHALL show the Card_Reading "Missing".
3. WHEN a Check result is Needs_Human_Review, THE Verdict_Card SHALL show the Card_Reading "Cannot tell".
4. WHEN a Check result is Not_Applicable, THE Verdict_Card SHALL show the Card_Reading "Does not apply".
5. WHEN a Check result is Pass with no accepted Evidence_Passage, or Possible_Violation with no accepted Absence_Statement, THE Verdict_Card SHALL show the Card_Reading "See the clause".
6. THE Shell SHALL show the word "violation", in any letter case, only directly after the word "possible" and one space, outside Quoted_Text and text taken from the Pasted_Text.
7. THE Shell SHALL show no Forbidden_Word outside Quoted_Text and text taken from the Pasted_Text.

### Requirement 6: Reasons for review

**User Story:** As a person checking a document, I want to know why the app could not decide, in plain words, so that I know what to look at.

#### Acceptance Criteria

1. THE Shell SHALL show these Reason_Lines for the review reason codes of spec 01, where "<description>" is the description of the Field the reason names:

   | Code | Reason_Line |
   |---|---|
   | unsure_field | The text does not show this item clearly enough to decide: <description> |
   | scope_not_confirmed | The text does not show whether this rule applies here: <description> |
   | absence_contradicted | The text has words that may be this item, so a person needs to look: <description> |
   | missing_or_invalid_evidence | There are no exact words in the text that settle this item. |
   | model_judgment_only | This result would rest on judgment alone, with no exact words from the text. |
   | low_ocr_confidence | Some words in the scan are hard to read. |
   | guidance_only | Only agency guidance supports this result, and guidance is not law. |
   | check_error | This check could not run. A person needs to look at this item. |

2. IF a review reason that names a Field reaches the Shell without a Field, THEN THE Shell SHALL show the Reason_Line with the part from the colon onward replaced by a full stop.
3. THE test suite SHALL fail if the Reason_Line for `check_error` differs from `CHECK_ERROR_TEXT` in `skeleton/src/reasons.ts`.

### Requirement 7: Results screen and disclaimer

**User Story:** As a person checking a document, I want to be told once and plainly that this is information and not legal advice, so that I know what the results are.

#### Acceptance Criteria

1. WHEN the Shell shows a Results_Screen, THE Results_Screen SHALL contain the Disclaimer_Line exactly once, before the first Pack_Section.
2. THE Results_Screen SHALL show one Pack_Section for each Shipped_Pack, in App_Config order, each headed by the pack's name and jurisdiction.
3. THE Shell SHALL say nothing about what a court or agency may decide.

### Requirement 8: Nothing leaves the page

**User Story:** As a person checking a document, I want my text to stay in my browser, so that no one else sees it.

#### Acceptance Criteria

1. WHILE a Check_Run is in progress, THE Shell SHALL make no Network_Or_Storage_Call.
2. THE built `index.html` of each App SHALL carry a Content-Security-Policy that sets `connect-src 'none'`, `form-action 'none'`, `base-uri 'none'` and `object-src 'none'`, and allows scripts and styles only from the App's own build output.
3. THE built output of each App SHALL load no script, style, font or image from outside its own `dist` folder.
4. THE Shell SHALL keep the Pasted_Text, the Extraction_Results and the Reports only in page memory, and SHALL write none of them to the address bar, a cookie or any browser storage. (Changed in revision 4, D29: the only storage the Shell uses is the Guide flag of R42.3, in `skeleton/browser/help-dom.ts`.) (Changed in revision 5, D35: storage is named only in `skeleton/browser/prefs.ts`, and only for the keys `shall.guide` and `shall.theme`.)
5. THE Shell SHALL log nothing to the browser console about the Pasted_Text, Fields, Evidence_Passages or Reports.

### Requirement 9: The deterministic extractor

**User Story:** As a person checking a document, I want the app to take from my text only what the text proves, so that it never acts on a guess.

#### Acceptance Criteria

1. WHEN the Deterministic_Extractor receives a Text_Document, a Shipped_Pack and its Extraction_Plan, THE Deterministic_Extractor SHALL return an Extraction_Result with exactly one status of found, absent or unsure for every Field the pack declares and no other key, so that `runPack` returns none of the input errors `field_status_missing`, `field_status_extra` or `field_status_malformed`.
2. THE test suite SHALL fail for an Extraction_Plan that does not name exactly one Extraction_Rule for each Field its pack declares, or names a rule for an undeclared Field, or pairs a rule with a value type the rule does not support under Requirements 10 to 13.
3. WHEN the Deterministic_Extractor gives a Field the status found, THE Deterministic_Extractor SHALL set its passage to a Span whose text equals the Text_Document text between the Span's start and end offsets, code unit for code unit.
4. WHEN the Deterministic_Extractor gives a Field the status found, THE value SHALL fit the Field's Value_Shape under spec 02's `fitsShape`; IF it does not, THEN THE Deterministic_Extractor SHALL give the Field the status unsure.
5. WHERE a Field's value type is `money`, `money_range` or `number`, IF the passage Span holds no Passage_Number, under spec 02's `passageNumbers`, equal to each number in the value, THEN THE Deterministic_Extractor SHALL give the Field the status unsure.
6. WHEN an Extraction_Rule finds no place for its Field, THE Deterministic_Extractor SHALL give the Field the status absent only if the Absence_Search for the Field finds no term in the Text_Document, and the status unsure otherwise.
7. WHEN an Extraction_Rule cannot decide between places, values or wordings, THE Deterministic_Extractor SHALL give the Field the status unsure.
8. THE Deterministic_Extractor SHALL call no model and make no Network_Or_Storage_Call.
9. THE Deterministic_Extractor SHALL return deeply equal Extraction_Results for equal Text_Documents, Shipped_Packs and Extraction_Plans.
10. THE test suite SHALL fail if the Deterministic_Extractor takes more than 500 ms for any Shipped_Pack on a Text_Document of 200,000 characters.

### Requirement 10: Statement rule

**User Story:** As a pack author, I want a required statement to count as found only when its exact words are in the text, so that a "Found" card always quotes the law's own wording.

#### Acceptance Criteria

1. THE Statement_Rule SHALL apply only to a Field of value type `text`, and SHALL hold one or more non-empty Quote_Forms.
2. WHEN the Statement_Rule runs, THE Deterministic_Extractor SHALL find the Quote_Places of each Quote_Form with spec 02's Quote_Place method (`findQuotePlaces`).
3. WHEN one or more Quote_Forms have at least one Quote_Place and no Quote_Form gives the cause `split_expansion`, THE Deterministic_Extractor SHALL give the Field the status found, with the Span of the Quote_Place that starts first in the text as its passage (on a tie, the one of the Quote_Form listed first) and that Span's text as its value.
4. IF any Quote_Form gives the cause `split_expansion`, THEN THE Deterministic_Extractor SHALL give the Field the status unsure.
5. THE test suite SHALL fail for a Statement_Rule whose Field's Absence_Search_Terms do not include, for each Quote_Form, at least one run of 3 or more words taken from that Quote_Form.

### Requirement 11: Label line rule

**User Story:** As a pack author, I want to read a labelled line such as a location, a headcount or a price line, so that a scope fact the text states can be used.

#### Acceptance Criteria

1. THE Label_Line_Rule SHALL apply only to a Field of value type `text`, `number` or `location`, and SHALL hold one or more non-empty Labels and a flag that says whether the Line must hold an amount.
2. THE Deterministic_Extractor SHALL count a Line as matching when, after its leading White_Space, its normalized text starts with the normalized text of a Label under the Verbatim normalization, the character after the Label is not a letter or digit, and, where the flag is set, the Line holds a "$" directly followed by a digit.
3. WHEN exactly one Line matches, THE Deterministic_Extractor SHALL give the Field the status found with the Line_Span as its passage and this value: for `text`, the Line_Span text; for `number`, the one Passage_Number in the part of the Line after the Label; for `location`, an object whose `text` is the part of the Line after the Label and an optional colon, with White_Space removed from both ends, and whose `state` is set under criterion 5.
4. IF two or more Lines match, or, for `number`, the part of the Line after the Label holds no Passage_Number or more than one, THEN THE Deterministic_Extractor SHALL give the Field the status unsure.
5. THE Deterministic_Extractor SHALL set `state` to the code of a US state only when the location text names exactly one of the 50 states by its full name as a whole word in any letter case, and names neither "DC", "D.C." nor "District of Columbia" as a whole word; in every other case THE value SHALL have no `state`. The design defines how a name inside a longer name, such as "Virginia" in "West Virginia", is counted, so that "West Virginia" names one state.

### Requirement 12: Pay range rule

**User Story:** As a job seeker, I want the app to find a stated pay range and read its numbers exactly, so that a "Found" card shows the real range.

#### Acceptance Criteria

1. THE Pay_Range_Rule SHALL apply only to a Field of value type `money_range`.
2. THE Deterministic_Extractor SHALL treat as a Range_Candidate each place in the text made of: a "$" that does not directly follow a letter; a run of the Passage_Number form; optional White_Space; a joiner, which is U+002D, U+2013 [EN DASH], U+2014 [EM DASH] or the word "to" in any letter case; optional White_Space; an optional "$"; a second run of the Passage_Number form; and, optionally, White_Space and one Period_Phrase.
3. IF any amount of a Range_Candidate is directly followed by a letter, THEN THE Deterministic_Extractor SHALL give the Field the status unsure.
4. WHEN the text holds one or more Range_Candidates, none with a letter after an amount, and all give the same value, THE Deterministic_Extractor SHALL give the Field the status found with the first Range_Candidate's Span as its passage and a value of `min` and `max` from the two runs, each with currency "USD", and `period` from its Period_Phrase when it has one.
5. IF the Range_Candidates in the text give two or more different values, THEN THE Deterministic_Extractor SHALL give the Field the status unsure.
6. WHEN the text holds no Range_Candidate, THE Deterministic_Extractor SHALL decide the status under R9.6, so that a single amount such as "$25 per hour" with the term "$" in the Absence_Search_Terms gives unsure.

### Requirement 13: Search only rule

**User Story:** As a pack author, I want a Field that needs judgment to be either plainly absent or sent to a person, so that the app never decides it alone.

#### Acceptance Criteria

1. THE Search_Only_Rule SHALL apply to a Field of any value type.
2. WHEN the Search_Only_Rule runs, THE Deterministic_Extractor SHALL give the Field the status absent if the Absence_Search for the Field finds no term in the Text_Document, and the status unsure otherwise.
3. THE Search_Only_Rule SHALL give no Field the status found.

### Requirement 14: Funeral pack

**User Story:** As a person checking a funeral home's general price list, I want to see which required statements it shows, so that I know what to ask about.

#### Acceptance Criteria

1. THE funeral pack SHALL be a Rule_Pack in `apps/funeral/packs/ftc-funeral-rule/` with its Extraction_Plan beside it and its Pack_Spec at `.kiro/specs/04-funeral-pack/`.
2. THE funeral pack SHALL declare exactly 4 Clauses of Kind law, for 16 CFR 453.2(b)(4)(i)(C)(2) (the "general price list" caption), 16 CFR 453.4(b)(2)(i)(A) (the statement that the person may choose only the items they want), 16 CFR 453.3(a)(2)(ii) (the embalming statement) and 16 CFR 453.3(b)(2) (the alternative container statement), each with its Quoted_Text taken from `docs/sources/16-cfr-453_2026-11-15.txt` and the Retrieval_Date 2026-11-15.
3. THE funeral pack SHALL declare one Check for each of the 4 Clauses, and Checks 2 to 4 SHALL each have the caption Field as a Scope_Field.
4. WHEN the caption is found, THE caption Check SHALL propose Pass with the caption as its Evidence_Passage; WHEN the caption is absent or unsure, THE caption Check SHALL propose Needs_Human_Review with a reason that says the text does not show that it is a general price list.
5. WHEN the caption is found and the choose-only statement is found, THE choose-only Check SHALL propose Pass with the statement as its Evidence_Passage; WHEN the caption is found and the statement is absent, THE choose-only Check SHALL propose Possible_Violation with an Absence_Statement for the statement.
6. WHEN the caption is found and the embalming statement is found, THE embalming Check SHALL propose Pass with the statement as its Evidence_Passage; WHEN the caption is found, the statement is absent and a price line for embalming is found, THE embalming Check SHALL propose Possible_Violation with an Absence_Statement for the statement and the price line as an Evidence_Passage; WHEN the statement is absent and no embalming price line is found, THE embalming Check SHALL propose Needs_Human_Review with a reason that says the price list does not show a price for embalming.
7. WHEN the caption is found and the alternative container statement is found, THE alternative container Check SHALL propose Pass with the statement as its Evidence_Passage; WHEN the caption is found, the statement is absent and a price line for direct cremation is found, THE alternative container Check SHALL propose Possible_Violation with an Absence_Statement for the statement and the price line as an Evidence_Passage; WHEN the statement is absent and no direct cremation price line is found, THE alternative container Check SHALL propose Needs_Human_Review with a reason that says the price list does not show a price for direct cremation.
8. THE funeral Extraction_Plan SHALL use the Statement_Rule for the caption and the 3 statements, and the Label_Line_Rule with the amount flag set for the embalming and direct cremation price lines.
9. THE Quote_Forms of each statement SHALL be the statement as the Clause quotes it and, where the Clause allows a stated phrase to be left out or added, that variant; WHERE a statement holds a part the funeral home fills in, such as "(specify containers)", THE Quote_Form SHALL end before that part.
10. THE funeral pack SHALL declare at least one Remedy that relies only on its law Clauses.

### Requirement 15: California pay scale pack

**User Story:** As a job seeker, I want to see whether a California posting states its pay scale, so that I can ask for it.

#### Acceptance Criteria

1. THE California pack SHALL be a Rule_Pack in `apps/pay-range/packs/ca-lab-432-3/` with its Extraction_Plan beside it and its Pack_Spec at `.kiro/specs/05-pay-range-ca-pack/`.
2. THE California pack SHALL declare the Clauses Cal. Lab. Code 432.3(c)(3) and 432.3(m)(1) of Kind law, with Quoted_Text taken from `docs/sources/ca-lab-432.3_2026-11-15.txt`, and the 2 Labor Commissioner FAQ Clauses of the test pack of Kind guidance, with Quoted_Text taken from `docs/sources/guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt`, each with the Retrieval_Date 2026-11-15.
3. THE California pack SHALL declare one Check that implements both law Clauses and has the employer size Field and the work location Field as Scope_Fields, and SHALL declare no Confirmable_Scope_Field.
4. WHEN the employer size is found below 15, THE Check SHALL propose Not_Applicable with the size line as its Evidence_Passage.
5. WHEN the work location is found with a `state` other than "CA", THE Check SHALL propose Not_Applicable with the location line as its Evidence_Passage.
6. WHEN the work location is found with no `state` and its text holds the word "remote" in any letter case, THE Check SHALL propose Needs_Human_Review, quoting the Labor Commissioner's reading on remote positions and saying that it is guidance, not law.
7. WHEN the work location is found with no `state` and its text does not hold the word "remote", THE Check SHALL propose Needs_Human_Review with a reason that says the text does not show whether the job is in California.
8. WHEN the employer size is found at 15 or more, the work location is found with the `state` "CA" and the pay scale is found, THE Check SHALL propose Pass with the pay scale as its Evidence_Passage.
9. WHEN the employer size is found at 15 or more, the work location is found with the `state` "CA" and the pay scale is absent, THE Check SHALL propose Possible_Violation with an Absence_Statement for the pay scale.
10. WHEN the pay scale is unsure, THE Check SHALL propose Needs_Human_Review and MAY quote the 2 FAQ Clauses.
11. THE California Extraction_Plan SHALL use the Pay_Range_Rule for the pay scale and the Label_Line_Rule for the employer size and the work location.
12. THE test-only pack in `skeleton/test/fixtures/packs/ca-432-3-test/` SHALL stay unchanged and unregistered by any App.

### Requirement 16: Washington pay range pack

**User Story:** As a job seeker, I want to see whether a Washington posting states its pay and describes its benefits, so that I can ask for what is not there.

#### Acceptance Criteria

1. THE Washington pack SHALL be a Rule_Pack in `apps/pay-range/packs/wa-rcw-49-58-110/` with its Extraction_Plan beside it and its Pack_Spec at `.kiro/specs/05-pay-range-wa-pack/`.
2. THE Washington pack SHALL declare 3 Clauses of Kind law, for RCW 49.58.110(1)(a)(i) (wage scale or salary range), RCW 49.58.110(1)(a)(ii) (general description of benefits and other compensation) and RCW 49.58.110(3) (employers with 15 or more employees), each with Quoted_Text taken from `docs/sources/wa-rcw-49.58.110_2026-11-15.txt` and the Retrieval_Date 2026-11-15, and SHALL declare no guidance Clause.
3. THE Washington pack SHALL declare a pay Check that implements (1)(a)(i) and (3), and a benefits Check that implements (1)(a)(ii) and (3), each with the employer size Field and the work location Field as Scope_Fields, and SHALL declare no Confirmable_Scope_Field.
4. WHEN the employer size is found below 15, or the work location is found with a `state` other than "WA", THE Washington Checks SHALL propose Not_Applicable with that line as the Evidence_Passage.
5. WHEN the work location is found with no `state`, THE Washington Checks SHALL propose Needs_Human_Review with a reason that says the text does not show whether the job is in Washington.
6. WHEN the employer size is found at 15 or more and the work location is found with the `state` "WA", THE pay Check SHALL propose Pass with the pay range as its Evidence_Passage when the pay range is found, and Possible_Violation with an Absence_Statement when the pay range is absent.
7. WHEN the pay range is unsure, THE pay Check SHALL propose Needs_Human_Review with a reason that says a single amount, a shorthand amount or more than one range needs a person to check.
8. WHEN the employer size is found at 15 or more and the work location is found with the `state` "WA", THE benefits Check SHALL propose Possible_Violation with an Absence_Statement when the benefits Field is absent, and Needs_Human_Review with a reason that says a person needs to check that the posting describes all benefits and other compensation when the benefits Field is unsure.
9. THE Washington Extraction_Plan SHALL use the Pay_Range_Rule for the pay range, the Search_Only_Rule for benefits, and the Label_Line_Rule for the employer size and the work location.

### Requirement 17: Pack specs and registration

**User Story:** As a judge reading the repo, I want each shipped pack to have its own spec that quotes the law and passes the same checks as every other pack, so that adding a law means writing one spec and one module.

#### Acceptance Criteria

1. THE Pack_Spec of each Shipped_Pack SHALL hold one requirement for each law Clause of the pack, with a User Story and EARS acceptance criteria, each criterion citing at least one Clause_Id in the form `[clause:<Clause_Id>]`.
2. THE Pack_Spec of each Shipped_Pack SHALL quote the Quoted_Text of each of its Clauses, and THE test suite SHALL fail if any Quoted_Text does not appear Verbatim in its Pack_Spec's `requirements.md`.
3. THE Pack_Spec of each Shipped_Pack SHALL start with the line "Approved Dec 1, 2026 by the user." after its title.
4. THE test suite SHALL fail if any Shipped_Pack fails spec 01's `validatePack` or spec 01's Repository_Check.
5. THE Apps SHALL register their Shipped_Packs in `apps/funeral/packs/index.ts` and `apps/pay-range/packs/index.ts`, each exporting `packs`, so that spec 01's shared properties and its 200 ms check budget test run against them.
6. THE text of every Shipped_Pack that the Shell shows, outside Quoted_Text, SHALL follow Requirement 18.

### Requirement 18: Copy

**User Story:** As a person checking a document, I want calm, plain words with no alarm, so that I can read the results when I am grieving or tired.

#### Acceptance Criteria

1. THE Shell text, each App_Config, each Sample_Document, each Reason_Line, and each Check reason and Field description of each Shipped_Pack SHALL contain no emoji, no U+2014 [EM DASH], no U+2013 [EN DASH], no U+2212 [MINUS SIGN] and no exclamation mark.
2. THE Shell text and each App_Config SHALL contain no Forbidden_Word, and the word "violation" only directly after "possible" and one space.
3. THE Shell SHALL name the verdicts only as "Pass", "Possible violation", "Needs human review" and "Not applicable", and in the Card_Readings of Requirement 5.

### Requirement 19: Sample documents

**User Story:** As a judge trying the app, I want a sample I can check with one press, so that I see both a found item and a missing item.

#### Acceptance Criteria

1. THE Sample_Document of each App SHALL start with the Sample_Label as its first Line.
2. WHEN the Shell checks the Sample_Document of an App, THE Results_Screen SHALL show at least one Verdict_Card with the Card_Reading "Found" and at least one with the Card_Reading "Missing".
3. THE Sample_Documents SHALL contain no name of a real business or person, no street address, no telephone number, no email address and no web address; WHERE a document of its kind would hold one of these, THE Sample_Document SHALL hold a bracketed placeholder such as "[Business name]".
4. THE test suite SHALL fail if a Sample_Document holds a run of 7 or more digits once spaces, dots, hyphens and brackets are removed, an "@", or the text "http" or "www".

### Requirement 20: Static builds

**User Story:** As a developer, I want each App to build into one static folder with no server and no runtime dependency, so that it can be opened or hosted as plain files.

#### Acceptance Criteria

1. THE repository SHALL add esbuild as its only new dev dependency, pinned to an exact version with no range operator.
2. THE root `package.json` SHALL hold the Build_Scripts `build:funeral` and `build:pay-range`, and a script `build` that runs both.
3. WHEN a Build_Script runs, THE Build_Script SHALL write `apps/<app>/dist/index.html` and the bundled script and style files it loads, from plain TypeScript and HTML. (Changed in revision 5, R47.3: each App folder also holds the Theme_Script, which `index.html` loads first, without `defer`.)
4. THE bundle of each App SHALL include code only from `skeleton/src/`, `skeleton/browser/` and its own App folder, and SHALL include nothing from `skeleton/html/`, `skeleton/repo-check/`, `server/`, any `node:` module, or any package under `node_modules`.
5. THE Apps SHALL use no UI framework, no runtime dependency and no server.
6. WHEN the Site_Build output is served from GitHub Pages or a local static server, THE Apps SHALL work with no other server. (Changed in revision 2, D15: the Apps are not opened from disk.) (Changed in revision 5, R47.3: the Theme_Script is a second classic same-folder script, loaded before the App script.)
7. THE repository SHALL keep `apps/*/dist/` out of Git.

### Requirement 21: Root README

**User Story:** As a judge reading the repo, I want one README that says what Shall is and how to run it, so that I can try it in minutes.

#### Acceptance Criteria

1. THE root `README.md` SHALL say what Shall is, what the skeleton does, and what each App checks, naming its Shipped_Packs and their Citations.
2. THE root `README.md` SHALL give the commands to install, to run the tests with `npx vitest --run`, to run the browser checks, to build each App, both Apps and the site, and to serve the site locally, and SHALL say to open the Apps from the GitHub Pages address or a local server, not from disk. (Changed in revision 2.)
3. THE root `README.md` SHALL list as deferred: spec 02 tasks 14 to 38, Next.js, AWS Amplify, Amazon Textract, Amazon Bedrock, the server, deeds, scope questions, and the New York State pack.
4. THE root `README.md` SHALL contain the Disclaimer_Line and SHALL follow Requirement 18.

### Requirement 22: Steering and hooks

**User Story:** As a developer using Kiro, I want steering and hooks to point at the files this version really has, so that the right rules load and the right checks run.

#### Acceptance Criteria

1. THE `fileMatchPattern` of `.kiro/steering/design-system.md` SHALL match every file under `skeleton/browser/` and every source and HTML file under `apps/funeral/` and `apps/pay-range/`.
2. THE matcher of `.kiro/hooks/pack-spec-check-on-save.json` SHALL match the module file and the Extraction_Plan file of every Shipped_Pack, each `apps/<app>/packs/index.ts`, the `requirements.md` of every Shipped_Pack's Pack_Spec, and the module and `spec/requirements.md` of the test-only pack.
3. THE test suite SHALL fail if the matcher of criterion 2 does not match each of those paths for every registered pack, written with either "/" or "\" as the separator.
4. THE `.kiro/steering/product.md` file SHALL hold, directly after its front matter, a block headed "Shipped for Dec 4" that lists what this spec ships, says that spec 03 is now 03-checks-on-pasted-text and deeds move to a later spec, and marks Next.js, AWS Amplify, Amazon Textract, Amazon Bedrock and the server as later.

### Requirement 23: Evidence and law apart

**User Story:** As a person checking a document, I want to tell at a glance which words came from my document and which came from the law, so that I trust what the card says.

Approved Dec 2, 2026 by the user.

#### Acceptance Criteria

1. THE Verdict_Card SHALL show text taken from the Pasted_Text only in a block labelled "From the document", and SHALL show that block only when the result holds an accepted Evidence_Passage.
2. THE Verdict_Card SHALL show law Clause text only in a block labelled "The law says", and guidance Clause text only in a block labelled "Agency guidance, not law".
3. THE Verdict_Card SHALL show an Absence_Statement outside both blocks.

### Requirement 24: Results summary

**User Story:** As a person checking a document, I want the page to take me to the results and tell me the counts first, so that I know at once what to read.

Approved Dec 2, 2026 by the user.

#### Acceptance Criteria

1. WHEN the Shell shows a Results_Screen, THE Results_Screen SHALL start with a Summary_Line that lists, in the order of D5, each Verdict with at least one card as its count, one space and its exact name in lower case, joined by a comma and a space; WHEN no card is shown, THE Summary_Line SHALL be "No check could run." (Changed in revision 3: the Results_Screen keeps this line as `summary` in its data, and shows it as the Headline and the line under it of R35.) (Changed in revision 5, R52.1: the Results_Screen starts with the level 2 heading "Results", then the Summary_Line container.)
2. WHEN the Shell shows a Results_Screen after the Check_Button is pressed, THE Shell SHALL scroll the Summary_Line into view and move keyboard focus to it. (Changed in revision 5, R52.4: at 1024 CSS pixels and wider focus moves to the Summary_Line without scrolling; below that the Shell scrolls it into view with a 1rem margin.)

### Requirement 25: Layout

**User Story:** As a person on a wide screen, I want my text and the results side by side, so that I can compare them.

Approved Dec 2, 2026 by the user.

#### Acceptance Criteria

1. WHERE the viewport is 1024 CSS pixels wide or wider, THE Shell SHALL show the Paste_Box column on the left and the Results_Screen on the right.
2. WHERE the viewport is narrower than 1024 CSS pixels, THE Shell SHALL show one column.
3. WHEN the sample has been checked, THE page SHALL not scroll sideways at 1440 and at 390 CSS pixels wide.

### Requirement 26: Card lead

**User Story:** As a person checking a document, I want each card to say first what it found and what the law asks for, so that I can read the long clause only when I need it.

Approved Dec 2, 2026 by the user.

#### Acceptance Criteria

1. THE Verdict_Card SHALL show the line "What the law asks for: " followed by its Check's Required_Item, after the Verdict_Label.
2. THE Shell SHALL take the Required_Item from the pack's Field declarations only, so that an App adds no text for it.
3. THE Verdict_Card SHALL put its "The law says" and "Agency guidance, not law" blocks inside a disclosure whose summary is "Show the full clause", collapsed by default.

### Requirement 27: Sample prompt

**User Story:** As a judge or a first-time visitor, I want the sample offered before the paste box, so that I can try the app with no document of my own.

Approved Dec 2, 2026 by the user.

#### Acceptance Criteria

1. THE Shell SHALL show, above the Paste_Box, the text "No document at hand?" followed by the Sample_Button "Use the sample". (Changed in revision 5: the text is the App_Config's `samplePrompt`, R49.5.)
2. THE Sample_Button SHALL be an HTML button with a visible border and the same size as the Check_Button. (Changed in revision 5, R53.2: the Sample_Button is a text button, underlined with no border, at least 44 CSS pixels tall; the Check_Button is the one filled control.)

### Requirement 28: Dark theme

**User Story:** As a person reading at night or with a dark system setting, I want a dark page, so that it is easy on my eyes.

Approved Dec 2, 2026 by the user.

#### Acceptance Criteria

1. WHERE the person's system asks for a dark colour scheme, THE Shell and the Root_Page SHALL use the dark colour set. (Changed in revision 5, R47: the second set is the Night_Set on `html[data-theme="night"]`, chosen by the Theme_Toggle, not by `prefers-color-scheme`.)
2. THE test suite SHALL fail if any text, border or focus colour of either colour set has a contrast ratio below 4.5 to 1 with that set's background.
3. THE test suite SHALL fail if any colour of the styles is written outside the 2 colour sets, except white text on the Accent_Colour.

### Requirement 29: Root page and footer

**User Story:** As a judge, I want one page that shows the two apps on one skeleton, so that I see the Skeleton Crew idea first.

Approved Dec 2, 2026 by the user.

#### Acceptance Criteria

1. THE Site_Build SHALL write a Root_Page with one card per App with the App's title, its one sentence on who it is for, and a link to the App. (Changed in revision 3: the level 1 heading is "Shall" and the page follows R38.1; the cards sit under the level 2 heading "One skeleton, two apps".) (Changed in revision 5: the Root_Page follows R54.1, with one Panel per App and the level 1 heading "Hold a document up to the law".)
2. THE Shell SHALL end each App page with a footer that names the Shall skeleton and links to the other App and to the Root_Page, using links the App_Config lists.
3. THE Root_Page SHALL carry the Content-Security-Policy of R8.2, SHALL load no script, and SHALL load only files inside `dist/`. (Changed in revision 4, D28: it loads one script, the Help_Script, from `dist/`.) (Changed in revision 5: it also loads the Theme_Script, and its only link to another site is the Fact's source address, a plain link that makes no request.)
4. THE Site_Build SHALL write each App to `dist/<app>/` with the same three files as its Build_Script. (Changed in revision 5: each App folder also holds the Theme_Script, and so does `dist/`.)

### Requirement 30: GitHub Pages

**User Story:** As the entrant, I want a workflow that publishes the site, so that judges have a live address.

Approved Dec 2, 2026 by the user.

#### Acceptance Criteria

1. THE repository SHALL hold `.github/workflows/pages.yml`, which on a push to `main` and on demand installs the dependencies, runs the type check and the tests, runs the Site_Build, and publishes `dist/` with the GitHub Pages actions.
2. THE workflow SHALL use no secret, and SHALL ask only for the permissions `contents: read`, `pages: write` and `id-token: write`.
3. THE root `README.md` SHALL give the GitHub Pages address, https://usv240.github.io/shall/, the address of each App under it, and the repository address, https://github.com/usv240/shall. (Changed Dec 2, 2026: the user gave the addresses, so the placeholder is gone.)

### Requirement 31: Browser checks

**User Story:** As a person who uses a keyboard or a screen reader, I want the pages checked in a real browser, so that they work for me.

Approved Dec 2, 2026 by the user.

#### Acceptance Criteria

1. THE repository SHALL run browser checks with Playwright from `e2e/` through the script `test:browser`, served by a local static server on `127.0.0.1`, apart from the Vitest suite.
2. THE browser checks SHALL reach, with the Tab key alone, the Sample_Button, the Paste_Box, the Check_Button, every disclosure summary and every link of each App, and every link of the Root_Page, each with a visible focus outline.
3. THE browser checks SHALL find no axe finding of impact serious or critical on each App before and after checking the sample, and on the Root_Page, in the light and the dark colour sets.
4. WHERE reduced motion is asked for, THE browser checks SHALL find no running animation and no transition on each App after checking the sample.
5. THE browser checks SHALL record every request a page makes and SHALL fail on any request for a file other than the page's own files. (Changed in revision 4: the Root_Page's own files are `index.html`, `app.css` and the Help_Script.) (Changed in revision 5: each page's own files also include its `theme.js`.) (Changed Dec 4: each page also logs no console error and asks for no `/favicon.ico`, because its icon is an inline `data:` SVG placed before the Content-Security-Policy, which stays as it is.)
6. THE browser checks SHALL test R25.1 to R25.3 at 1440 and 390 CSS pixels wide.

### Requirement 32: Mapped normalization fast path

**User Story:** As a maintainer, I want proof that the fast path of the mapped normalization changes nothing, so that every passage still points at the right words.

Approved Dec 2, 2026 by the user.

#### Acceptance Criteria

1. THE skeleton SHALL export `normalizeMappedFull`, which runs every grapheme cluster through `Intl.Segmenter`, beside `normalizeMapped`, which uses the ASCII fast path.
2. THE test suite SHALL fail if, for any generated text that mixes ASCII, letters outside ASCII, combining marks, emoji, U+000D, U+000A and U+000D U+000A, `normalizeMapped` and `normalizeMappedFull` differ in their text or in any start or end offset, or one returns null and the other does not.

### Requirement 33: Continuous integration

**User Story:** As the entrant, I want every push checked in full on GitHub, so that the whole suite runs without this computer's memory.

Approved in advance Dec 2, 2026 by the user (revision 3).

#### Acceptance Criteria

1. THE repository SHALL hold the CI_Workflow, which on every push to any branch runs on `ubuntu-latest` with Node 24, installs the dependencies with `npm ci`, and runs `npm run typecheck`, `npx vitest --run`, the Chromium browser of Playwright, `npm run test:browser` and `npm run build`.
2. THE CI_Workflow SHALL use no secret and SHALL ask only for the permission `contents: read`.
3. THE CI_Workflow SHALL keep the screenshots of the browser checks as a run artifact, also when a step fails.
4. THE `.github/workflows/pages.yml` file SHALL stay as revision 2 left it.

### Requirement 34: README for judges and the rules

**User Story:** As a judge, I want the README to tell me how to try the apps, what third-party material they use and how Kiro built them, so that I can score the entry quickly.

Approved in advance Dec 2, 2026 by the user (revision 3).

#### Acceptance Criteria

1. THE root `README.md` SHALL have "Judges: try it" as its first level 2 section, which gives the 3 live addresses, says that no login is needed, says to press "Use the sample" and then "Check", says what each of the 4 verdicts means, and says that nothing leaves the page.
2. THE root `README.md` SHALL have a section "Third-party material and pre-existing work" that lists every package in the `dependencies` and `devDependencies` of the root, `skeleton` and `server` `package.json` files with its version and the licence its installed `package.json` names; each file in `docs/sources/` with its URL, its retrieval date and its public domain or licence status; the fonts and assets used; and the statement that all code was written from Nov 15, 2026, the date of the first commit, inside the Oct 30 to Dec 4, 2026 submission period, with no pre-existing code beyond the listed packages.
3. THE test suite SHALL fail if a package or a file in `docs/sources/` is missing from that section, or if a listed licence differs from the installed package's.
4. THE root `README.md` SHALL have a section "How Kiro built this" that points, one line each, to `.kiro/specs/`, `.kiro/hooks/`, `.kiro/steering/`, `.kiro/agents/` and `.kiro/EVIDENCE.md`.

### Requirement 35: Results at a glance

**User Story:** As a person checking a document, I want the result count to be the first thing I see, so that I know at once whether anything needs my attention.

Approved in advance Dec 2, 2026 by the user (revision 3).

#### Acceptance Criteria

1. WHEN the Results_Screen holds at least one Possible_Violation card, THE Headline SHALL be the count of those cards, one space and "possible violation", with the count at the display size of the type scale and in the possible violation colour.
2. WHEN the Results_Screen holds cards and no Possible_Violation card, THE Headline SHALL be "No possible violation found", in the pass colour; WHEN it holds no card, THE Headline SHALL be "No check could run."
3. WHEN another Verdict has at least one card, THE Summary_Line container SHALL show under the Headline one line that lists each such Verdict as in R24.1, in the order of D5; otherwise it SHALL show no such line. The Headline and that line SHALL name Verdicts only by the names in `legal.md`, in lower case.
4. WHEN the description of an absent Field equals the card's Required_Item, THE Verdict_Card SHALL not show the "Not found in the document:" line, so that no card says the same sentence twice. The Card_Reading "Missing", the line "What the law asks for: " with the Required_Item, and the list of R36.5 still state the absence.

### Requirement 36: The document beside its verdicts

**User Story:** As a person checking a document, I want to see my own text next to the cards with each quoted passage marked, so that I can see where each result comes from.

Approved in advance Dec 2, 2026 by the user (revision 3).

#### Acceptance Criteria

1. WHEN the Shell shows a Results_Screen, THE Shell SHALL hide the Sample_Button, the Paste_Box and the Check_Button, and SHALL show in their place the Document_View, which holds the Pasted_Text, read-only and unchanged.
2. THE Results_Screen SHALL give each Verdict_Card its Card_Number, and THE Verdict_Card SHALL show it.
3. FOR each accepted Evidence_Passage a card shows under "From the document", THE Document_View SHALL show the Pasted_Text between its offsets as a Highlight, preceded by a link that shows the card's Card_Number and leads to the card.
4. THE Verdict_Card SHALL show, after each of its passages, a link that leads to that passage's Highlight. WHEN a person activates a link of criterion 3 or 4, THE Shell SHALL move keyboard focus to its target and scroll it into view, without changing the address bar. Each link SHALL be reachable with the Tab key and show a visible focus outline.
5. WHEN any card holds an accepted Absence_Statement, THE Document_View SHALL start with "Not in this document:" and a numbered list of each absent item's description, numbered with its card's Card_Number and linked to that card.
6. THE Document_View SHALL hold a button "Edit the text". WHEN it is pressed, THE Shell SHALL show the Paste_Box again with the Pasted_Text kept, clear the Results_Screen, the Document_View and the live region, and move focus to the Paste_Box. (Changed in revision 5, R50.1: clearing the Results_Screen brings back the Checklist.)
7. WHERE the viewport is narrower than 1024 CSS pixels, THE Document_View SHALL follow the Results_Screen; WHERE it is 1024 CSS pixels or wider, THE Document_View SHALL sit in the left column.
8. THE Shell SHALL build the Document_View from the Results_Screen and the Pasted_Text alone, in `skeleton/browser/`, so that an App adds no code for it.

### Requirement 37: Type with intent

**User Story:** As a person reading a card, I want the law's own words to look different from what the app says, so that I can tell them apart without reading the labels.

Approved in advance Dec 2, 2026 by the user (revision 3).

#### Acceptance Criteria

1. THE styles SHALL set Law_Words in a serif system font stack, and every other text in the sans system font stack of R2.7.
2. THE styles SHALL load no font: no `@font-face` and no `url(`, and no build output SHALL hold a font file.
3. THE styles SHALL keep a left rule on every block quote of words from the document.
4. THE styles SHALL write every `font-size` as one custom property of one type scale, defined once in the `:root` rule of `skeleton/browser/shell.css`, which both Apps and the Root_Page load.

### Requirement 38: A root page that shows the skeleton

**User Story:** As a judge, I want the first page to show what Shall does and how little each app adds to the skeleton, so that I understand the entry in one read.

Approved in advance Dec 2, 2026 by the user (revision 3).

#### Acceptance Criteria

1. THE Root_Page SHALL show, in this order: the level 1 heading "Shall"; each App's Featured_Clauses with each "shall" and "must" marked, each with its Citation and "Text retrieved " and its Retrieval_Date; the sentence "Each clause says what a business shall do. Shall checks whether the document does."; one card per App with its title, its sentence on who it is for, each Shipped_Pack's name and law Citations, and a link "Open" to the App; the section "One skeleton"; the section "Add a law in four steps"; the scope sentences of R2.4; and the Disclaimer_Line once. (Changed in revision 5: the order is that of R54.1.)
2. THE App_Config SHALL name one Featured_Clause per Shipped_Pack, by Clause_Id of a law Clause; IF an excerpt is given and does not appear Verbatim in that Clause's Quoted_Text, or holds neither "shall" nor "must", THEN `checkAppConfig` SHALL report it and the Site_Build SHALL fail.
3. THE section "One skeleton" SHALL show, drawn in HTML and CSS with no image, each Skeleton_Part with its number of lines, which the Site_Build counts from the files in the esbuild metafile of each App: the Extractor, bundled files under `skeleton/src/extract/`; the Check engine, the other bundled files under `skeleton/src/`; the Browser shell, bundled files under `skeleton/browser/` and `shell.css`; and for each App its Rule packs, bundled files under `apps/<app>/packs/`, and its Page settings, bundled files under `apps/<app>/src/` and `apps/<app>/index.html`. (Changed in revision 5: the section is the Skeleton_Plate "The skeleton both apps share" of R54.4, with the same counts.)
4. THE section "Add a law in four steps" SHALL hold the same 4 steps as the section "Add a law" of the root `README.md`.
5. THE Root_Page SHALL keep R29.3, use the colour sets of R28 and the type scale of R37, and not scroll sideways from 390 to 1440 CSS pixels wide.

### Requirement 39: The frame and the visual checks

**User Story:** As a person on any screen, I want the page edges to line up and the lists to read plainly, so that the page looks finished.

Approved in advance Dec 2, 2026 by the user (revision 3).

#### Acceptance Criteria

1. THE footer's content SHALL start and end at the same left and right edges as the main content of its page, at 390, 768 and 1440 CSS pixels wide, within 1 pixel. (Changed in revision 5: the same holds for the Header_Band's content.)
2. THE Scope_Section SHALL hold no list inside a list item.
3. THE browser checks SHALL check the Root_Page and each App at 390, 768 and 1440 CSS pixels wide (changed in revision 4: and at 320, R43.4), in the light and the dark colour set, before and after checking the sample: no sideways scroll, criterion 1, and a screenshot attached to the run.
4. THE browser checks SHALL check, after checking the sample: the Headline's size and colour (R35.1); the Document_View's place (R36.7); one Highlight per passage with the card's number (R36.3); both links of R36.4 by keyboard; the serif Law_Words and the sans document quotes (R37.1); and "Edit the text" (R36.6).
5. THE axe checks of R31.3 SHALL also run on the Document_View, and SHALL find no violation of any impact on any page.

### Requirement 40: Clause auditor agent

**User Story:** As the entrant, I want a custom Kiro agent that audits the clause text, the verdict names and the citations, so that a second reader checks the legal rules.

Approved in advance Dec 2, 2026 by the user (revision 3).

#### Acceptance Criteria

1. THE repository SHALL hold the Clause_Auditor in the agent format the Kiro CLI reads, and `kiro-cli agent validate` SHALL accept it.
2. THE Clause_Auditor's prompt SHALL ask it to check that every pack requirement quotes its Clause Verbatim from `docs/sources/`, that every verdict string in the Apps and the Shell matches `legal.md`, and that every Citation the UI shows resolves to a file in `docs/sources/`, and to write a report; its tools SHALL let it read files and not write them.
3. THE report of one run SHALL be saved at `docs/agent-runs/clause-auditor-2026-12-02.md` and logged with `scripts/evidence.mjs`.
4. EACH finding of the report SHALL be fixed or have its reason recorded in `tasks.md`.

### Requirement 41: Info buttons

**User Story:** As a judge or a first-time visitor, I want a small "i" next to every word I might not know, so that I can understand each part of the page without leaving it.

Approved in advance Dec 3, 2026 by the user (revision 4).

#### Acceptance Criteria

1. THE Shell SHALL build every Info_Button and its Info_Tip with one function in `skeleton/browser/info.ts`, and the App pages, the Results_Screen, the Document_View and the Root_Page SHALL use only that function for them.
2. AN Info_Button SHALL be an HTML `button` of type `button` with the accessible name "About " followed by its Info_Term, its Info_Text in `data-info`, no text of its own, no `title` attribute, and a size of at least 24 by 24 CSS pixels; IT SHALL be followed by its Info_Tip, an empty element with `role="status"`. No element the Shell or the Root_Page renders SHALL carry a `title` attribute.
3. WHEN the pointer rests on an Info_Button or its Info_Tip, WHEN the Info_Button takes keyboard focus, or WHEN it is pressed by click, tap, Enter or Space, THE Shell SHALL show its Info_Text in its Info_Tip. A press SHALL never close an open Info_Tip.
4. WHEN Escape is pressed, WHEN the person taps or clicks outside every Info_Button and Info_Tip, or WHEN focus leaves the Info_Button, THE Shell SHALL close the open Info_Tip. WHEN the pointer leaves an Info_Tip that a press did not open, THE Shell SHALL close it. At most one Info_Tip SHALL be open at a time.
5. AN open Info_Tip SHALL start below the bottom of its Info_Button, so that it covers neither the button nor the words before it, and SHALL stay inside the viewport from left to right at every width from 320 CSS pixels.
6. EACH Info_Text SHALL be plain words in 1 or 2 sentences of fewer than 30 words in all, SHALL pass the checks of P7, and SHALL be kept in `skeleton/browser/shell-text.ts` or, for an App's own terms, in its App_Config.
7. THE Shell SHALL show an Info_Button next to: each Info_Term of the App_Config in the App_Config sentence; the Sample_Button, the Paste_Box label and the Check_Button; every level 2 and level 3 heading; the Headline, the line under it, the Results heading and the Disclaimer_Line; each Pack_Section heading; on every Verdict_Card, its Card_Number, its Card_Reading, its Verdict_Label, "What the law asks for: ", "From the document", "Not found in the document:", its list of Reason_Lines, "The law says", "Agency guidance, not law", and each Citation, "Text retrieved " line and "Source file: " line; in the Document_View, "Not in this document:" and "Edit the text".
8. THE Root_Page SHALL show an Info_Button next to: every level 2 and level 3 heading; each Featured_Clause's Citation, its "Text retrieved " line and its excerpt note; the line that explains the marked words; each pack name; each Skeleton_Part name and each line count; each "Open" link; the terms "Pack_Spec", "EARS requirement" and "extraction plan" in the four steps; and the Disclaimer_Line. (Changed in revision 5: the "Open" links are gone; their Info_Buttons sit after the Panel action links, R54.2.)
9. THE App_Config SHALL hold a list of Info_Terms, each with its Info_Text; IF a term is blank or does not appear in the App_Config sentence, or its Info_Text breaks criterion 6, THEN `checkAppConfig` SHALL report it and the Site_Build SHALL fail.

### Requirement 42: The "New here?" guide

**User Story:** As a first-time visitor, I want three short steps above the main button, so that I know what the page does, what to press and how to read the result.

Approved in advance Dec 3, 2026 by the user (revision 4).

#### Acceptance Criteria

1. THE App page SHALL show the Guide between the App_Config sentence and the line "No document at hand?", and THE Root_Page SHALL show it first in its main content, above the Main_Action. The Guide SHALL hold the level 2 heading "New here?", an ordered list of exactly 3 steps (what the page does, what to press, how to read the result), and the button "Close the guide". (Changed in revision 5: the line is the App_Config's sample line of R49.5.)
2. WHEN "Close the guide" is pressed, THE Shell SHALL remove the Guide, SHALL put in its place the line "The guide is closed. It stays closed until you close this tab." in an element with `role="status"` that is for screen readers only and takes no space, and SHALL move focus to the main action below it, so that no box is left, every other element lands where a load with the Guide closed puts it, and the browser records no layout shift that the click did not cause, at 390, 768 and 1440 px. (Changed Dec 3, 2026, bug fix: keeping the Guide's height left a tall empty box.)
3. WHEN "Close the guide" is pressed, THE Shell SHALL keep the Guide flag of D29; WHILE it is set, THE App pages and THE Root_Page SHALL show no Guide on a later load in that tab, and the Root_Page SHALL hide it before the first paint.
4. IF the browser refuses the storage, THEN THE Guide SHALL still close on that page.
5. THE test suite SHALL fail if any Shell or App source names browser storage outside `skeleton/browser/help-dom.ts`, or if that file uses it for anything but reading and writing the Guide flag. (Changed in revision 5, D35: the file is `skeleton/browser/prefs.ts`, and it may read and write the Guide flag and the Theme_Flag only.)

### Requirement 43: Established principles, checked

**User Story:** As a judge, I want the page to follow known usability and accessibility rules, each tied to a test, so that the design is checked and not claimed.

Approved in advance Dec 3, 2026 by the user (revision 4).

#### Acceptance Criteria

1. THE design SHALL hold one table that lists each principle applied (Nielsen's heuristics of visibility of system status, match with the real world, recognition rather than recall, error prevention, error recovery and help in context; WCAG 2.2 AA target size, focus not obscured, contrast and reflow; one primary action per screen; plain-language results first with details on demand), where the page meets it, and the title of the test that checks it; THE test suite SHALL fail if a test title the table names is not in a test file.
2. THE browser checks SHALL fail if any button, `summary` or link that is not inside a sentence is smaller than 24 by 24 CSS pixels, on every page before and after checking the sample (WCAG 2.2, 2.5.8).
3. THE browser checks SHALL fail if, for any element that takes focus by the Tab key on every page before and after checking the sample, no part of the element lies in the viewport, or the topmost element at the centre of its part in the viewport is neither it nor inside it (WCAG 2.2, 2.4.11, which asks that a focused element is not entirely hidden).
4. THE browser checks SHALL fail if any page scrolls sideways at 320 CSS pixels wide, before and after checking the sample and with an Info_Tip open (WCAG 2.2, 1.4.10).
5. THE browser checks SHALL fail unless each App page in its paste state shows exactly one control filled with the Accent_Colour, the Check_Button, and every other state and the Root_Page show at most one.

### Requirement 44: Info buttons in the browser

**User Story:** As the entrant, I want the info buttons checked in a real browser, so that hover, focus, Enter, tap, Escape and the tap outside are known to work.

Approved in advance Dec 3, 2026 by the user (revision 4).

#### Acceptance Criteria

1. THE browser checks SHALL check on each page, before and after checking the sample: hover, focus, Enter and tap each open an Info_Tip with its Info_Text; Escape and a tap outside each close it; focus moving away closes it; at most one is open.
2. THE browser checks SHALL check R41.5 for every Info_Button of each page at 320 and 1440 CSS pixels wide.
3. THE browser checks SHALL check R42.2 and R42.3 on each page: the Main_Action does not move when the Guide closes, focus is on the status line, and after a reload in the same tab no Guide is shown, while a new tab shows it.
4. THE axe checks of R31.3 SHALL also run with an Info_Tip open and with the Guide closed, and SHALL find no violation of any impact.

### Requirement 45: Judge audit

**User Story:** As the entrant, I want an audit of the live site, the README and `.kiro/` against the judging criteria and the submission rules, so that I know where points could be lost.

Approved in advance Dec 3, 2026 by the user (revision 4).

#### Acceptance Criteria

1. THE repository SHALL hold `docs/agent-runs/judge-audit-2026-12-03.md`, which scores each of the 5 judging criteria of the hackathon rules (Potential Impact, Technological Implementation, Design, Innovation, Presentation) out of 5 with its reason, lists every submission requirement with its state, lists every place a judge could take points off, and says what was fixed and what was not, with the reason.
2. THE Clause_Auditor SHALL be run once more over the revision 4 copy with `--v3`, its report saved at `docs/agent-runs/clause-auditor-2026-12-03.md` and logged with `scripts/evidence.mjs`, and each finding fixed or its reason recorded in `tasks.md`.
3. THE test suite SHALL fail if either file is missing, or if the audit lacks a score out of 5 for any of the 5 criteria.

### Requirement 46: Byte budgets

**User Story:** As a person on a slow connection, I want the pages to stay small, so that they load fast.

Approved in advance Dec 3, 2026 by the user (revision 4, D32).

#### Acceptance Criteria

1. THE Site_Build output SHALL keep these budgets, in bytes: each App's `index.html` at most 1,000, each App's `app.js` at most 100,000, every `app.css` at most 14,000, the Root_Page's `index.html` at most 20,000, the Help_Script at most 8,000, and all of `dist/` at most 260,000. (Changed in revision 5: each Theme_Script at most 1,000.)
2. THE test suite SHALL fail if any budget of criterion 1 is passed.

### Requirement 47: Light first, Night reading on request

**User Story:** As a person reading at a kitchen table in daylight, I want every page to open in the light colours, with a plain way to switch to darker colours, so that the page is easy to read where I am.

Approved in advance Dec 3, 2026 by the user (revision 5, D34, D35).

#### Acceptance Criteria

1. WHEN a page of the site is first loaded in a tab, THE page SHALL use the Light_Set, whatever `prefers-color-scheme` says.
2. EVERY page header SHALL hold one Theme_Toggle, `button#theme-toggle.theme-toggle[type=button][aria-pressed]`, with the visible text "Night reading" and `aria-pressed="false"` in the Light_Set and `"true"` in the Night_Set. WHEN it is pressed, THE page SHALL switch to the other set at once, with no colour transition.
3. WHEN the Theme_Toggle is pressed, THE Shell SHALL keep the choice for the tab only, as the Theme_Flag (absent means light), and EVERY page of the site in that tab SHALL apply it before the first paint, through the Theme_Script.
4. IF the browser refuses the storage, THEN THE Theme_Toggle SHALL still switch the set on that page.
5. THE Night_Set SHALL hold the values of the revision 2 dark set, selected by `html[data-theme="night"]` and not by `@media (prefers-color-scheme: dark)`. `:root` SHALL set `color-scheme: light` and `[data-theme="night"]` SHALL set `color-scheme: dark`.

### Requirement 48: The person's moment

**User Story:** As a grieving family member or a job seeker, I want the page to open on my situation, so that I know at once that it is for me and what it will do.

Approved in advance Dec 3, 2026 by the user (revision 5, D36).

#### Acceptance Criteria

1. EACH App page and the Root_Page SHALL open with a Header_Band in the page's Accent_Colour that holds, in order: a top row with the wordmark and the Theme_Toggle; the level 1 heading; the Moment; on an App whose App_Config has a Fact, the Fact line with its source; and on an App page, its Featured_Clauses with "shall" and "must" marked, each with its Citation, its "Text retrieved " line and, for an excerpt, the note "Part of the clause, word for word.".
2. ON an App page, THE wordmark SHALL be a link `a.home` with the text "Shall", the accessible name "Shall: one skeleton, two apps" and `href="../"`. ON the Root_Page it SHALL be plain text.
3. EACH Moment, Fact and Panel line SHALL be plain words in second person, never a testimonial, SHALL pass the checks of P7, and each of its sentences SHALL have fewer than 30 words.
4. IF a Moment line is blank or has a sentence of 30 words or more, or a Fact's text is blank, or its source address does not start with `https://`, or that address does not appear in `docs/brief.md` or `docs/sources.md`, THEN `checkAppConfig` (and, for the file check, the Site_Build) SHALL report it and the Site_Build SHALL fail.

### Requirement 49: Two distinct Apps on one skeleton

**User Story:** As a judge, I want the 2 Apps to feel like 2 products made for 2 different people, so that I can see what the shared skeleton makes possible.

Approved in advance Dec 3, 2026 by the user (revision 5, D37).

#### Acceptance Criteria

1. THE App_Config SHALL hold `voice` (`"law"` or `"ui"`), `moment`, an optional `fact`, `pasteLabel`, `pasteHint`, `samplePrompt`, `checkLabel`, `nextSteps`, `feature` and `rootPanel`, and THE Shell SHALL read each App's own words from them and never from an App name in skeleton code.
2. WHERE `voice` is `"law"`, THE Header_Band SHALL set its level 1 heading and Moment in `--font-law`, in one column at most 44rem wide. WHERE `voice` is `"ui"`, THE Header_Band SHALL set them in `--font-ui`, with the Featured_Clauses in a second column at 1024 CSS pixels and wider.
3. WHERE the App_Feature is `print`, THE Results_Screen SHALL show, after the Headline, a secondary button with the App_Config's label. WHEN it is pressed, THE Shell SHALL open every `details` in the Results_Screen and the Document_View, call `window.print()`, and on `afterprint` close the ones it opened. THE print styles SHALL show the Header_Band's level 1 heading, the Headline, the Disclaimer_Line, every card open, the Document_View and the Scope_Section, SHALL hide the Theme_Toggle, the wordmark link, the Guide, the Info_Buttons, the buttons, "Edit the text" and the footer links, and SHALL use the Light_Set.
4. WHERE the App_Feature is `lead`, THE Results_Screen SHALL show after the Headline `div.lead` with `p.lead-label` (the App_Config's heading, with an Info_Button) and the document's own words for the first Check id in `checkIds` whose card is not Not_Applicable: for a Pass card, its first passage in `blockquote[data-quote="document"]` at `--size-h2` with its "Show in your document" link; for a Possible_Violation card, the line "No pay range found in the text."; for a Needs_Human_Review card, that card's reason. IF every listed card is Not_Applicable, THEN THE Results_Screen SHALL show no Lead.
5. THE Paste_Box label SHALL be `pasteLabel`, the hint `p#paste-hint` SHALL be `pasteHint` and be named by `aria-describedby` on the Paste_Box, the sample line SHALL start with `samplePrompt`, and the Check_Button text SHALL be `checkLabel`. THE Guide's steps SHALL name the Check_Button by `checkLabel`.

### Requirement 50: The law's checklist and the scope beside the results

**User Story:** As a first-time visitor, I want to see what the law asks the document to show before I press anything, and how much of the law each result covers, so that I know what the page looks for and what it leaves out.

Approved in advance Dec 3, 2026 by the user (revision 5, D38).

#### Acceptance Criteria

1. BEFORE any Check_Run, and again WHEN the Results_Screen is cleared, THE results column SHALL show `section.checklist`: the level 2 heading "What the law asks the document to show" with an Info_Button; then for each Shipped_Pack in App_Config order its name and an ordered list with one item per Check in pack order, each with the Check's Required_Item, the Citations of the law Clauses it implements, and the words "Not checked yet"; then the line `Press "<checkLabel>" to check your document against each line.`
2. WHEN a Results_Screen is shown, EACH Pack_Section SHALL show under its heading the line `This checks <n> clauses of this law, not all of it.` (with `1 clause` when n is 1), where n is the number of law Clauses of that Shipped_Pack, followed by the link "What is not checked" to the Scope_Section, which moves focus without changing the address bar.
3. IF the App_Config sentence does not state the number of law Clauses of its Shipped_Packs as `<n> clauses` (or `1 clause`), THEN `checkAppConfig` SHALL report `clause_count_mismatch` and the Site_Build SHALL fail.

### Requirement 51: A next step on each possible violation

**User Story:** As a person who has found a possible violation, I want to know one thing I can do myself, with the law's own words, so that I can act without being told what an agency would decide.

Approved in advance Dec 3, 2026 by the user (revision 5, D39).

#### Acceptance Criteria

1. WHEN a Possible_Violation card's Check has a Next_Step in `nextSteps`, THE card SHALL show, after its evidence and before "Show the full clause", `div.next-step` with `p.label` "What you can do" and an Info_Button, a paragraph with the Next_Step's text, and `blockquote[data-quote="law-excerpt"]` with its quote, followed by the Citation of the Clause it comes from and the note "Part of the clause, word for word.".
2. IF a Next_Step names a Check that does not exist, or its quote is not a Verbatim substring of the Quoted_Text of a law Clause that Check implements, or its text or quote is blank, THEN `checkAppConfig` SHALL report it and the Site_Build SHALL fail.
3. THE Shell SHALL show no Next_Step on a Pass, Needs_Human_Review or Not_Applicable card.

### Requirement 52: Results in order of importance

**User Story:** As a tired person, I want the most serious result first, so that I do not have to search for it.

Approved in advance Dec 3, 2026 by the user (revision 5).

#### Acceptance Criteria

1. THE Results_Screen SHALL hold, in order: the level 2 heading "Results", the Summary_Line container (the Headline and the line under it), which takes focus, the App_Feature, the Disclaimer_Line, and the Pack_Sections.
2. THE Results_Screen SHALL order the Pack_Sections by the most serious Verdict among their cards, in the order of D5, with sections that hold an error last and ties in App_Config order, and SHALL number the cards in the order shown.
3. EACH card that is not collapsed SHALL show its Card_Number above in muted text, then its Card_Reading as its heading with its Verdict_Label as a tag on the same line, `span.verdict-tag`.
4. WHEN a Check_Run shows a Results_Screen, WHERE the viewport is 1024 CSS pixels or wider, THE Shell SHALL move focus to the Summary_Line without scrolling; WHERE it is narrower, THE Shell SHALL scroll the Summary_Line into view with a 1rem margin and move focus to it.

### Requirement 53: One clear primary action

**User Story:** As a person who does not know the page, I want one obvious button, so that I know what to press.

Approved in advance Dec 3, 2026 by the user (revision 5).

#### Acceptance Criteria

1. THE Check_Button SHALL be the only control filled with the Accent_Colour, at least 48 CSS pixels tall, with text at 1.125rem and weight 600.
2. THE Sample_Button SHALL be a text button with no border, underlined, at least 44 CSS pixels tall, 0.75rem after its prompt.
3. THE Paste_Box SHALL have `rows="10"`, the height `clamp(12rem, 40vh, 22rem)`, and vertical resize only.
4. THE live region SHALL hold "Checking" and "Results are ready" visually hidden, so that screen readers still announce them, and SHALL show every other message it holds.

### Requirement 54: The Root_Page as the front door, and the Skeleton_Plate

**User Story:** As a judge or a visitor, I want the front page to say what Shall does, who each App is for, and how the code is shared, so that I can choose where to go in one look.

Approved in advance Dec 3, 2026 by the user (revision 5, D40).

#### Acceptance Criteria

1. THE Root_Page SHALL show, in order: the Header_Band with the wordmark "Shall", the Theme_Toggle, the level 1 heading "Hold a document up to the law" and the lead sentence; in `main`, the Guide; the section "One skeleton, two apps" with one Panel per App, each in its App's Accent_Colour with white text, holding a level 3 heading, its Moment, on an App with a Fact the Fact line and source, its action link styled as a button with a white fill and accent text, then its Featured_Clauses marked, its pack names and Citations; then the line "Each clause says what a business shall do. Shall checks whether the document does."; then the Skeleton_Plate; then "Add a law in four steps"; then the scope list; then the Disclaimer_Line.
2. THE Root_Page `<title>` SHALL be "Shall: hold a document up to the law". THE Root_Page SHALL hold no "Open" link; the Info_Buttons of R41.8 for those links SHALL sit after the Panel action links, and every other place of R41.8 SHALL keep its Info_Button.
3. THE Site_Build SHALL append to the Root_Page's own `app.css` a block that starts `/* Generated from the App_Configs */` and sets `--panel` for each `.panel[data-app="<app>"]` to that App's Accent_Colour, so that no skeleton code names an App.
4. THE Skeleton_Plate (`.diagram`, level 2 heading "The skeleton both apps share") SHALL show the 3 shared parts stacked as a spine of filled vertebrae down the middle and the 2 Apps as limbs to the left and right, joined to the spine by 4 px bone lines, with the line counts of R38.3, in its own colours, the same in both sets. BELOW 768 CSS pixels THE Skeleton_Plate SHALL show the spine, then the 2 limbs stacked.
5. THE footer SHALL have no rule, sit on `--surface`, and hold the footer line, the links, and "Made for Kiroween 2026, in the Skeleton Crew category."

### Requirement 55: Surfaces by tone, not lines

**User Story:** As a reader, I want calm surfaces, so that the page does not look like a form full of boxes.

Approved in advance Dec 3, 2026 by the user (revision 5).

#### Acceptance Criteria

1. THE styles SHALL draw no 1 px border except on the Paste_Box and the Document_View's numbered links (`.doc-ref`); the footer, `.doc-text`, the Skeleton_Plate parts and the Panels SHALL be set apart by a tone step on `--surface`.
2. EVERY card SHALL have no box, a 4 px left rule in its verdict colour and the padding `1rem 1.25rem`; THE Possible_Violation card SHALL also have `background: var(--pv-tint)`.

### Requirement 56: Motion that serves

**User Story:** As a person who may be upset, I want any motion to be small and quick, and none at all if I ask for less motion, so that the page never distracts me.

Approved in advance Dec 3, 2026 by the user (revision 5; changes R2.10).

#### Acceptance Criteria

1. EVERY `transition` and `animation` SHALL sit inside `@media (prefers-reduced-motion: no-preference)`, SHALL name only `transform` and `opacity`, and SHALL last 200ms or less, except the 900ms landing highlight of criterion 5.
2. WHEN a button or a button-styled link is pressed, THE styles SHALL scale it to `0.97` over 120ms with `var(--ease-out)`.
3. WHEN an Info_Tip opens, IT SHALL grow from its button: `transform-origin: top left`, opacity from 0 to 1 and `scale(0.97)` to `scale(1)` over 125ms; WHEN a tip opens within 300ms of another closing, THE Shell SHALL set `data-instant` on it and it SHALL open with no transition.
4. WHEN a Check_Run shows a Results_Screen, THE Summary_Line and then each Pack_Section SHALL enter with opacity from 0 to 1 and `translateY(8px)` to 0 over 200ms, 60ms apart, with at most 4 delays; nothing SHALL stay hidden if the animation does not run, and focus and reading SHALL never wait for it.
5. WHEN a person follows "Show in your document" or a numbered Highlight link, THE Shell SHALL set `data-landed` on the target for 900ms, and a `::after` layer in `var(--mark-bg)` SHALL fade from opacity 1 to 0 over 900ms; under reduced motion the layer SHALL show for 900ms with no fade.
6. EVERY hover style SHALL sit inside `@media (hover: hover) and (pointer: fine)`.
## Correctness Properties

Each property holds for every App, every Shipped_Pack and every Pasted_Text the generators can produce, up to `MAX_DOCUMENT_CHARS` UTF-16 code units, including the Sample_Documents and texts built from Quote_Forms, Labels, Range_Candidates and Absence_Search_Terms of the Shipped_Packs. Each becomes one fast-check property, tagged with its ID (see `.kiro/steering/testing.md`).

- **P1. Nothing leaves the page.** For every App and Pasted_Text, a Check_Run, from reading the Pasted_Text to building the Results_Screen, makes no Network_Or_Storage_Call. The test replaces each of these globals with a spy that records the call, and asserts that none is called. (R8.1, R8.4, R9.8)
- **P2. Clause text equals the source.** For every Verdict_Card, every quoted Clause text shown is identical, code unit for code unit, to the pack's Quoted_Text, and that Quoted_Text appears Verbatim in the file at the Clause's source path. The Retrieval_Date shown equals the date in the source file's "Retrieved:" header line and in its file name. (R4.3, R4.7, R14.2, R15.2, R16.2)
- **P3. Unrelated text changes no verdict.** For every App, Pasted_Text D with a character outside whitespace, and Unrelated_Texts U and V whose Padded_Text is at most `MAX_DOCUMENT_CHARS` long, the Check_Run on the Padded_Text gives the same Verdicts and the same Card_Readings, card for card, as the Check_Run on D. The test also fails if any Quote_Form, Label, Period_Phrase or Absence_Search_Term of a Shipped_Pack holds a character of the Unrelated_Alphabet other than U+0020. (R3.8, R9.6, R10.3, R11.3, R12.4)
- **P4. Found words sit at their offsets.** For every Verdict_Card that shows text under "From the document", that text equals the Pasted_Text sliced at the Evidence_Passage's start and end offsets. For every Field the Deterministic_Extractor gives the status found, the passage text equals the Text_Document text sliced at its offsets. (R4.4, R9.3)
- **P5. Every Shipped_Pack is valid.** Every Shipped_Pack passes spec 01's `validatePack` with today's date, and spec 01's Repository_Check, including the match between module and Pack_Spec. (R17.4)
- **P6. Card wording follows the mapping.** For every Check result, the Card_Reading equals the one D2 gives for its Verdict and accepted evidence, and the Verdict_Label equals the result's `verdictLine`. Every card with the Card_Reading "Missing" is a Possible_Violation, and every Possible_Violation card shows its Clause's Quoted_Text, Citation and evidence. (R4.9, R5.1 to R5.5)
- **P7. No accusing words in Shell copy.** No fixed Shell text, App_Config text, Reason_Line, Scope_Section text, or rendered card text outside Quoted_Text and text taken from the Pasted_Text contains a Forbidden_Word, the word "violation" other than directly after "possible" and one space, an emoji, U+2014, U+2013, U+2212 or an exclamation mark. (R5.6, R5.7, R18.1, R18.2)
- **P8. The extractor fills only what the text proves.** For every Shipped_Pack and Text_Document, every found Field has a value that fits its Value_Shape, a passage that `checkPassage` accepts, and, for `money`, `money_range` and `number`, a Passage_Number in the passage equal to each number in the value. Every absent Field has an Absence_Search that finds no term. The Search_Only_Rule gives no Field the status found. `runPack` returns no input error for any Text_Document of at most `MAX_DOCUMENT_CHARS`. (R9.1, R9.3 to R9.6, R13.3)
- **P9. A Quote_Form makes its statement found.** For every Statement_Rule and Text_Document, inserting one of its Quote_Forms as a new Line makes its Field found, with a passage that is Verbatim equal to a Quote_Form. Removing every Quote_Place of every Quote_Form and every Absence_Search_Term makes the Field absent. (R10.3, R9.6)
- **P10. Unsure means Cannot tell.** For every Check of a Shipped_Pack that reads a Field the Deterministic_Extractor gives the status unsure, the Verdict_Card shows "Cannot tell" and the Verdict_Label "Needs human review", with the Reason_Line for `unsure_field` naming that Field. (R9.7, R5.3, R6.1)
- **P11. One disclaimer per results screen.** For every App and accepted Pasted_Text, the Results_Screen contains the Disclaimer_Line exactly once. (R7.1)
- **P12. Same text, same screen.** For every App and Pasted_Text, two Check_Runs give equal Results_Screens, and the Deterministic_Extractor gives deeply equal Extraction_Results. (R3.8, R9.9)

- **P13. Evidence and law apart.** For every App and Pasted_Text, every text under "From the document" occurs in the Pasted_Text at its offsets, and every text under "The law says" or "Agency guidance, not law" appears Verbatim in its Clause's source file. (R23.1, R23.2) Revision 2.
- **P14. Summary counts.** For every App and accepted Pasted_Text, the Summary_Line gives for each Verdict exactly the number of cards with that Verdict, in the order of D5, and names no Verdict with no card. (R24.1) Revision 2.
- **P15. Fast path changes nothing.** For every generated text of R32.2, `normalizeMapped` and `normalizeMappedFull` give deeply equal results. (R32.2) Revision 2.
- **P16. Headline counts.** For every App and accepted Pasted_Text, the Headline and the line under it follow R35.1 to R35.3 from the cards shown: the Headline counts the Possible_Violation cards, the line under it equals the Summary_Line of R24.1 without its possible violation part, and the line is absent when that part is all of it. (R35.1 to R35.3) Revision 3.
- **P17. Highlights point at the quoted words.** For every App and accepted Pasted_Text, the Document_View's text, without the Card_Number links, equals the Pasted_Text; every passage a card shows under "From the document" has exactly one Card_Number link with that card's number, placed at the passage's start offset, and every character of the Pasted_Text between the passage's offsets sits inside a Highlight; every highlighted character lies inside such a passage; and every absent item of the list of R36.5 is the description of an Absence_Statement of the card with that number. (R36.1, R36.3, R36.5) Revision 3.
- **P18. Info buttons add help and no words.** For every App and accepted Pasted_Text, in the page, the Results_Screen and the Document_View: every Info_Button follows R41.2 with an Info_Text that the content files hold; every place R41.7 lists holds an Info_Button; no element has a `title` attribute; and removing every Info_Button and Info_Tip leaves the same text, so the buttons add no words to any heading, label, quote or line. (R41.1, R41.2, R41.6, R41.7) Revision 4.
- **P19. The toggletip follows its rules.** For every sequence of hover, leave, focus, blur, press, Escape and outside tap events over any number of Info_Buttons, the toggletip state after each event follows R41.3 and R41.4: at most one Info_Tip is open; hover, focus and press open their tip; a press never closes it; Escape and an outside tap close every tip; blur closes its tip; a leave closes its tip only when no press opened it. (R41.3, R41.4) Revision 4.
- **P20. Next steps quote the law.** For every App and every Next_Step, the Check exists and the quote is a Verbatim substring of the Quoted_Text of a law Clause that Check implements; and for every App and Pasted_Text, a card shows `div.next-step` exactly when it is a Possible_Violation card and its Check has a Next_Step. (R51) Revision 5.
- **P21. Most serious first.** For every App and Pasted_Text, the Pack_Sections are in non-decreasing order of the D5 rank of their most serious Verdict, with error sections last and ties in App_Config order, and the Card_Numbers run from 1 to n in the order shown. (R52.2) Revision 5.
- **P22. The Checklist becomes the results.** For every App, the Checklist shows one item per Check, in pack order and then Check order; and for every Pasted_Text, each card's Required_Item equals the Checklist item of its Check. (R50.1) Revision 5.
Requirements without a property are covered by example tests: R1.1 to R1.6, R2.1 to R2.10, R3.1 to R3.7, R4.1, R4.2, R4.5 to R4.8, R6.2, R6.3, R7.2, R7.3, R8.2, R8.3, R8.5, R9.2, R9.10, R10.1, R10.2, R10.4, R10.5, R11.1 to R11.5, R12.1 to R12.6, R13.1, R13.2, R14.1 to R14.10, R15.1 to R15.12, R16.1 to R16.9, R17.1 to R17.3, R17.5, R17.6, R18.3, R19.1 to R19.4, R20.1 to R20.7, R21.1 to R21.4, R22.1 to R22.4. Each pack's example tests use a document that gives each Verdict its Checks can return, as `testing.md` requires.
