# Design Document

Spec: 08-field-study-and-two-products. Requirement IDs (R<n>.<m>) refer to `requirements.md` in this folder. Property test titles start with "P<n> (spec 08):".

## Order of work

1. The Field_Studies (R1 to R3), because every figure after them rests on their result.
2. The Lead_Figures (R4), built from the Field_Study result and `docs/research/judge-2.md`.
3. The judge's ranked fixes (R5 to R8, R12, R14), and the 8 recorded wrong passes (R6).
4. The two products and the polish (R9 to R11, R13, R15, R16).

New features stop at 10:00 am PT on Dec 4, 2026.

## Decisions

| ID | Decision | Why |
|---|---|---|
| D1 | Everything new runs after the engine and reads its Report; nothing feeds back into it. | The approval forbids verdict rule changes. P2 checks it. |
| D2 | The Field_Study counts Fields as well as verdicts. | No sampled posting stated the employer's size, so every Washington pay card is needs human review by the scope rule. The pay range Field still says whether the posting shows a range, which is what a job seeker wants to know. Both are published. |
| D3 | The Frame is built by web search and never committed; the rerun command takes a Frame file. | A Frame names businesses. The method says how it was built, so anyone can build their own. |
| D4 | "found" is the only count called a pay range or a statement "found". "unsure" is "cannot tell". "absent" is "no pay range found" or "not found". | `legal.md`: in aggregate figures, say what was measured. |
| D5 | Care_Rules live in each App (`apps/<app>/src/care.ts`), and the skeleton runs them through `AppConfig.careRules`. | They are about one kind of document. The skeleton stays general. |
| D6 | The Headline's review tone uses the needs human review colours (blue-gray), not amber and not green. | Amber means possible violation in `design-system.md`. |
| D7 | Info_Buttons go by a short keep list (R7.2), and verdict and reading buttons show once per verdict. | The judge counted 61. The keep list gives at most 16 on the pay-range sample. |
| D8 | The App_Theme is a CSS file per App, appended to the shared CSS by `scripts/build-app.mjs`. Shared CSS uses custom properties that an App_Theme may set. | The skeleton's job stays visible: it holds the layout, the App holds its look. |
| D9 | The App_Module is a new optional `module` in the App_Config, of kind `questions` or `ask`, with one line per Check. | Both are lists of lines tied to Checks; only their action differs (print or copy). |
| D10 | The Root_Sequence is built at Site_Build time from the files; motion is CSS only (4 steps, each 240 ms, ease-out, staggered). | No script and no network; a reduced-motion visitor sees the static 4 steps. |
| D11 | The Word_Check uses a word-level longest common subsequence between the statement's words and a window of the text that starts near a shared word. It shows the window's exact characters. | Deterministic, fast for a 20,000 character text, and every shown word is verbatim. |
| D12 | The Lead_Figure of the Root_Page is the FTC's 221 of 278 (fees not mentioned until asked). | It is the moment Shall is for: a family learns of a fee only when they know to ask. It is official, dated and on p. 20 of the report. |
| D13 | The App pages lead with their own Field_Study counts. | The owner asked for each App's own real number. |
| D14 | The byte budgets of spec 03 R46 for each App script (100,000 to 115,000), each style sheet (14,000 to 22,000) and the whole site (260,000 to 310,000) are raised; the page, help and theme budgets stay. | The Care_Rules, the Word_Check, the App_Modules and the App_Themes add about 3 KB of script and 3 KB of styles per App. The approval of this spec does not keep the budgets, and a budget still fails the build if the site grows past it. |

## Field_Study

`scripts/field-study.mjs` (runner) and `scripts/field-study-lib.mjs` (pure helpers, tested in `scripts/test/field-study.test.ts`).

- Fetch: a global gap of 1,100 ms between requests; robots.txt per origin first (no robots.txt is no rules; a server error is "do not crawl"); a `Crawl-delay` above 1 s is kept; the User-Agent names the project and `docs/field-study.md`.
- Pay range: Greenhouse `GET /v1/boards/<token>/jobs?content=true&pay_transparency=true` and Lever `GET /v0/postings/<slug>?mode=json`; one request per board. A posting's text is its title, a `Location:` line, its description as text, and any structured pay range the board shows, written as a line of 2 amounts.
- Funeral: one request per sampled address; PDF text by `pdfjs-dist` (a dev dependency already in the workspace), HTML by `htmlToText`.
- Output: `docs/field-study/<app>.json`, counts only; `leaks()` refuses any output holding a Frame identifier. `--offline` reruns on the raw files and only prints.

## Headline and Care_Notes

`headlineOf(cards)` in `skeleton/browser/cards.ts` gains the `review` tone (R5). A card's `care` is a string or null, set by `applyCare(screen, text, rules)` after the cards are built. The Summary_Line is unchanged. The line under the Headline is the Summary_Line of the other cards, then, when any pass card carries a Care_Note, "<n> of the pass cards ask you to check one thing yourself."

Care_Rules (each returns a sentence or null; every sentence asks the person to look and names what to look at):

