# Requirements Document

Spec: 03-checks-on-pasted-text

Approved Dec 1, 2026 by the user.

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
- **Build_Script**: an npm script that bundles one App with esbuild into `apps/<app>/dist/`.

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

## Requirements

### Requirement 1: App configuration

**User Story:** As an app author, I want to give the Shell one configuration, so that a new App needs no new page code.

#### Acceptance Criteria

1. THE Shell SHALL take one App_Config with these members: a non-empty list of Shipped_Packs in display order, a title, one sentence on who the App is for, an Accent_Colour, a Sample_Document, and a non-empty list of Not_Checked_Lines.
2. THE test suite SHALL fail for an App_Config whose title, sentence, Sample_Document or any Not_Checked_Line is empty after White_Space is removed from both ends.
3. THE test suite SHALL fail for an App_Config whose Accent_Colour is not `#` followed by 6 hexadecimal digits, or whose contrast ratio with white (#FFFFFF), computed as WCAG 2.2 defines it, is below 4.5 to 1.
4. THE Shell SHALL use the Accent_Colour only for the title bar and the Check_Button, with white text on it.
5. THE `apps/funeral` App_Config SHALL list exactly the funeral pack of Requirement 14, and THE `apps/pay-range` App_Config SHALL list exactly the California pack of Requirement 15 and then the Washington pack of Requirement 16.
6. THE test suite SHALL fail if any source file under `skeleton/browser/` contains, in any letter case, the word "funeral", "casket", "embalm", "posting", "employer", "salary" or "wage".

### Requirement 2: The page

**User Story:** As a person checking a document, I want one plain page with a box to paste into and a button to check, so that I can use it in one read.

#### Acceptance Criteria

1. THE Shell SHALL show, in this order: the App_Config title as the page's only level 1 heading, the App_Config sentence, the Paste_Box with the visible label "Paste the text of the document", the Check_Button, the Sample_Button, and the Scope_Section.
2. WHEN the person presses the Sample_Button, THE Shell SHALL replace the Paste_Box content with the App's Sample_Document and SHALL move focus to the Check_Button.
3. WHEN the Paste_Box content changes after a Check_Run, THE Shell SHALL remove the Results_Screen of that Check_Run.
4. THE Scope_Section SHALL list, for each Shipped_Pack in App_Config order, the pack's name and the Citation of each of its law Clauses, then each Not_Checked_Line, then these 3 fixed sentences: "It reads only the text you paste. It does not read web pages, PDFs or photos in this version.", "Your text stays in this page. It is not sent anywhere and not saved." and "It does not contact the business or any agency."
5. THE Shell SHALL make the Check_Button, the Sample_Button and every collapsed card usable with a keyboard alone, with a visible focus indicator.
6. THE Shell SHALL use HTML `button` elements for both buttons, a `label` element for the Paste_Box, headings in order with no level skipped, `blockquote` for quoted law and quoted document text, and lists for lists.
7. THE Shell SHALL show body text at 16 CSS pixels or larger, with a line height of 1.5 or more.
8. WHEN a Check_Run starts, THE Shell SHALL put the text "Checking" in a live region, and WHEN the Results_Screen is shown, THE Shell SHALL replace it with "Results are ready", so that screen readers announce both.
9. THE Shell SHALL meet WCAG 2.2 level AA colour contrast for every text and verdict colour it uses, and SHALL show every Verdict as text, so that colour is never the only signal.
10. WHERE the person's system asks for reduced motion, THE Shell SHALL use no animation.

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
2. THE Verdict_Card SHALL show, in this order: the Card_Reading, the Verdict_Label, the Check's reason as the Report gives it, the evidence of criteria 4 to 6, and then each law Clause the Check implements.
3. THE Verdict_Card SHALL show for each law Clause its Quoted_Text in a block quote, exactly as the Rule_Pack declares it, then its Citation, then "Text retrieved " followed by its Retrieval_Date, then "Source file: " followed by its source file path.
4. WHEN a Check result holds an accepted Evidence_Passage, THE Verdict_Card SHALL show, under the label "From the document", the Pasted_Text between that passage's start and end offsets, in a block quote.
5. WHEN a Check result holds an accepted Absence_Statement, THE Verdict_Card SHALL show "Not found in the document:" followed by the description of the absent Field, with no block quote.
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
4. THE Shell SHALL keep the Pasted_Text, the Extraction_Results and the Reports only in page memory, and SHALL write none of them to the address bar, a cookie or any browser storage.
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
3. WHEN a Build_Script runs, THE Build_Script SHALL write `apps/<app>/dist/index.html` and the bundled script and style files it loads, from plain TypeScript and HTML.
4. THE bundle of each App SHALL include code only from `skeleton/src/`, `skeleton/browser/` and its own App folder, and SHALL include nothing from `skeleton/html/`, `skeleton/repo-check/`, `server/`, any `node:` module, or any package under `node_modules`.
5. THE Apps SHALL use no UI framework, no runtime dependency and no server.
6. WHEN a person opens `apps/<app>/dist/index.html` from the file system in a current browser, THE App SHALL work with no server.
7. THE repository SHALL keep `apps/*/dist/` out of Git.

### Requirement 21: Root README

**User Story:** As a judge reading the repo, I want one README that says what Shall is and how to run it, so that I can try it in minutes.

#### Acceptance Criteria

1. THE root `README.md` SHALL say what Shall is, what the skeleton does, and what each App checks, naming its Shipped_Packs and their Citations.
2. THE root `README.md` SHALL give the commands to install, to run the tests with `npx vitest --run`, to build each App and both Apps, and to open each built App.
3. THE root `README.md` SHALL list as deferred: spec 02 tasks 14 to 38, Next.js, AWS Amplify, Amazon Textract, Amazon Bedrock, the server, deeds, scope questions, and the New York State pack.
4. THE root `README.md` SHALL contain the Disclaimer_Line and SHALL follow Requirement 18.

### Requirement 22: Steering and hooks

**User Story:** As a developer using Kiro, I want steering and hooks to point at the files this version really has, so that the right rules load and the right checks run.

#### Acceptance Criteria

1. THE `fileMatchPattern` of `.kiro/steering/design-system.md` SHALL match every file under `skeleton/browser/` and every source and HTML file under `apps/funeral/` and `apps/pay-range/`.
2. THE matcher of `.kiro/hooks/pack-spec-check-on-save.json` SHALL match the module file and the Extraction_Plan file of every Shipped_Pack, each `apps/<app>/packs/index.ts`, the `requirements.md` of every Shipped_Pack's Pack_Spec, and the module and `spec/requirements.md` of the test-only pack.
3. THE test suite SHALL fail if the matcher of criterion 2 does not match each of those paths for every registered pack, written with either "/" or "\" as the separator.
4. THE `.kiro/steering/product.md` file SHALL hold, directly after its front matter, a block headed "Shipped for Dec 4" that lists what this spec ships, says that spec 03 is now 03-checks-on-pasted-text and deeds move to a later spec, and marks Next.js, AWS Amplify, Amazon Textract, Amazon Bedrock and the server as later.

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

Requirements without a property are covered by example tests: R1.1 to R1.6, R2.1 to R2.10, R3.1 to R3.7, R4.1, R4.2, R4.5 to R4.8, R6.2, R6.3, R7.2, R7.3, R8.2, R8.3, R8.5, R9.2, R9.10, R10.1, R10.2, R10.4, R10.5, R11.1 to R11.5, R12.1 to R12.6, R13.1, R13.2, R14.1 to R14.10, R15.1 to R15.12, R16.1 to R16.9, R17.1 to R17.3, R17.5, R17.6, R18.3, R19.1 to R19.4, R20.1 to R20.7, R21.1 to R21.4, R22.1 to R22.4. Each pack's example tests use a document that gives each Verdict its Checks can return, as `testing.md` requires.