| Rule | App | Document sign | Recorded limit |
|---|---|---|---|
| far-from-price | funeral | the statement's passage starts more than 300 characters from the price line it must sit next to, or there is no such price line | D1 |
| after-prices | funeral | the "items you desire" passage starts after the first line with a $ amount | D9 |
| next-words | funeral | the 200 characters after a statement hold "not", "however", "but", "except" or "required" with the statement's subject | D7, D10 |
| caption-in-line | funeral | the caption's line holds more than 20 other letters | D4, D12 |
| containers-blank | funeral | the words after "The containers we provide are" are empty, "[", "(" or under 3 letters | D11, the sample |
| not-this-pay | pay-range | the 160 characters before the pay passage hold "not shared", "last year", "previous", "prior" or "was paid" | D24 |

The funeral sample's list of containers is "[List of containers]", so its container card now carries a Care_Note. Its Headline stays "1 possible violation".

## Word_Check

`skeleton/browser/word-check.ts`: `wordCheck(statement, text)` returns `null` or `{ law: Token[], doc: Token[], start, end }`, where each token holds its exact characters and `shared: boolean`. Words compare after lowercasing and folding curly quotes; punctuation sticks to its word. `buildResultsScreen` takes the Extraction_Plan of each section (optional) and runs the Word_Check for each unsure Field the card's reasons name whose plan rule is a statement, against its longest quote form.

## App_Modules

- `questions` (funeral): heading, intro, print label, and one question per Check id. Each question shows the clause excerpt the App's Next_Step for that Check quotes, so the words are already checked to be verbatim (spec 03 R51.2). Print CSS shows only the questions, the summary and the disclaimer.
- `ask` (pay-range): heading, intro, copy label, one sentence per Check id. The copy is `navigator.clipboard.writeText`; on failure the text is selected and the page says how to copy.
- Pay bar: `payBar(quote)` reads the first 2 dollar amounts of the lead quote; the bar's left edge is the low amount on a scale from 0 to the high amount times 1.25.

## Root_Sequence

The pay-range App_Config names the clause and the example: Cal. Lab. Code 432.3(c)(3), "An employer with 15 or more employees shall include the pay scale for a position in any job posting.", the only shipped clause whose own text says "shall" in its first sentence, and a 3 line synthetic posting in Los Angeles with 40 employees and no pay. `scripts/build-site.mjs` reads: the clause line of its saved source (`docs/sources/ca-lab-432.3_2026-11-15.txt`); the first criterion of the pack's Pack_Spec tagged `[clause:ca-lab-432.3-c3]` that says "Possible_Violation"; the line of the pack module that declares the Check; and the card a Check_Run of the example gives. A test checks each equals its file. The funeral embalming clause has no "shall" or "must" of its own, so it leads the funeral band instead (R10.4).

## Negative_Control

`scripts/negative-control.mjs` uses fast-check's `sample` with a fixed seed over the shared arbitraries: N documents per Shipped_Pack, from the pack's own statements, with some reworded by one word. Counts: possible violations missing a clause text, citation or evidence (expected 0); forbidden words in any card text (0); reworded statements that became possible violations (0).

## Correctness properties

| ID | Property | Requirement |
|---|---|---|
| P1 | For any cards and Care_Notes, the Headline tone is "pass" only when every card is pass or not applicable, at least one is pass, and none carries a Care_Note; and it is "possible_violation" exactly when a card is possible violation. | R5 |
| P2 | For any text on either App, the verdicts, reasons and evidence of the Results_Screen are the same with and without the Care_Rules and the Word_Check. | R6.2, R13.3 |
| P3 | For any statement and text, a Word_Check's document words are exactly `text.slice(start, end)`, its law words joined are exactly the statement, and its shared words appear in both in the same order. | R13.2 |
| P4 | For any output and Frame, `leaks()` returns every Frame identifier of 4 or more characters that the output holds, in any case. | R1.5 |
| P5 | For any robots.txt rules, a path is allowed exactly when no Disallow rule matches it more specifically than every matching Allow rule. | R1.2 |
| P6 | For any text on either App, the checked page has at most 18 Info_Buttons. | R7.1 |

## Testing

- Unit and property tests in Vitest with fast-check; the Field_Study and Negative_Control helpers are pure and never use the network in tests.
- Repo tests: the figures on the pages and in the README equal `docs/field-study/*.json` and `docs/negative-control.json`; the Root_Sequence equals its files; no Frame file is tracked.
- Browser checks: the Headline on each of the 8 recorded documents, the Info_Button count, the sample button row, the tip delay, the toggle label, the App_Modules, the copy fallback, print, the Root_Sequence with and without reduced motion, and every changed state at 390, 768 and 1440 px in both colour sets with axe.

## Limits

- The Field_Studies are small convenience samples of what two boards and one web search showed on one day. They describe Shall's reading of the text, not the law's application to any business.
- The funeral Frame is price list addresses found by web search, so homes whose lists search engines do not show are not in it.
- Care_Rules are signs, not proof. A Care_Note can appear on a correct pass, which only asks a person to look.
