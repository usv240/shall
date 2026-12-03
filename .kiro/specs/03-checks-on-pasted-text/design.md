# Design: 03-checks-on-pasted-text

Approved Dec 1, 2026 by the user.

Revision 2: Approved Dec 2, 2026 by the user. See "Revision 2: design review fixes" at the end of this file. Where that section differs from an earlier one, it wins.

Revision 3: Approved in advance Dec 2, 2026 by the user, on the conditions recorded in `requirements.md` (no verdict name, verdict rule, pack clause or `legal.md` wording changes; no network request and the same Content-Security-Policy; zero axe violations). See "Revision 3: judges, glance and frame" at the end of this file. Where it differs from an earlier section, it wins.

Revision 4: Approved in advance Dec 3, 2026 by the user, on the conditions recorded in `requirements.md` (no verdict name, verdict rule, score, review reason or `legal.md` wording changes; byte budgets kept; zero axe violations; no new network request). See "Revision 4: first-time visitors and judges" at the end of this file. Where it differs from an earlier section, it wins.

Revision 5: Approved in advance Dec 3, 2026 by the user, on the conditions recorded in `requirements.md` (no verdict name, verdict rule, review reason, card reading, pack clause, extraction plan or `legal.md` wording changes; no network request and the same Content-Security-Policy; zero axe violations in both colour sets, with an Info_Tip open, with the Guide closed and in print; byte budgets kept). See "Revision 5: design for people and judges" at the end of this file. Where it differs from an earlier section, it wins.

Requirement, decision and property IDs (R<n>.<m>, D1 to D14, P1 to P12) refer to `requirements.md` in this folder. "Spec 01 R<n>.<m>" and "spec 02 R<n>.<m>" refer to those specs.

This file holds no literal U+2013 EN DASH, U+2014 EM DASH or U+2212 MINUS SIGN character and no exclamation mark. Prose writes each dash by name in brackets, such as "[EN DASH]". Code builds them with escapes, such as `\u2013` in a regex. A "-" in this file is always U+002D HYPHEN-MINUS.

## Overview

| Part | Where | Runs | Covers |
|---|---|---|---|
| Deterministic_Extractor | `skeleton/src/extract/` (`plan.ts`, `text-index.ts`, `states.ts`, `period.ts`, `rules.ts`, `extract.ts`) | everywhere | R9 to R13 |
| Shell, pure part | `skeleton/browser/` (`app-config.ts`, `shell-text.ts`, `check-run.ts`, `cards.ts`, `view.ts`, `render.ts`, `shell.css`) | browser, and Node in tests | R1 to R8, R18 |
| Shell, DOM binding | `skeleton/browser/dom.ts` | browser only | R2.2, R2.3, R2.8 (event half) |
| Funeral App | `apps/funeral/` (`index.html`, `src/`, `packs/`) | browser | R1.5, R14, R19 |
| Pay-range App | `apps/pay-range/` | browser | R1.5, R15, R16, R19 |
| Pack_Specs | `.kiro/specs/04-funeral-pack/`, `05-pay-range-ca-pack/`, `05-pay-range-wa-pack/` | docs, checked by tests | R17 |
| Build | `scripts/build-app.mjs`, `scripts/build-app.d.mts`, root `package.json` | Node | R20 |
| Docs and Kiro files | `README.md`, `.kiro/steering/design-system.md`, `.kiro/steering/product.md`, `.kiro/hooks/pack-spec-check-on-save.json` | n/a | R21, R22 |

Rules carried over:

- `skeleton/src/` keeps no runtime dependency and no I/O. The extractor uses only language globals and `Intl.Segmenter` (through spec 02's `normalizeMapped`).
- `skeleton/browser/` imports only from `skeleton/src/`, by relative path, as `shrink-photo.ts` already does. Only `dom.ts` touches `document`, `window` or `HTMLElement` (D14).
- The skeleton never imports an App. Tests find Apps with `globSync("apps/*/src/config.ts")`, the same way `repo-check/registry.ts` finds `apps/*/packs/index.ts`.
- One engine, one pack format (D1). `RulePack` in `skeleton/src/types.ts` does not change. The Extraction_Plan sits beside the pack.

```
package.json            + esbuild 0.28.2, + build scripts
tsconfig.json           include + "apps"; exclude the two DOM files
tsconfig.browser.json   new: lib + DOM, includes the two DOM files
vitest.config.ts        include + "apps/*/test/**/*.test.ts"
skeleton/
  src/extract/   plan.ts text-index.ts states.ts period.ts rules.ts extract.ts index.ts
  src/absence.ts         + absenceSearchFindsIn(folded, field), used by absenceSearchFinds
  browser/       app-config.ts shell-text.ts check-run.ts cards.ts view.ts render.ts dom.ts shell.css index.ts
  test/          arbitraries-shell.ts apps.ts setup/global-spies.ts  unit/ property/ repo/
apps/<app>/
  index.html     src/main.ts src/config.ts src/sample.ts
  packs/index.ts packs/<pack-id>/index.ts packs/<pack-id>/extraction-plan.ts
  test/          <pack-id>.test.ts
  dist/          index.html app.js app.css        (built, ignored by Git)
scripts/  build-app.mjs build-app.d.mts
```

## Architecture

```mermaid
flowchart LR
  subgraph Page["apps/app/dist/index.html (CSP: connect-src none)"]
    Main["src/main.ts"] --> Mount["skeleton/browser/dom.ts mountShell"]
    Mount --> Load["check-run.ts loadShell"]
    Load --> Validate["spec 01 validatePack (local date)"]
    Mount --> Render["render.ts renderPage / renderResults"]
    Render --> View["view.ts ViewNode"]
    View --> ToDom["dom.ts toDom"]
    Mount --> Run["check-run.ts runCheckRun"]
    Run --> Index["extract/text-index.ts indexText"]
    Run --> Extract["extract/extract.ts extractFields"]
    Extract --> Rules["rules.ts: statement, label_line, pay_range, search_only"]
    Rules --> Quote["spec 02 findQuotePlaces, passageNumbers, fitsShape"]
    Run --> Engine["spec 01 runPack (mode person)"]
    Run --> Cards["cards.ts buildResultsScreen"]
  end
  Config["apps/app/src/config.ts App_Config"] --> Main
  Packs["apps/app/packs/index.ts packs, shipped"] --> Config
  Registry["skeleton/repo-check/registry.ts (tests only)"] -.-> Packs
```

Only `dom.ts` is browser-only. Everything else in the page runs in Node in tests: the test suite calls `loadShell`, `runCheckRun`, `renderPage`, `renderResults` and `toHtml` and inspects the `ViewNode` tree.

## Data flow from paste to cards

```
mountShell(config, root)                                   dom.ts
  state = loadShell(config, localIsoDate(new Date()))      validatePack per pack (R3.1)
    any failure --> { kind: "load_failed" }: show LOAD_FAILED, Check_Button disabled (R3.2)
  root <-- toDom(renderPage(config, state))                title, sentence, Paste_Box, buttons,
                                                           live region, #results, Scope_Section (R2.1, R2.4)
Check_Button pressed
  live region <-- "Checking"                               (R2.8)
  next task (setTimeout 0), so the first text is announced:
  outcome = runCheckRun(state, textarea.value)             check-run.ts, pure
    /\S/u finds nothing        --> message EMPTY_PASTE (R3.4, D10)
    length > MAX_DOCUMENT_CHARS --> message intakeError("document_too_long").message (R3.5)
    doc   = { origin: "pasted_text", text }                no trim, no normalize, line ends kept (R3.3)
    index = indexText(text)                                Lines, normalizeMapped, folded text, built once
    for each shipped pack, in App_Config order:
      extraction = extractFields(doc, pack, plan, index)   (R9 to R13)
      r = runPack(pack, doc, extraction, { mode: "person" })   no Answers, no logger (R3.6)
        r.ok false --> section with PACK_INPUT_ERROR, no cards (R3.7)
    screen = buildResultsScreen(sections, text)            cards in D5 order (R4, R5, R6, R7)
  #results <-- toDom(renderResults(outcome))
  live region <-- "Results are ready" (results) or the message text (message)
Paste_Box "input" event, or Sample_Button --> clear #results (R2.3)
Sample_Button --> textarea.value = config.sampleDocument; focus Check_Button (R2.2)
```

Nothing in this flow reads or writes storage, cookies, the address bar or the network, and nothing logs (R8.1, R8.4, R8.5). The Pasted_Text lives in the textarea and in local variables of one Check_Run.

## Components and Interfaces

### Engine integration

The Shell uses spec 01 and spec 02 code unchanged, except for one helper split out of `absence.ts`:

| Call | From | Used for |
|---|---|---|
| `validatePack(pack, today)` | `skeleton/src/validator.ts` | R3.1. `today` is `localIsoDate(new Date())`. A Retrieval_Date of 2026-11-15 after a wrong clock date gives `future_retrieval_date`, hence the R3.2 wording. |
| `runPack(pack, doc, extraction, { mode: "person" })` | `skeleton/src/engine.ts` | R3.6. The default `inlineRunner` uses `performance.now`, which browsers have. |
| `findQuotePlaces(doc, quote, map)` | `skeleton/src/intake/quote.ts` | Statement_Rule (R10.2) |
| `normalizeMapped(text)` | `skeleton/src/normalize-map.ts` | the shared map for quotes and labels |
| `passageNumbers(text, span)` | `skeleton/src/intake/passage-number.ts` | R9.5, R11.3 |
| `fitsShape(type, value)` | `skeleton/src/intake/value-shapes.ts` | R9.4 |
| `absenceSearchFindsIn(folded, field)` | `skeleton/src/absence.ts` (new export) | R9.6. `absenceSearchFinds(doc, field)` becomes `absenceSearchFindsIn(foldForSearch(doc.text), field)`, so the extractor and the engine's `checkAbsence` give the same answer while the extractor folds the text once per Check_Run. No behaviour change. |
| `whiteSpaceTrim(s)` | `skeleton/src/intake/address-policy.ts` | location text (R11.3) |
| `intakeError("document_too_long")` | `skeleton/src/intake/intake-errors.ts` | R3.5 |
| `CHECK_ERROR_TEXT` | `skeleton/src/reasons.ts` | R6.3 |
| `containsForbiddenWord` | `skeleton/src/words.ts` | P7 tests |

**Registry.** `repo-check/registry.ts` already loads `packs` from every `apps/*/packs/index.ts`, and `loadPacksForTests` adds the test-only pack. Each App's `packs/index.ts` exports `packs: RulePack[]` for the registry and `shipped: ShippedPack[]` for its App_Config (R17.5). So spec 01's shared properties, its Repository_Check and its 200 ms budget test (`skeleton/test/repo/check-budget.test.ts`) run on the Shipped_Packs with no change. `npm run check:repo` and `npm run check:pack-spec` cover them too.

### Extraction plan (`skeleton/src/extract/plan.ts`)

```ts
import type { FieldType, RulePack } from "../types.ts";

export type ExtractionRule =
  | { readonly kind: "statement"; readonly quoteForms: readonly [string, ...string[]] }        // R10
  | { readonly kind: "label_line"; readonly labels: readonly [string, ...string[]];
      readonly needsAmount: boolean }                                                         // R11
  | { readonly kind: "pay_range" }                                                            // R12
  | { readonly kind: "search_only" };                                                         // R13

export interface ExtractionPlan {
  readonly packId: string;                                  // equals RulePack.id
  readonly rules: Readonly<Record<string, ExtractionRule>>; // keyed by FieldId
}

/** R9.2, R10.1, R11.1, R12.1, R13.1. */
export const RULE_TYPES: Readonly<Record<ExtractionRule["kind"], readonly FieldType[] | "any">> = {
  statement: ["text"],
  label_line: ["text", "number", "location"],
  pay_range: ["money_range"],
  search_only: "any",
};

export type PlanProblemCode =
  | "plan_pack_mismatch" | "rule_missing" | "rule_extra" | "rule_type_unsupported"
  | "empty_quote_form" | "empty_label" | "quote_form_not_searched" | "unrelated_character";
export interface PlanProblem { readonly code: PlanProblemCode; readonly field?: string }

/** Pure. An empty list means the plan fits its pack. Used by tests (R9.2, R10.5, P3). */
export function checkExtractionPlan(pack: RulePack, plan: ExtractionPlan): readonly PlanProblem[];
```

`checkExtractionPlan` rules:

- `plan_pack_mismatch`: `plan.packId` differs from `pack.id`.
- `rule_missing`, `rule_extra`: the keys of `plan.rules` are not exactly the declared Field IDs (R9.2).
- `rule_type_unsupported`: the Field's type is not in `RULE_TYPES[rule.kind]` (R9.2).
- `empty_quote_form`, `empty_label`: a Quote_Form or Label is empty after White_Space_Trim (R10.1, R11.1).
- `quote_form_not_searched` (R10.5): for a Quote_Form `q`, no term `t` of the Field's Absence_Search_Terms has 3 or more words in `foldForSearch(t).split(" ")` and satisfies `(" " + foldForSearch(q) + " ").includes(" " + foldForSearch(t) + " ")`.
- `unrelated_character` (P3): a Quote_Form, Label or Absence_Search_Term holds `#`, `*`, `~`, `^`, `|`, `=` or `_`. The Period_Phrase table is checked by the same test.

### Text index (`skeleton/src/extract/text-index.ts`)

```ts
export interface TextIndex {
  readonly text: string;
  readonly map: NormalizedMap | null;   // normalizeMapped(text); null in the rare case spec 02 describes
  readonly folded: string;              // foldForSearch(text)
  readonly lines: readonly Span[];      // the Line_Span of every Line that holds a character outside White_Space
}
export const LINE_BREAK = /\r\n|[\n\r\u0085\u2028\u2029]/g;
export function indexText(text: string): TextIndex;
```

`lines` splits the text at `LINE_BREAK` (U+000D U+000A counts as one break), then trims each Line with `/^\p{White_Space}+|\p{White_Space}+$/gu` to its Line_Span, keeping offsets into the original text. The Shell builds one index per Check_Run and passes it to every pack, so the 200,000 character text is mapped and folded once.

### Deterministic_Extractor (`skeleton/src/extract/extract.ts`, `rules.ts`)

```ts
export function extractFields(doc: Document, pack: RulePack, plan: ExtractionPlan,
                              index: TextIndex = indexText(doc.text)): ExtractionResult;
```

For each Field F of `pack.fields`, in pack order, the result holds exactly one key F (R9.1). No other key is written. If `plan.rules[F]` is missing, F is `unsure` (the plan test fails in that case anyway). The function is pure: no clock, no randomness, no global state, no I/O (R9.8, R9.9).

Shared steps:

- **Absence decision** (R9.6, R13.2). `absenceOrUnsure(F) = absenceSearchFindsIn(index.folded, F) ? { status: "unsure" } : { status: "absent" }`. This is the same test the engine's `checkAbsence` runs, so every `absent` from the extractor is an accepted absence unless the Document is OCR (it never is here).
- **Finish a found value** (R9.3 to R9.5). Given a candidate `(value, span)` with `span.text === doc.text.slice(span.start, span.end)` and `span.start < span.end`:
  1. If `fitsShape(F.type, value)` is false, F is `unsure`.
  2. If F's type is `money`, `money_range` or `number`, let `ns = passageNumbers(doc.text, span)`. If any number of the value (`amount`, or `min.amount` and `max.amount`, or the number itself) is not in `ns`, F is `unsure`.
  3. Otherwise F is `{ status: "found", value, passage: span }`.

**Statement_Rule** (R10).

1. If `index.map` is null, F is `unsure`.
2. For each Quote_Form `q` at position `i`: `r = findQuotePlaces(doc, q, index.map)`. If `r.ok` is false (cause `split_expansion`, or `empty_quote`, which the plan test rules out), F is `unsure` (R10.4).
3. Collect every `(span, i)`. If there is none, F is `absenceOrUnsure(F)`.
4. Otherwise pick the pair with the smallest `span.start`, and on a tie the smallest `i` (R10.3). The candidate is `(span.text, span)`; finish it.

**Label_Line_Rule** (R11).

1. A Line_Span `L` matches Label `b` when, with `n = normalize(L.text)` and `nb = normalize(b).trim()`: `n.startsWith(nb)`; the character `n[nb.length]`, if any, does not match `/[\p{L}\p{N}]/u`; and, when `needsAmount` is set, `L.text` matches `/\$[0-9]/`. A Line matches the rule if it matches any Label. When it matches several, the longest `nb` is used for step 3.
2. No matching Line: F is `absenceOrUnsure(F)`. Two or more: F is `unsure` (R11.4).
3. One Line `L` with Label `nb`. Let `m = normalizeMapped(L.text)`; if null, F is `unsure`. The part after the Label starts at `a = L.start + m.to[nb.length - 1]` and ends at `L.end`.
   - `text`: candidate `(L.text, L)`.
   - `number`: `ns = passageNumbers(doc.text, { start: a, end: L.end, text: doc.text.slice(a, L.end) })`. If `ns.length` is not 1, F is `unsure` (R11.4). If the part after the Label holds a Qualifier (below), F is `unsure` (R9.7). Otherwise candidate `(ns[0], L)`.
   - `location`: `t = whiteSpaceTrim(rest)` where `rest` is the part after the Label; if `t` starts with ":", drop that one character and trim again. Candidate `({ text: t }, L)`, plus `state: s` when `stateOf(t)` gives `s` (R11.5).
   - Finish the candidate. An empty `t` fails `fitsShape` and gives `unsure`.

**Qualifiers** (R9.7). A count with a comparison word cannot be read as one value: "fewer than 15" is not 15, and "over 10" is not 10. The part after a `number` Label is unsure when `foldForSearch` of it holds, as a whole word, one of "fewer", "less", "under", "below", "up to", "about", "around", "approximately", "approx", "nearly", "almost", "over", "more than", "at least", "between", or any of the characters `<`, `>`, `~`, U+2264 or U+2265. "250+" is read as 250, because "+" only says "at least" and the value is used only to compare with 15.

**Pay_Range_Rule** (R12).

```ts
const RUN = String.raw`[0-9](?:[0-9.,]*[0-9])?`;   // a maximal Passage_Number run (greedy, so it runs to the last digit)
export const RANGE_CANDIDATE = new RegExp(
  String.raw`(?<!\p{L})\$(${RUN})\p{L}*\p{White_Space}*(?:-|\u2013|\u2014|[Tt][Oo])\p{White_Space}*\$?(${RUN})`,
  "dgu");
const SHAPE = /^[0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?$/;   // the Passage_Number shape of spec 02
```

1. For each match of `RANGE_CANDIDATE` in `doc.text`: let `r1`, `r2` be the two runs and `e1`, `e2` their end offsets (from the `d` flag indices). A match whose `r1` or `r2` fails `SHAPE` is not a Range_Candidate.
2. A Range_Candidate has a letter after an amount when `doc.text[e1]` or `doc.text[e2]` matches `/\p{L}/u`. If any Range_Candidate in the text has one, F is `unsure` (R12.3, D7). The `\p{L}*` in the pattern lets "$85k-$120k" form a candidate so that this step sees it.
3. Period: at `e2`, try each Period_Phrase in table order with the sticky regex `\p{White_Space}*<phrase>(?![\p{L}\p{N}])`, flags `iuy`, where each space in a phrase is `\p{White_Space}+`. The first that matches gives `period` and moves the Span end to the end of the phrase. Otherwise the Span ends at `e2`.
4. Value: `{ min: { amount: Number(r1 without ","), currency: "USD" }, max: { amount: Number(r2 without ","), currency: "USD" } }`, plus `period` when step 3 found one.
5. No Range_Candidate: F is `absenceOrUnsure(F)` (R12.6). With "$" in the Absence_Search_Terms, "$25 per hour" or "$85k" alone gives `unsure`.
6. Two Range_Candidates whose values differ in `min.amount`, `max.amount` or `period` (a missing period differs from any period): F is `unsure` (R12.5).
7. Otherwise the candidate is the first Range_Candidate's value and Span (from its "$" to the end of step 3); finish it (R12.4). `fitsShape` refuses `min.amount > max.amount`.

**Search_Only_Rule** (R13). F is `absenceOrUnsure(F)`. It never gives `found`.

### Period_Phrase table (`skeleton/src/extract/period.ts`)

Matched in any letter case, directly after the second amount or after White_Space, and not followed by a letter or digit. A space in a phrase matches one or more White_Space characters. No phrase maps to `once`.

| Period_Phrase | `period` |
|---|---|
| per hour, an hour, per hr, /hour, /hr, hourly | hour |
| per day, a day, /day, daily | day |
| per week, a week, /week, /wk, weekly | week |
| per month, a month, /month, /mo, monthly | month |
| per year, a year, per annum, /year, /yr, annually, yearly, annual | year |

The boundary rule stops "/mo" from matching inside "/month", so table order only matters for equal text.

### State names (`skeleton/src/extract/states.ts`, R11.5, D6)

```ts
export const US_STATES: readonly (readonly [name: string, code: string])[];  // the 50 states, e.g. ["West Virginia", "WV"]
export function stateOf(locationText: string): string | undefined;
```

1. `f = foldForSearch(locationText)`. Folding makes the match case-insensitive and turns every White_Space run into one space, so "West  Virginia" across a line break still matches.
2. If `f` holds `dc`, `d.c.`, `d.c` or `district of columbia` as a whole word, return `undefined`. A whole word here means: at the start of `f` or after a character that is not `\p{L}` or `\p{N}`, and at the end of `f` or before such a character. "D.C" without its last full stop is included so that "Washington, D.C" gives no state (see Open questions).
3. Find every whole-word occurrence of every state name, folded the same way. Each is an interval `[start, end)` in `f` with its code.
4. Drop an occurrence that lies inside an occurrence of a different, longer state name. Among the 50 names, the only whole-word case is "Virginia" inside "West Virginia". So "West Virginia" names one state, WV, and "Virginia and West Virginia" names two.
5. If the remaining occurrences name exactly one code, return it. Otherwise return `undefined`.

A two-letter code alone never sets a state (D6): "CA" and "WA" are not names. "Seattle, Washington" gives WA. "Washington, DC" gives none. "Kansas City, Missouri" names Kansas and Missouri, so none.

### App_Config (`skeleton/browser/app-config.ts`)

```ts
export interface ShippedPack { readonly pack: RulePack; readonly plan: ExtractionPlan }
export interface AppConfig {
  readonly packs: readonly [ShippedPack, ...ShippedPack[]];  // display order (R1.1)
  readonly title: string;
  readonly forWhom: string;                                  // one sentence on who the App is for
  readonly accentColour: string;                             // "#" and 6 hex digits
  readonly sampleDocument: string;
  readonly notChecked: readonly [string, ...string[]];       // Not_Checked_Lines (D11)
}
export const ACCENT_RE = /^#[0-9A-Fa-f]{6}$/;
/** WCAG 2.2 contrast ratio: (L1 + 0.05) / (L2 + 0.05), L from sRGB with the 0.04045 threshold. */
export function contrastRatio(hexA: string, hexB: string): number;
export type ConfigProblemCode = "no_packs" | "blank_title" | "blank_for_whom" | "blank_sample"
  | "no_not_checked_lines" | "blank_not_checked_line" | "bad_accent" | "low_accent_contrast";
/** Pure. An empty list means the config is usable. Tests fail on any problem (R1.2, R1.3). */
export function checkAppConfig(config: AppConfig): readonly { code: ConfigProblemCode; index?: number }[];
```

"Blank" means empty after White_Space_Trim. `low_accent_contrast` is `contrastRatio(accent, "#FFFFFF") < 4.5`.

### Fixed Shell text (`skeleton/browser/shell-text.ts`)

Every string a person reads that is not from a pack, an App_Config or the Pasted_Text lives here, so one test can check them all (P7).

```ts
export const PASTE_LABEL = "Paste the text of the document";
export const CHECK_BUTTON = "Check";
export const SAMPLE_BUTTON = "Use the sample";
export const RESULTS_HEADING = "Results";
export const SCOPE_HEADING = "What this checks and what it does not";
export const SCOPE_SENTENCES = [
  "It reads only the text you paste. It does not read web pages, PDFs or photos in this version.",
  "Your text stays in this page. It is not sent anywhere and not saved.",
  "It does not contact the business or any agency.",
] as const;
export const DISCLAIMER = "This is information, not legal advice.";
export const STATUS_CHECKING = "Checking";
export const STATUS_READY = "Results are ready";
export const LOAD_FAILED = "This app could not load its rules. Check that your computer's date is right, then reload the page.";
export const EMPTY_PASTE = "Paste the text of a document first.";
export const PACK_INPUT_ERROR = "We could not check this text with these rules. Try pasting it again.";
export const FROM_DOCUMENT = "From the document";
export const NOT_FOUND = "Not found in the document:";
export const GUIDANCE_LABEL = "Agency guidance, not law";
export const RETRIEVED_PREFIX = "Text retrieved ";
export const SOURCE_PREFIX = "Source file: ";
export type CardReading = "Found" | "Missing" | "Cannot tell" | "Does not apply" | "See the clause";
export const REASON_LINES: Readonly<Record<ReviewCode, string>> = {
  unsure_field: "The text does not show this item clearly enough to decide: <description>",
  scope_not_confirmed: "The text does not show whether this rule applies here: <description>",
  absence_contradicted: "The text has words that may be this item, so a person needs to look: <description>",
  missing_or_invalid_evidence: "There are no exact words in the text that settle this item.",
  model_judgment_only: "This result would rest on judgment alone, with no exact words from the text.",
  low_ocr_confidence: "Some words in the scan are hard to read.",
  guidance_only: "Only agency guidance supports this result, and guidance is not law.",
  check_error: CHECK_ERROR_TEXT,   // R6.3: imported from skeleton/src/reasons.ts
};
```

The `check_error` entry is the imported constant, and the R6.3 test also compares it with the table in `requirements.md`.

### Check run (`skeleton/browser/check-run.ts`)

```ts
export interface LoadedPack { readonly pack: ValidatedPack; readonly plan: ExtractionPlan }
export type ShellState =
  | { readonly kind: "ready"; readonly packs: readonly LoadedPack[] }
  | { readonly kind: "load_failed" };
/** The browser's local calendar date, from getFullYear, getMonth and getDate (R3.1). */
export function localIsoDate(now: Date): IsoDate;
/** R3.1, R3.2: validatePack for every pack; any failure gives load_failed. */
export function loadShell(config: AppConfig, today: IsoDate): ShellState;
export type CheckOutcome =
  | { readonly kind: "message"; readonly text: string }
  | { readonly kind: "results"; readonly screen: ResultsScreen };
/** One Check_Run. Pure and deterministic (R3.3 to R3.8). */
export function runCheckRun(state: ShellState, pastedText: string): CheckOutcome;
```

`runCheckRun` on `load_failed` returns the `LOAD_FAILED` message. The empty test uses `/\S/u`, which is "whitespace" as spec 02 defines it, so U+FEFF alone is empty and U+0085 alone is not (R3.4).

### Cards (`skeleton/browser/cards.ts`)

```ts
export interface ClauseView { readonly quotedText: string; readonly citation: string;
                              readonly retrieved: string; readonly source: string }   // "Text retrieved 2026-11-15", "Source file: docs/..."
export type EvidenceView =
  | { readonly kind: "passage"; readonly text: string }          // pastedText.slice(start, end) (R4.4)
  | { readonly kind: "absent"; readonly description: string };   // Field description (R4.5)
export interface VerdictCardView {
  readonly checkId: string; readonly verdict: Verdict;
  readonly reading: CardReading; readonly verdictLabel: string;  // verdictLine, unchanged (R4.9)
  readonly reason: string; readonly evidence: readonly EvidenceView[];
  readonly reviewLines: readonly string[];                       // R4.6, Report order
  readonly clauses: readonly ClauseView[];                       // law (R4.3)
  readonly guidance: readonly ClauseView[];                      // R4.7, review results only
  readonly collapsed: boolean;                                   // not_applicable (R4.8)
}
export interface PackSection { readonly packId: string; readonly heading: string;   // "<name> (<jurisdiction>)"
                               readonly error: string | null; readonly cards: readonly VerdictCardView[] }
export interface ResultsScreen { readonly disclaimer: string; readonly sections: readonly PackSection[] }

export function cardReading(r: CheckResult): CardReading;                           // D2
export function reasonLine(reason: ReviewReason, pack: RulePack): string;           // R6.1, R6.2
export function buildCard(r: CheckResult, pack: RulePack, pastedText: string): VerdictCardView;
export const VERDICT_RANK: Readonly<Record<Verdict, number>>;   // possible_violation 0, needs_human_review 1, pass 2, not_applicable 3
export function buildResultsScreen(sections: readonly { pack: RulePack; run: RunResult }[], pastedText: string): ResultsScreen;
```

- `cardReading` (D2): `pass` with an accepted passage gives "Found"; `possible_violation` with an accepted absence gives "Missing"; `needs_human_review` gives "Cannot tell"; `not_applicable` gives "Does not apply"; any other `pass` or `possible_violation` gives "See the clause".
- `reasonLine`: takes `REASON_LINES[code]`. If the line holds `<description>`, the reason's `field` is looked up in `pack.fields`. With a description, `<description>` is replaced by it. With no `field`, or a `field` the pack does not declare, the part from ": " onward is replaced by "." (R6.2).
- `buildCard`: evidence in Report order, then review lines, then `r.clauses` mapped to `ClauseView`, then `r.guidance`.
- `buildResultsScreen`: one section per pack in order (R7.2). Cards are sorted by `VERDICT_RANK`, and within one rank by Report order, which is the pack's Check order (D5, R4.1).

### View and rendering (`skeleton/browser/view.ts`, `render.ts`)

```ts
export type ViewTag = "header" | "main" | "section" | "article" | "div" | "h1" | "h2" | "h3" | "h4" | "p"
  | "ul" | "li" | "blockquote" | "details" | "summary" | "label" | "textarea" | "button" | "span";
export interface ViewNode { readonly tag: ViewTag; readonly attrs: Readonly<Record<string, string>>;
                            readonly children: readonly ViewChild[] }
export type ViewChild = ViewNode | string;          // a string is a text node
export function el(tag: ViewTag, attrs: Record<string, string>, ...children: ViewChild[]): ViewNode;
/** Escapes & < > " ' in text and attribute values. Used by tests and by nothing in the page. */
export function toHtml(node: ViewChild): string;

export function renderPage(config: AppConfig, state: ShellState): ViewNode;
export function renderResults(outcome: CheckOutcome): ViewNode;   // the content of #results
```

`renderPage` gives, in order (R2.1, R2.6):

```
header.title-bar > h1 {title}
main
  p {forWhom}
  label[for=paste] {PASTE_LABEL}
  textarea#paste[rows=14][spellcheck=false][autocomplete=off]
  button#check[type=button] {CHECK_BUTTON}         disabled when state is load_failed (R3.2)
  button#sample[type=button] {SAMPLE_BUTTON}
  p#status[role=status][aria-live=polite]          live region (R2.8); holds LOAD_FAILED on load failure
  section#results                                   filled by renderResults
  section.scope > h2 {SCOPE_HEADING}
    ul > li {pack.name} > ul > li {citation}        per pack, law Clauses only (R2.4)
    ul > li {Not_Checked_Line} ...
    ul > li {SCOPE_SENTENCES[0..2]}
```

`renderResults` for a message gives `p.message {text}`. For a screen it gives:

```
h2 {RESULTS_HEADING}
p.disclaimer {DISCLAIMER}                            once, before the first section (R7.1)
section.pack > h3 {heading}                          per pack (R7.2)
  p.message {PACK_INPUT_ERROR}                       when error is set, and no cards (R3.7)
  article.card[data-verdict=<verdict>]               open cards
    h4 {reading}
    p.verdict {verdictLabel}
    p {reason}
    p.label {FROM_DOCUMENT} + blockquote[data-quote=document] {passage}    per passage (R4.4)
    p {NOT_FOUND} {description}                                            per absence (R4.5)
    ul.reasons > li {reviewLine}                                           (R4.6)
    blockquote[data-quote=law] {quotedText} + p {citation} + p {retrieved} + p {source}   (R4.3)
    p.label {GUIDANCE_LABEL} + blockquote[data-quote=guidance] ... same lines             (R4.7)
  details.card[data-verdict=not_applicable]          collapsed by default (R4.8)
    summary > span {reading} + span {verdictLabel}
    the same body as an open card, without h4 and p.verdict
```

The heading order is h1, h2, h3, h4 with no level skipped (R2.6). Passages and clause texts are text nodes, so no Pasted_Text is ever parsed as HTML.

### DOM binding (`skeleton/browser/dom.ts`)

```ts
export function mountShell(config: AppConfig, root: HTMLElement): void;
export function toDom(node: ViewChild, doc: globalThis.Document): globalThis.Node;  // createElement, setAttribute, createTextNode only
```

`mountShell` does only this: `loadShell`; `root.replaceChildren(toDom(renderPage(...)))`; `document.documentElement.style.setProperty("--accent", config.accentColour)` (a CSSOM call, which `style-src 'self'` allows); and three listeners: `input` on the textarea clears `#results` and `#status`; `click` on Sample sets the value, clears, and calls `check.focus()`; `click` on Check sets `#status` to `STATUS_CHECKING`, then in `setTimeout(..., 0)` runs `runCheckRun`, replaces `#results` and sets `#status`. It never uses `innerHTML`, storage, cookies, `location`, `history`, `console` or any network API (R8.1, R8.4, R8.5).

### Styles (`skeleton/browser/shell.css`)

One file, copied to each App's `dist/app.css`. System font stack; `body { font-size: 1rem; line-height: 1.5 }`; reading column `max-width: 70ch`; no `font-size` below `1rem` and no `line-height` below 1.5 (R2.7). No `transition`, `animation` or `@keyframes` at all, so reduced motion needs nothing more (R2.10). Background is white `#FFFFFF` everywhere except the title bar and the Check_Button, which use `var(--accent)` with white text (R1.4).

| Use | Colour | Contrast with #FFFFFF |
|---|---|---|
| body text | #1F1F1F | 16.48 to 1 |
| possible violation label and border (amber) | #8A5300 | 6.33 to 1 |
| needs human review label and border (blue-gray) | #44546A | 7.71 to 1 |
| pass label and border (green) | #2E6B30 | 6.44 to 1 |
| not applicable label and border (gray) | #595959 | 7.00 to 1 |
| focus outline (`:focus-visible`, 3px, offset 2px) | #005FCC | 5.98 to 1 |

The verdict name is always shown as text (R2.9). The test reads every `#rrggbb` in a `color` declaration and requires 4.5 to 1 against white, and every one in a `border` or `outline` declaration requires 3 to 1.

## Data Models

The types above are the data models. In summary:

- **App_Config**: `AppConfig` and `ShippedPack` in `app-config.ts`.
- **Extraction_Plan**: `ExtractionPlan`, with one `ExtractionRule` per Field: `statement { quoteForms }`, `label_line { labels, needsAmount }`, `pay_range {}`, `search_only {}`.
- **Card view model**: `ResultsScreen`, `PackSection`, `VerdictCardView`, `EvidenceView`, `ClauseView` in `cards.ts`, rendered to `ViewNode`.
- **Document and results**: spec 01's `Document` with `origin: "pasted_text"`, `ExtractionResult`, `Report` and `CheckResult`, unchanged.

## The three packs

Common to all three: `version: "1.0.0"`, `ocrThreshold: 90` (unused, the text is never OCR), every Retrieval_Date `2026-11-15`, no Field with `confirm` (D4), and no field `type` other than those in the plans below. In each decision table, "found", "absent" and "unsure" are the Field statuses the Check reads. Spec 01 then adds review reasons on top: any read Field that is unsure adds `unsure_field` (spec 01 R8.1), a Scope_Field that is not found adds `scope_not_confirmed` (spec 01 R8.4) unless the proposal is `not_applicable` with an accepted passage, and any reason makes the verdict Needs_Human_Review. Each table row lists the proposal; rows are tried top to bottom.

### Funeral pack: `ftc-funeral-rule` (`apps/funeral/packs/ftc-funeral-rule/`)

`name: "FTC Funeral Rule: general price list"`, `jurisdiction: "United States, federal"`, `specPath: ".kiro/specs/04-funeral-pack"`. Source for every Clause: `docs/sources/16-cfr-453_2026-11-15.txt`, `sourceUrl: "https://www.ecfr.gov/api/versioner/v1/full/2026-11-12/title-16.xml?part=453"`. Each Quoted_Text below was checked with `containsVerbatim` against that file on Dec 1, 2026; it is the whole of the source line named, except the caption, which is the source line without its last "; and".

**Clause `16-cfr-453.2-b-4-i-c-2`**, law, "16 CFR 453.2(b)(4)(i)(C)(2)", from source line 87:

```
(2) A caption describing the list as a “general price list”
```

**Clause `16-cfr-453.4-b-2-i-a`**, law, "16 CFR 453.4(b)(2)(i)(A)", source line 233:

```
(A) Place the following disclosure in the general price list, immediately above the prices required by § 453.2(b)(4) (ii) and (iii): “The goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected.” Provided, however, that if the charge for “services of funeral director and staff” cannot be declined by the purchaser, the statement shall include the sentence: “However, any funeral arrangements you select will include a charge for our basic services” between the second and third sentences of the statement specified above herein. The statement may include the phrase “and overhead” after the word “services” if the fee includes a charge for the recovery of unallocated funeral provider overhead;
```

**Clause `16-cfr-453.3-a-2-ii`**, law, "16 CFR 453.3(a)(2)(ii)", source line 183:

```
(ii) Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming: “Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial.” The phrase “except in certain special cases” need not be included in this disclosure if state or local law in the area(s) where the provider does business does not require embalming under any circumstances.
```

**Clause `16-cfr-453.3-b-2`**, law, "16 CFR 453.3(b)(2)", source line 191:

```
(2) Preventive requirements. To prevent these deceptive acts or practices, as well as the unfair or deceptive acts or practices defined in § 453.4(a)(1), funeral providers must place the following disclosure in immediate conjunction with the price range shown for direct cremations: “If you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition materials (with or without an outside covering). The containers we provide are (specify containers).” This disclosure only has to be placed on the general price list if the funeral provider arranges direct cremations.
```

**Fields and Extraction_Plan** (R14.8, R14.9). Quote_Forms come from the quoted statements above, and the pack module builds them from the same string constants as the Clause text, so neither is retyped. Every Quote_Form and Label is listed here in full.

| Field ID | Type | Description | Rule | Absence_Search_Terms |
|---|---|---|---|---|
| `caption` | text | A caption that calls the list a "general price list" | statement: "General Price List", "GENERAL PRICE LIST", "General price list", "general price list" | "general price list", "price list" |
| `choose_only_statement` | text | The statement that you may choose only the items you desire | statement: CO1, CO2, CO3 below | "you may choose only", "choose only the items", "goods and services shown below" |
| `embalming_statement` | text | The statement that embalming is not required by law except in certain special cases | statement: EM1, EM2 below | "embalming is not required", "not required by law", "embalming may be necessary" |
| `alternative_container_statement` | text | The statement that you can use an alternative container for a direct cremation | statement: AC1 below | "you can use an alternative container", "alternative containers encase", "the containers we provide" |
| `embalming_price_line` | text | A line that gives the price of embalming | label_line, needsAmount: "Embalming", "EMBALMING" | "embalming $", "embalming: $", "embalming fee", "embalming charge", "price of embalming", "cost of embalming" |
| `direct_cremation_price_line` | text | A line that gives the price of a direct cremation | label_line, needsAmount: "Direct cremation", "Direct Cremation", "DIRECT CREMATION" | "direct cremation $", "direct cremation: $", "direct cremation fee", "direct cremation charge", "price of direct cremation", "cost of direct cremation" |

- CO1, the statement as quoted: "The goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected."
- CO2, with the sentence the Clause adds between the second and third sentences, ended with a full stop: "The goods and services shown below are those we can provide to our customers. You may choose only the items you desire. However, any funeral arrangements you select will include a charge for our basic services. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected."
- CO3, CO2 with "and overhead" after "basic services": "... will include a charge for our basic services and overhead. If legal ..." (the rest as CO2).
- EM1, as quoted: "Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial."
- EM2, with "except in certain special cases" left out and the first word capitalised: "Embalming is not required by law. Embalming may be necessary, however, ..." (the rest as EM1).
- AC1, ending before "(specify containers)": "If you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition materials (with or without an outside covering). The containers we provide are"

The price-line terms are chosen so that none appears in any Quote_Form. Otherwise a found statement with no price line would make the price-line Field unsure, and spec 01 R8.1 would turn every Pass into Needs_Human_Review. A test checks this for every pair.

**Checks.** All four have `cites: []`. Checks 2 to 4 have `scopeFields: ["caption"]` (R14.3).

Check 1 `gpl-caption`: implements `16-cfr-453.2-b-4-i-c-2`; reads `caption`; canPropose pass, needs_human_review (D8).

| caption | Proposal | Evidence | Reason |
|---|---|---|---|
| found | pass | passage: caption | The text shows the caption "general price list". |
| absent or unsure | needs_human_review | none | The text does not show that it is a general price list. |

Check 2 `choose-only-statement`: implements `16-cfr-453.4-b-2-i-a`; reads `caption`, `choose_only_statement`; canPropose pass, possible_violation, needs_human_review.

| caption | statement | Proposal | Evidence | Reason |
|---|---|---|---|---|
| not found | any | needs_human_review | none | The text does not show that it is a general price list, so this rule may not apply. |
| found | found | pass | passage: statement | The price list shows this statement. |
| found | absent | possible_violation | absence: `choose_only_statement` | This statement was not found in the price list. |
| found | unsure | needs_human_review | none | Some words in the text are close to this statement but do not match it exactly. |

Check 3 `embalming-statement`: implements `16-cfr-453.3-a-2-ii`; reads `caption`, `embalming_statement`, `embalming_price_line`.

| caption | statement | price line | Proposal | Evidence | Reason |
|---|---|---|---|---|---|
| not found | any | any | needs_human_review | none | The text does not show that it is a general price list, so this rule may not apply. |
| found | found | any | pass | passage: statement | The price list shows this statement. |
| found | unsure | any | needs_human_review | none | Some words in the text are close to this statement but do not match it exactly. |
| found | absent | found | possible_violation | absence: `embalming_statement`; passage: price line | The price list shows a price for embalming, and this statement was not found. |
| found | absent | absent or unsure | needs_human_review | none | The price list does not show a price for embalming. |

Check 4 `alternative-container-statement`: implements `16-cfr-453.3-b-2`; reads `caption`, `alternative_container_statement`, `direct_cremation_price_line`. The same table as Check 3, with "direct cremation" for "embalming" in the last two reasons: "The price list shows a price for direct cremation, and this statement was not found." and "The price list does not show a price for direct cremation."

**Remedy** (R14.10): `request-to-funeral-home`, kind `request_to_business`, recipient "The funeral home", reliesOn all 4 Clauses, prefills `pack_name`, `citations` and `evidence` from the Report. Deeds are deferred, so no screen shows it yet.

### California pack: `ca-lab-432-3` (`apps/pay-range/packs/ca-lab-432-3/`)

`name: "California pay scale in job postings"`, `jurisdiction: "California"`, `specPath: ".kiro/specs/05-pay-range-ca-pack"`. The 4 Clauses are copies of the test pack's (R15.2), with the same IDs, Citations, Quoted_Text, paths and `sourceUrl`s. The test-only pack in `skeleton/test/fixtures/packs/ca-432-3-test/` stays as it is and unregistered (R15.12).

| Clause ID | Kind | Citation | Source and line | Quoted_Text |
|---|---|---|---|---|
| `ca-lab-432.3-c3` | law | Cal. Lab. Code 432.3(c)(3) | `docs/sources/ca-lab-432.3_2026-11-15.txt`, line 10 | (3) An employer with 15 or more employees shall include the pay scale for a position in any job posting. |
| `ca-lab-432.3-m1` | law | Cal. Lab. Code 432.3(m)(1) | same file, line 10 | “Pay scale” means a good faith estimate of the salary or hourly wage range that the employer reasonably expects to pay for the position upon hire. |
| `ca-dlse-faq-remote` | guidance | California Labor Commissioner's Office, Pay Transparency FAQ (Aug 24, 2026) | `docs/sources/guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt`, line 109 | The Labor Commissioner’s Office interprets this to mean that the pay scale must be included in the job posting if the position may ever be filled in California, either in-person or remotely. |
| `ca-dlse-faq-link` | guidance | same | same file, line 119 | No, the pay scale for a position must be included in a job posting itself. |

| Field ID | Type | Description | Rule | Absence_Search_Terms |
|---|---|---|---|---|
| `pay_scale` | money_range | The salary or hourly wage range the text states for the job | pay_range | "pay scale", "pay range", "salary", "hourly", "per hour", "per year", "$" |
| `employer_size` | number | How many employees the employer has | label_line: "Company size", "Company Size", "Employer size", "Number of employees", "Number of Employees", "Employees", "Headcount" | "employees", "headcount", "company size", "employer size", "staff of" |
| `work_location` | location | Where the job is done | label_line: "Location", "Work location", "Work Location", "Job location", "Job Location", "Office location", "Office Location" | "location", "located", "remote", "on-site", "onsite", "hybrid" |

Check `pay-scale-in-posting`: implements `ca-lab-432.3-c3`, `ca-lab-432.3-m1`; cites both FAQ Clauses; reads `pay_scale`, `employer_size`, `work_location`; scopeFields `employer_size`, `work_location`; canPropose all 4.

| Row | Condition | Proposal | clauseIds | Evidence | Reason |
|---|---|---|---|---|---|
| 1 | size found, value < 15 | not_applicable | c3 | passage: size line | The text says the employer has fewer than 15 employees. |
| 2 | location found, `state` set and not "CA" | not_applicable | c3 | passage: location line | The text places the job outside California. |
| 3 | location found, no `state`, text holds "remote" as a whole word in any case | needs_human_review | c3, faq-remote | none | The Labor Commissioner's FAQ reads the law to cover remote jobs that may be filled in California. That is guidance, not law, so a person needs to look at this job. |
| 4 | location found, no `state` | needs_human_review | c3 | none | The text does not show whether the job is in California. |
| 5 | size not found, or location not found | needs_human_review | c3 | none | The text does not show the employer's size and where the job is, so a person needs to check whether this rule applies. |
| 6 | pay unsure | needs_human_review | c3, m1, faq-remote, faq-link | none | The pay in the text could not be read as one range. A person needs to check it. |
| 7 | pay found (size >= 15, state "CA") | pass | c3, m1 | passage: pay range | The text states a pay scale. |
| 8 | pay absent | possible_violation | c3, m1 | absence: `pay_scale` | No pay scale was found in the text. |

Rows 1 to 8 cover R15.4 to R15.10. Spec 01 puts the FAQ Clauses on the card only for review results, under "Agency guidance, not law".

Remedy `complaint-labor-commissioner`: `complaint_to_agency`, recipient "California Labor Commissioner's Office", reliesOn `ca-lab-432.3-c3`, prefills `evidence` and the `pay_scale` Field.

### Washington pack: `wa-rcw-49-58-110` (`apps/pay-range/packs/wa-rcw-49-58-110/`)

`name: "Washington wage or salary range in job postings"`, `jurisdiction: "Washington"`, `specPath: ".kiro/specs/05-pay-range-wa-pack"`. Source `docs/sources/wa-rcw-49.58.110_2026-11-15.txt`, `sourceUrl: "https://app.leg.wa.gov/RCW/default.aspx?cite=49.58.110"`. No guidance Clause (R16.2).

| Clause ID | Citation | Line | Quoted_Text |
|---|---|---|---|
| `wa-rcw-49.58.110-1-a-i` | RCW 49.58.110(1)(a)(i) | 13 | The employer must disclose in each posting for each job opening: (i) The wage scale or salary range, except where the employer is offering only a fixed wage amount for the opening, the employer must disclose the fixed wage amount rather than a scale or range |
| `wa-rcw-49.58.110-1-a-ii` | RCW 49.58.110(1)(a)(ii) | 13 | (ii) a general description of all of the benefits and other compensation to be offered to the hired applicant. |
| `wa-rcw-49.58.110-3` | RCW 49.58.110(3) | 23 | This section only applies to employers with 15 or more employees. |

| Field ID | Type | Description | Rule | Absence_Search_Terms |
|---|---|---|---|---|
| `pay_range` | money_range | The wage scale or salary range the text states for the job | pay_range | "wage", "salary", "pay range", "pay scale", "hourly", "per hour", "per year", "$" |
| `benefits` | text | A general description of the benefits and other compensation for the job | search_only | "benefit", "insurance", "401(k)", "401k", "retirement", "pension", "paid time off", "vacation", "sick leave", "parental leave", "holiday", "bonus", "commission", "equity", "stock option", "health", "dental", "tuition", "stipend", "perks", "compensation" |
| `employer_size` | number | How many employees the employer has | label_line, as in the California pack | as in the California pack |
| `work_location` | location | Where the job is done | label_line, as in the California pack | as in the California pack |

Both Checks read `employer_size` and `work_location` as Scope_Fields and share rows 1 to 4:

| Row | Condition | Proposal | Evidence | Reason |
|---|---|---|---|---|
| 1 | size found, value < 15 | not_applicable | passage: size line | The text says the employer has fewer than 15 employees. |
| 2 | location found, `state` set and not "WA" | not_applicable | passage: location line | The text places the job outside Washington. |
| 3 | location found, no `state` | needs_human_review | none | The text does not show whether the job is in Washington. |
| 4 | size not found, or location not found | needs_human_review | none | The text does not show the employer's size and where the job is, so a person needs to check whether this rule applies. |

Check `wa-pay-range`: implements `1-a-i` and `3`; reads `pay_range`, `employer_size`, `work_location`; canPropose all 4. After rows 1 to 4: pay found gives pass with the range as passage, "The text states a pay range."; pay absent gives possible_violation with an absence for `pay_range`, "No pay range was found in the text."; pay unsure gives needs_human_review, "The pay may be a single amount, a shorthand amount such as \"$85k\", or more than one range. A person needs to check it." (R16.6, R16.7). The Clause's own text, quoted on the card, says a fixed wage amount is allowed, which is why a single amount goes to a person.

Check `wa-benefits`: implements `1-a-ii` and `3`; reads `benefits`, `employer_size`, `work_location`; canPropose possible_violation, needs_human_review, not_applicable. After rows 1 to 4: benefits absent gives possible_violation with an absence for `benefits`, "No description of benefits or other compensation was found in the text."; benefits unsure gives needs_human_review, "The text mentions benefits or other pay. A person needs to check that it describes all of the benefits and other compensation." (R16.8, D9).

Remedy `complaint-lni`: `complaint_to_agency`, recipient "Washington State Department of Labor & Industries", reliesOn all 3 Clauses, prefills `evidence`.

### Pack_Specs (R17)

Each Pack_Spec `requirements.md` starts with its title, then the line "Approved Dec 1, 2026 by the user." (R17.3). It has one requirement per law Clause, with a User Story and EARS criteria that each cite a Clause_Id as `[clause:<id>]`, and it quotes every Clause's Quoted_Text in a block quote (R17.1, R17.2). The decision tables above become its criteria, one criterion per row. Guidance Clause IDs are cited in the California spec, because spec 01's `checkPackSpecs` reports any declared Clause the spec does not cite. A spec cites no ID its pack does not declare.

## Sample documents (R19)

Constructed for this spec. Each is exported as a string from `apps/<app>/src/sample.ts`, with lines joined by U+000A.

Funeral, `apps/funeral/src/sample.ts`:

```
Sample document, not a real business
[Business name]
[Street address]
[Telephone number]

GENERAL PRICE LIST
These prices are effective as of [Date].

The goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected.

Basic services of funeral director and staff: $2,195
Transfer of remains to funeral home: $395
Embalming: $795
Other preparation of the body: $250
Use of facilities and staff for viewing: $450
Direct cremation with alternative container: $1,495
If you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition materials (with or without an outside covering). The containers we provide are [list of containers].
Immediate burial with container provided by the purchaser: $1,695
```

Expected cards: caption Pass ("Found"), choose-only statement Pass ("Found"), alternative container statement Pass ("Found"), embalming statement Possible violation ("Missing", with the "Embalming: $795" line as a passage).

Pay-range, `apps/pay-range/src/sample.ts`:

```
Sample document, not a real business
[Business name] is hiring a Data Analyst.

Location: Seattle, Washington
Company size: 250 employees
Schedule: Full time, Monday to Friday

Pay range: $78,000 - $96,000 per year

About the role
You will build reports, clean data and answer questions from other teams.

What you need
Two years of work with spreadsheets and SQL.
Clear writing.

How to apply
Send your application through [Application link].
```

Expected cards: Washington pay range Pass ("Found", value 78,000 to 96,000 USD per year), Washington benefits Possible violation ("Missing"), California Not applicable ("Does not apply", the location line names Washington).

Neither sample holds a name of a real business or person, a street address, a telephone number, an email or web address, or a date in digits, so the 7-digit test of R19.4 cannot trip on a date with its hyphens removed.

## App configurations (R1.5)

| Member | `apps/funeral/src/config.ts` | `apps/pay-range/src/config.ts` |
|---|---|---|
| packs | `[ftc-funeral-rule]` | `[ca-lab-432-3, wa-rcw-49-58-110]` |
| title | Check a funeral home's price list | Check a job posting for pay information |
| forWhom | For anyone who was given a general price list by a funeral home and wants to see which statements the FTC Funeral Rule asks for. | For job seekers who want to see whether a posting for a job in California or Washington states its pay. |
| accentColour | #3B5B7A (7.09 to 1 with white) | #2F5D50 (7.49 to 1 with white) |
| sampleDocument | the funeral sample | the pay-range sample |
| notChecked | It does not check whether prices are fair or correct. / It does not check the casket price list, the outer burial container price list or the statement of goods and services selected. / It does not check the other items a general price list must show, such as each itemized price. / It does not check state funeral law. | It does not check New York State, New York City or Colorado law. / It does not check whether the pay range is a good faith estimate. / It does not check whether a single fixed pay amount meets the Washington rule. A person needs to look at that. |

`apps/<app>/src/main.ts` is two lines: import the config and `mountShell`, then call `mountShell(config, document.getElementById("shell"))` when the element exists.

## Static build (R20)

Root `package.json` changes:

```json
"scripts": {
  "build:funeral": "node scripts/build-app.mjs funeral",
  "build:pay-range": "node scripts/build-app.mjs pay-range",
  "build": "npm run build:funeral && npm run build:pay-range",
  "typecheck": "tsc -p tsconfig.json && tsc -p tsconfig.browser.json"
},
"devDependencies": { "esbuild": "0.28.2" }
```

esbuild 0.28.2 was the current version on npm on Dec 1, 2026 (`npm view esbuild version`). It is pinned with no range operator (R20.1), it is MIT licensed, and it is the only new dependency.

`scripts/build-app.mjs` exports `buildApp(app, { outdir } = {})` for tests and runs it when called from the command line. `app` must be `funeral` or `pay-range`. It:

1. Removes `outdir` (default `apps/<app>/dist`) and creates it.
2. Calls `esbuild.build({ absWorkingDir: <repo root>, entryPoints: ["apps/<app>/src/main.ts"], bundle: true, format: "iife", platform: "browser", target: "es2022", outfile: <outdir>/app.js, metafile: true, charset: "ascii", legalComments: "none", sourcemap: false, minify: false, logLevel: "warning" })`. `charset: "ascii"` writes every non-ASCII character as an escape, so the bundle holds no literal dash characters.
3. Checks `metafile.inputs`: every key must start with `skeleton/src/`, `skeleton/browser/` or `apps/<app>/`. A key under `node_modules/`, `server/`, `skeleton/html/`, `skeleton/repo-check/`, or any `node:` import fails the build with the key named (R20.4). esbuild resolves the `@shall/skeleton` workspace link to its real path, so imports through it appear as `skeleton/...`.
4. Copies `skeleton/browser/shell.css` to `<outdir>/app.css` and `apps/<app>/index.html` to `<outdir>/index.html`.
5. Returns `{ files: ["index.html", "app.js", "app.css"], inputs }`.

`dist` layout: `index.html`, `app.js`, `app.css`, nothing else. `.gitignore` already holds `dist/`, which covers `apps/*/dist/` (R20.7).

`apps/<app>/index.html`:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'">
<meta name="referrer" content="no-referrer">
<title>{the App_Config title}</title>
<link rel="stylesheet" href="app.css">
<script src="app.js" defer></script>
</head>
<body>
<div id="shell"></div>
<noscript>This page needs JavaScript to check your text. Nothing you paste is sent anywhere.</noscript>
</body>
</html>
```

- The script is a classic `defer` script in IIFE format, not `type="module"`. Browsers refuse module scripts from `file://` pages because a `file://` page has an opaque origin and module scripts are fetched in CORS mode. A classic script from the same folder loads (R20.6).
- `script-src 'self'` and `style-src 'self'` allow only the two files next to `index.html` (R8.2). No inline script, inline style or style attribute is used. The accent colour is set through the CSSOM (`style.setProperty`), which CSP does not block.
- On `file://`, how `'self'` matches a sibling file is browser-specific, because a `file://` origin is opaque. The task list includes opening both built Apps from disk in current Chrome, Edge, Firefox and Safari. If a browser refuses `app.js` under `'self'`, see Open questions Q6 for the fallback.

## README outline (R21)

1. What Shall is: two sentences from `product.md`.
2. What the skeleton does: one paragraph naming the deterministic extractor, the check engine, the four verdicts and the evidence rules.
3. The two Apps: funeral (FTC Funeral Rule, 16 CFR 453.2(b)(4)(i)(C)(2), 453.4(b)(2)(i)(A), 453.3(a)(2)(ii), 453.3(b)(2)) and pay-range (Cal. Lab. Code 432.3(c)(3) and 432.3(m)(1); RCW 49.58.110(1)(a)(i), (1)(a)(ii) and (3)).
4. Run it: `npm install`, `npx vitest --run`, `npm run build:funeral`, `npm run build:pay-range`, `npm run build`, then open `apps/funeral/dist/index.html` or `apps/pay-range/dist/index.html` in a browser.
5. How to add a law: one Pack_Spec, one pack module, one Extraction_Plan, one line in `packs/index.ts`.
6. Privacy: the text stays in the page.
7. Deferred: spec 02 tasks 14 to 38, Next.js, AWS Amplify, Amazon Textract, Amazon Bedrock, the server, deeds, scope questions, and the New York State pack (R21.3).
8. "This is information, not legal advice." and the Apache-2.0 licence.

## Steering and hooks (R22)

- `.kiro/steering/design-system.md` front matter becomes `fileMatchPattern: ["apps/**", "skeleton/browser/**", "**/*.tsx", "**/*.jsx", "**/*.css", "**/*.html", "**/tailwind.config.*", "**/postcss.config.*"]` (R22.1). `apps/**` already covers every App source and HTML file.
- `.kiro/hooks/pack-spec-check-on-save.json` matcher becomes, as a JSON string:

  ```
  "(^|[\\\\/])(apps[\\\\/][^\\\\/]+[\\\\/]packs[\\\\/].+\\.ts|skeleton[\\\\/]test[\\\\/]fixtures[\\\\/]packs[\\\\/].+(\\.ts|[\\\\/]requirements\\.md)|\\.kiro[\\\\/]specs[\\\\/][^\\\\/]+[\\\\/]requirements\\.md)$"
  ```

  This matches each pack module and Extraction_Plan, each `packs/index.ts`, each Pack_Spec `requirements.md`, and the test-only pack's `index.ts` and `spec/requirements.md`, with either separator (R22.2). The description names the new paths.
- `.kiro/steering/product.md` gets, directly after its front matter, a block headed "## Shipped for Dec 4" (R22.4) that says: both Apps check pasted text in the browser with the deterministic extractor; the funeral App runs the 16 CFR 453 pack and the pay-range App runs the California and Washington packs; spec 03 is now 03-checks-on-pasted-text and deeds move to a later spec; Next.js, AWS Amplify, Amazon Textract, Amazon Bedrock and the server come later.

## Error Handling

| Situation | What happens | Where |
|---|---|---|
| A Shipped_Pack fails `validatePack` (often a wrong computer date) | `load_failed`: `LOAD_FAILED` in the status line, Check_Button disabled | `loadShell` (R3.2) |
| Paste_Box has no non-whitespace character | `EMPTY_PASTE`, no Check runs | `runCheckRun` (R3.4) |
| Pasted_Text over `MAX_DOCUMENT_CHARS` | spec 02's `document_too_long` message with the limit, no Check runs | `runCheckRun` (R3.5) |
| `runPack` returns input errors for one pack | `PACK_INPUT_ERROR` in that Pack_Section, no cards; other packs still show | `buildResultsScreen` (R3.7) |
| A Check throws or proposes badly | spec 01 gives `check_error`, the card says "Cannot tell" with `CHECK_ERROR_TEXT` | engine, `reasonLine` |
| `normalizeMapped` returns null | Statement and label Fields are unsure, so their Checks give "Cannot tell" | extractor |
| A review reason names no Field or an unknown Field | the Reason_Line ends at the colon with a full stop | `reasonLine` (R6.2) |
| `#shell` missing in the page | `main.ts` does nothing | `main.ts` |

No message holds Pasted_Text, a Field value or a passage. Nothing is logged (R8.5).

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system: a formal statement about what the system should do. Properties are the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Generators live in `skeleton/test/arbitraries-shell.ts`, re-exported from `skeleton/test/arbitraries.ts` (testing.md: one shared module). Apps and their packs come from `loadApps(root)` in `skeleton/test/apps.ts`, which imports every `apps/*/src/config.ts`. The main generators:

- `arbPackText(shipped)`: a Pasted_Text of 0 to 40 Lines drawn from the pack's own vocabulary: whole Quote_Forms, Quote_Forms with one word changed, case changed or split across a line break; Label lines with numbers, Qualifiers and location texts from `arbLocationText`; Range_Candidates from `arbRangeCandidate`; single amounts and shorthand amounts; Absence_Search_Terms; filler words from `arbWord`; Lines separated by any of the line breaks, with White_Space runs from spec 02's `arbWhiteSpaceRun`.
- `arbAppText(app)`: `arbPackText` over all the App's packs, mixed with `arbSampleVariant(app)` (the Sample_Document with Lines removed, repeated or swapped) and spec 02's `arbPastedText`.
- `arbRangeCandidate`: "$" runs with commas and decimals, each joiner (U+002D, `\u2013`, `\u2014`, "to" in any case), an optional second "$", an optional letter suffix, and an optional Period_Phrase in any case.
- `arbLocationText`: state names in any case, "West Virginia", "Virginia", "DC", "D.C.", "District of Columbia", "Washington, DC", "Remote", two-letter codes and city words.
- `arbUnrelatedText`: strings over the Unrelated_Alphabet.
- `installGlobalSpies()` in `skeleton/test/setup/global-spies.ts`: replaces `globalThis.fetch`, `XMLHttpRequest` (a class whose constructor, `open` and `send` record), `navigator.sendBeacon`, `WebSocket`, `localStorage`, `sessionStorage` and `indexedDB` (each a `Proxy` that records any property read, write or call) with `Object.defineProperty`, and returns the record and a restore function. It runs in Node and restores the network guard's `fetch` afterwards.

Generated texts are at most 20,000 characters, so 100 runs stay fast. The 200,000 character limit is covered by the R9.10 budget test and by one example per App at exactly `MAX_DOCUMENT_CHARS`.

### Property 1: Nothing leaves the page

For any App and any Pasted_Text from `arbAppText`, a Check_Run from `runCheckRun(loadShell(config, today), text)` through `toHtml(renderResults(outcome))` makes no Network_Or_Storage_Call: every spy installed by `installGlobalSpies` records nothing.

**Validates: Requirements 8.1, 8.4, 9.8**

### Property 2: Clause text equals the source

For any App and any Pasted_Text from `arbAppText`, every `ClauseView` on every Verdict_Card has `quotedText` identical, code unit for code unit, to the Quoted_Text of the pack Clause with that Citation; that Quoted_Text appears Verbatim in the file at its `sourcePath`; and the date in `retrieved` equals the date on the file's "Retrieved:" line and the date in its file name.

**Validates: Requirements 4.3, 4.7, 14.2, 15.2, 16.2**

### Property 3: Unrelated text changes no verdict

For any App, any Pasted_Text D from `arbAppText` with a non-whitespace character, and any U and V from `arbUnrelatedText` with `U + "\n" + D + "\n" + V` at most `MAX_DOCUMENT_CHARS` long, the Check_Run on the Padded_Text gives the same Verdicts and Card_Readings, card for card, as the Check_Run on D. The same test fails if `checkExtractionPlan` reports `unrelated_character` for any Shipped_Pack, or any Period_Phrase holds an Unrelated_Alphabet character other than U+0020.

**Validates: Requirements 3.8, 9.6, 10.3, 11.3, 12.4**

### Property 4: Found words sit at their offsets

For any App and any Pasted_Text from `arbAppText`, every `passage` EvidenceView equals the Pasted_Text sliced at its Evidence_Passage's offsets, and for every Shipped_Pack every found Field from `extractFields` has `passage.text === text.slice(passage.start, passage.end)`.

**Validates: Requirements 4.4, 9.3**

### Property 5: Every Shipped_Pack is valid

For every Shipped_Pack of every App, `validatePack(pack, localIsoDate(new Date()))` succeeds and `checkRepository(nodeRepoReader(root), packs)` reports nothing, including the match between module and Pack_Spec. The packs come from the registry, so this is a property over every registered pack.

**Validates: Requirements 17.4**

### Property 6: Card wording follows the mapping

For any App and any Pasted_Text from `arbAppText`, every card's `reading` equals the D2 reading for its Check result's Verdict and accepted evidence, and its `verdictLabel` equals the result's `verdictLine`. Every "Missing" card is a Possible_Violation, and every Possible_Violation card shows at least one law Clause's Quoted_Text, its Citation and at least one evidence item.

**Validates: Requirements 4.9, 5.1, 5.2, 5.3, 5.4, 5.5**

### Property 7: No accusing words in Shell copy

For any App and any Pasted_Text from `arbAppText`, the text nodes of `renderPage` and `renderResults` that are not inside a `blockquote[data-quote]`, together with every string in `shell-text.ts` and every App_Config string, hold no Forbidden_Word, no "violation" other than directly after "possible" and one space (case-insensitive), no emoji (`\p{Extended_Pictographic}`), no U+2014, U+2013 or U+2212, and no exclamation mark.

**Validates: Requirements 5.6, 5.7, 18.1, 18.2**

### Property 8: The extractor fills only what the text proves

For any Shipped_Pack and any Text_Document from `arbPackText`, `extractFields` gives each found Field a value with `fitsShape` true, a passage that `checkPassage` accepts, and, for `money`, `money_range` and `number`, a Passage_Number in the passage equal to each number in the value; every absent Field has an Absence_Search that finds no term; no `search_only` Field is found; and `runPack` on the result returns `ok: true`.

**Validates: Requirements 9.1, 9.3, 9.4, 9.5, 9.6, 13.3**

### Property 9: A Quote_Form makes its statement found

For any Statement_Rule of a Shipped_Pack and any Text_Document from `arbPackText` whose text holds no character that NFKC expands (so no `split_expansion` can occur), inserting one of its Quote_Forms as a new Line makes its Field found, with a passage Verbatim equal to one of its Quote_Forms. For any filler text from `arbWord` Lines in which no Quote_Form and no Absence_Search_Term of the Field appears, the Field is absent.

**Validates: Requirements 10.3, 9.6**

### Property 10: Unsure means Cannot tell

For any Shipped_Pack, any Text_Document from `arbPackText`, and any Check of the pack that reads a Field which `extractFields` gives `unsure`, the card shows "Cannot tell" and "Needs human review", and one of its review lines is the `unsure_field` Reason_Line with that Field's description.

**Validates: Requirements 9.7, 5.3, 6.1**

### Property 11: One disclaimer per results screen

For any App and any accepted Pasted_Text from `arbAppText`, `toHtml(renderResults(outcome))` contains the Disclaimer_Line exactly once, and it comes before the first Pack_Section heading.

**Validates: Requirements 7.1**

### Property 12: Same text, same screen

For any App and any Pasted_Text from `arbAppText`, two Check_Runs give deeply equal `CheckOutcome`s and equal `toHtml` output, and two calls of `extractFields` per pack give deeply equal Extraction_Results.

**Validates: Requirements 3.8, 9.9**

## Testing Strategy

Vitest and fast-check, run with `npx vitest --run`. No test calls Bedrock, Textract or any network service, and no test needs a browser (D14). `vitest.config.ts` adds `apps/*/test/**/*.test.ts` to `include`. Property tests use the default 100 runs. When a property fails, its shrunk counterexample becomes an example test in the same file.

### Property tests (`skeleton/test/property/`)

| File | Titles |
|---|---|
| `shell-no-network.property.test.ts` | "P1: a Check_Run makes no network or storage call" |
| `shell-clause-text.property.test.ts` | "P2: every quoted clause on a card equals the pack text and its saved source" |
| `shell-unrelated-text.property.test.ts` | "P3: unrelated text around the paste changes no verdict or reading"; "P3: no Quote_Form, Label, Period_Phrase or Absence_Search_Term holds an unrelated character" |
| `shell-offsets.property.test.ts` | "P4: found words on cards and in Fields sit at their offsets" |
| `shell-card-wording.property.test.ts` | "P6: every Card_Reading and Verdict_Label follows D2" |
| `shell-copy.property.test.ts` | "P7: no accusing word, dash, emoji or exclamation mark in Shell copy" |
| `extract-proves.property.test.ts` | "P8: the extractor fills only what the text proves" |
| `extract-statement.property.test.ts` | "P9: a Quote_Form makes its statement found, and its absence makes it absent" |
| `shell-unsure.property.test.ts` | "P10: an unsure Field gives Cannot tell with its reason line" |
| `shell-disclaimer.property.test.ts` | "P11: the results screen holds the disclaimer once, before the first pack" |
| `shell-deterministic.property.test.ts` | "P12: the same text gives the same screen and the same Fields" |

P5 is in `skeleton/test/repo/apps-packs.test.ts`: "P5: every Shipped_Pack passes validatePack and the Repository_Check".

### Example tests

| File | Titles |
|---|---|
| `skeleton/test/unit/shell-config.test.ts` | "R1.1: an App_Config has packs, title, sentence, accent, sample and Not_Checked_Lines"; "R1.2: a blank title, sentence, sample or Not_Checked_Line is refused"; "R1.3: a malformed accent or one below 4.5 to 1 with white is refused"; "R1.5: the funeral App lists the funeral pack, the pay-range App lists California then Washington" |
| `skeleton/test/unit/shell-source-words.test.ts` | "R1.6: no file under skeleton/browser holds an app word"; "R8.4: no Shell or App source touches storage, cookies, location or history"; "R8.5: no Shell or App source calls console" |
| `skeleton/test/unit/shell-page.test.ts` | "R1.4: the accent is used only by the Header_Band and the Check_Button"; "R2.1: the page shows its parts in order"; "R2.2: the sample button fills the box and moves focus to Check" (with a fake element pair passed to the binding's handler functions); "R2.3: editing the box after a run clears the results"; "R2.4: the scope section lists packs, citations, Not_Checked_Lines and the 3 sentences"; "R2.5: buttons and collapsed cards are native keyboard controls with a focus style"; "R2.6: buttons, label, headings in order, block quotes and lists"; "R2.8: the live region says Checking, then Results are ready" |
| `skeleton/test/unit/shell-css.test.ts` | "R2.7: body text is 16px or more with line height 1.5 or more"; "R2.9: every text colour meets 4.5 to 1 and every border colour 3 to 1"; "R2.10: the styles hold no animation or transition" |
| `skeleton/test/unit/shell-run.test.ts` | "R3.1: packs are validated with the local calendar date"; "R3.2: a failed validation shows the load message and disables Check"; "R3.3: the Text_Document is the paste unchanged, with CRLF, NBSP and BOM kept"; "R3.4: a paste of only whitespace shows the empty message and runs no Check"; "R3.5: a paste over the limit shows the document_too_long message"; "R3.6: each pack runs once in person mode with no answers"; "R3.7: a pack with input errors shows the pack message and no cards"; "R3.8: the same paste gives the same screen" |
| `skeleton/test/unit/shell-cards.test.ts` | "R4.1: one card per Check result, ordered by D5"; "R4.2: a card shows its parts in order"; "R4.3: each law clause shows text, citation, retrieval date and source file"; "R4.4: a passage shows the paste between its offsets"; "R4.5: an absence shows Not found in the document and the Field description"; "R4.6: a review card shows one reason line per reason"; "R4.7: guidance is labelled Agency guidance, not law"; "R4.8: a Not applicable card is collapsed and shows its reading and label"; "R4.9: the Verdict_Label is the verdictLine"; "R5.1: Found", "R5.2: Missing", "R5.3: Cannot tell", "R5.4: Does not apply", "R5.5: See the clause" (each with a constructed CheckResult); "R5.6: violation appears only after possible"; "R5.7: no Forbidden_Word outside quotes"; "R7.2: one section per pack, in order, headed by name and jurisdiction"; "R7.3: no Shell text speaks of what a court or agency may decide"; "R18.3: verdicts are named only by their 4 names and the 5 readings" |
| `skeleton/test/unit/shell-reasons.test.ts` | "R6.1: each review code has its Reason_Line, compared with the table in requirements.md"; "R6.2: a reason with no Field ends at the colon with a full stop"; "R6.3: the check_error line equals CHECK_ERROR_TEXT" |
| `skeleton/test/unit/extract-plan.test.ts` | "R9.2: a plan missing a rule, with an extra rule or with an unsupported type is refused"; "R10.1: a statement rule applies only to text and needs a Quote_Form"; "R10.5: every Quote_Form has a searched run of 3 words"; "R11.1: a label rule applies to text, number and location only"; "R12.1: a pay range rule applies to money_range only"; "R13.1: a search only rule applies to any type"; "R9.2: every Shipped_Pack's plan passes" |
| `skeleton/test/unit/extract-rules.test.ts` | "R9.1: one status per declared Field and no other key"; "R9.4: a value that does not fit its shape is unsure"; "R9.5: a number not in the passage is unsure"; "R9.6: no place and a found term is unsure, no term is absent"; "R9.7: two labelled lines, two ranges or a qualified count are unsure"; "R10.2: statements are found with findQuotePlaces"; "R10.3: the first place wins, and the first form on a tie"; "R10.4: a split expansion is unsure"; "R11.2: a label matches at line start after White_Space, not before a letter, with an amount when asked"; "R11.3: text, number and location values"; "R11.4: two matching lines or not one number is unsure"; "R12.2: each joiner, optional second $, optional period"; "R12.3: $85k-$120k is unsure"; "R12.4: one range gives min, max, USD and period"; "R12.5: two different ranges are unsure"; "R12.6: $25 per hour alone is unsure"; "R13.2: search only gives absent or unsure"; "R9.8: the extractor runs with every network and storage global replaced by a throwing stub" |
| `skeleton/test/unit/states.test.ts` | "R11.5: a full state name sets the state in any case"; "R11.5: West Virginia names one state, WV"; "R11.5: Virginia and West Virginia name two states and set none"; "R11.5: Washington, DC and D.C. set no state"; "R11.5: CA and WA alone set no state"; "R11.5: the 50 names map to the 50 state codes of spec 02" (read with `readStateCodes`) |
| `skeleton/test/unit/period-phrase.test.ts` | "R12.2: each Period_Phrase maps to its period in any case and not inside a longer word" |
| `skeleton/test/repo/extract-budget.test.ts` | "R9.10: extraction takes under 500 ms for every Shipped_Pack on a 200,000 character text" |
| `skeleton/test/repo/apps-packs.test.ts` | "P5: ..." (above); "R17.1: each Pack_Spec has one requirement per law clause with cited criteria"; "R17.2: each Quoted_Text appears Verbatim in its Pack_Spec"; "R17.3: each Pack_Spec starts with the approval line"; "R17.4: every Shipped_Pack passes validatePack and the Repository_Check"; "R17.5: each App registers its packs in packs/index.ts"; "R17.6: pack text shown on cards follows Requirement 18"; "R15.12: the test pack is unchanged and no App imports it" (hash of its files recorded in the test) |
| `skeleton/test/repo/sample-documents.test.ts` | "R19.1: each sample starts with the Sample_Label"; "R19.2: each sample gives a Found and a Missing card"; "R19.3: samples use placeholders for names, addresses and contacts"; "R19.4: no 7-digit run, @, http or www in a sample"; "R18.1: samples, App_Configs, reason lines, check reasons and Field descriptions hold no emoji, dash or exclamation mark" |
| `skeleton/test/repo/app-build.test.ts` | "R20.1: esbuild is the only new dev dependency, pinned exactly"; "R20.2: build:funeral, build:pay-range and build exist"; "R20.3: a build writes index.html, app.js and app.css" (to a temp folder); "R20.4: the bundle reads only skeleton/src, skeleton/browser and its App"; "R20.5: no UI framework, runtime dependency or server"; "R20.6: index.html loads a classic same-folder script"; "R20.7: apps/*/dist is ignored by Git"; "R8.2: index.html carries the CSP"; "R8.3: the built files load nothing from outside dist" |
| `skeleton/test/repo/readme.test.ts` | "R21.1: the README names Shall, the skeleton, both Apps, their packs and citations"; "R21.2: the README gives install, test, build and open commands"; "R21.3: the README lists every deferred item"; "R21.4: the README holds the disclaimer and follows the copy rules" |
| `skeleton/test/repo/steering-hooks.test.ts` | "R22.1: design-system.md matches every Shell and App source file"; "R22.2: the pack-spec hook matches every pack, plan, registry and spec file"; "R22.3: the hook matcher accepts / and \\ for every registered pack"; "R22.4: product.md starts with the Shipped for Dec 4 block" |
| `apps/funeral/test/ftc-funeral-rule.test.ts` | "R14.1: the pack, plan and spec are where D13 says"; "R14.2: 4 law clauses with citations and source text"; "R14.3: one Check per clause, Checks 2 to 4 scoped on the caption"; "R14.4: caption found gives Pass, absent gives Needs human review"; "R14.5: choose-only statement Pass and Possible violation"; "R14.6: embalming Pass, Possible violation with the price line, and Needs human review with no price"; "R14.7: alternative container Pass, Possible violation with the price line, and Needs human review with no price"; "R14.8: the plan uses statement and label rules"; "R14.9: Quote_Forms are the quoted statements and their allowed variants"; "R14.10: a remedy relies only on law clauses"; "R14.2: price-line terms appear in no Quote_Form" |
| `apps/pay-range/test/ca-lab-432-3.test.ts` | "R15.1" to "R15.11", one title per criterion, each with a document that gives that row's verdict |
| `apps/pay-range/test/wa-rcw-49-58-110.test.ts` | "R16.1" to "R16.9", one title per criterion, each with a document that gives that row's verdict |

Pack example tests build their documents from the pack's own Quote_Forms, Labels and the Sample_Document, and read Clause text from `docs/sources/`, so no law text is retyped. Each pack test file has a document that passes and one for each non-pass verdict its Checks can return (testing.md). The tasks keep a table that maps every R and P ID to its test, as testing.md asks.

### Checks in tasks (manual)

1. Open each built `index.html` from disk in current Chrome, Edge, Firefox and Safari, press "Use the sample" and "Check", and confirm the cards and that the browser's network panel shows no request after load.
2. Use the page with a keyboard only and with a screen reader (NVDA or VoiceOver), and confirm both live region texts are announced.
3. Turn on reduced motion and confirm nothing moves.

## Open questions

All Clauses this design needs are in the saved sources, and every Quoted_Text above was checked against its file. These points need a decision from you. Each has a default, which this design uses until you decide.

- **Q1. Two direct cremation price lines.** Many real price lists show 2 direct cremation lines (container provided by the purchaser, and alternative container). R11.4 makes that Field unsure, so the alternative container card says "Cannot tell" even when the statement is there. Default: keep R11.4 for this version, and note it in the Pack_Spec.
- **Q2. Choose-only variants.** CO2 and CO3 end the added sentence with a full stop, which the Clause does not show, and CO3 places "and overhead" after "basic services". The Clause says only "after the word \"services\"", which could also mean another "services" in the statement. Default: CO1 to CO3 as written.
- **Q3. Embalming variant.** EM2 starts with "Embalming" capitalised, because the sentence starts there once the phrase is left out. Matching is case-sensitive. Default: EM2 as written.
- **Q4. Qualified counts.** The Qualifier list (R9.7) makes "fewer than 15", "over 10" and similar counts unsure. Default: as listed.
- **Q5. Places that are not states.** "D.C" without its last full stop is read as the District of Columbia, so it sets no state. A street or town named after a state, such as "Washington Ave", still reads as that state when no other state is named. Default: both as described.
- **Q6. Opening from disk.** If a current browser refuses the same-folder `app.js` under `script-src 'self'` on a `file://` page, the fallback is to inline the script and style in `index.html` and allow them by SHA-256 hash in the CSP, computed at build time. That still allows only the App's own build output (R8.2), but it differs from R20.3, which names separate script and style files. Default: separate files, with the browser check in tasks deciding.
- **Q7. Caption anywhere in the text.** The Statement_Rule finds "general price list" anywhere, so a casket price list that says "see our General Price List" counts as showing the caption, and Checks 2 to 4 would then run on it. R14.8 asks for the Statement_Rule. Default: keep it, and say on the funeral page that the App checks a general price list.

## Revision 2: design review fixes

Approved Dec 2, 2026 by the user. This section records the user's design review of Dec 2, 2026 and the decisions on the open questions (D15 to D20, Requirements 23 to 32).

### Decisions on the open questions

Q1 to Q5 and Q7 keep their defaults. Q6: `app.js` and `app.css` stay separate files. The Apps are opened from the GitHub Pages address or from a local server (`npm run serve`), never from disk, so the `file://` question does not arise. R20.6 changes to match.

### Card layout (R23, R26, D16, D17)

`VerdictCardView` gains `required: string`, the Required_Item. `requiredItem(check, pack)` in `cards.ts` returns the description of the first Field in `check.reads` that is not in `check.scopeFields`, or of the first read Field. `buildCard` takes the Check from the pack by `checkId`.

```
article.card[data-verdict]
  h4 {reading}
  p.verdict {verdictLabel}
  p.required "What the law asks for: " {required}
  p.reason {reason}
  p.absent "Not found in the document: " {description}        per absence, outside both blocks (R23.3)
  div.from-document > p.label "From the document" + blockquote[data-quote=document]...   only with passages (R23.1)
  ul.reasons > li ...
  details.full-clause > summary "Show the full clause"
    div.law-says > p.label "The law says" + clause blocks (blockquote[data-quote=law] ...)   (R23.2)
    div.guidance > p.label "Agency guidance, not law" + clause blocks                      review results only
```

A Not_Applicable card keeps its outer `details`, with the same body inside.

### Summary line (R24, D18)

`buildResultsScreen` adds `summary: string`: for each Verdict in `VERDICT_RANK` order with `n > 0` cards over all sections, `${n} ${VERDICT_LINE[v].toLowerCase()}`, joined by ", "; or "No check could run." when there is no card. `renderResults` puts `p#summary[tabindex=-1].summary` first, before the heading "Results" and the Disclaimer_Line. `ShellElements` gains `showResults(): void`; `onCheck` calls it after replacing the results, and `mountShell` implements it with `summary.scrollIntoView({ block: "start" })` and `summary.focus()`. Scrolling is instant, so reduced motion needs nothing more.

### Page order and layout (R2.1, R25, R27)

`renderPage` builds:

```
header.title-bar > h1
main.layout
  div.input-column
    p.for-whom
    p.sample-prompt "No document at hand?" + button#sample "Use the sample"
    label[for=paste] + textarea#paste
    div.buttons > button#check
    p#status[role=status][aria-live=polite]
  section#results.results-column
  section.scope
footer.site-footer
  p "Built on the Shall skeleton. Both apps share it."
  ul > li > a[href] {text}       one per App_Config link (R29.2)
```

`.layout` is one column. At `min-width: 1024px` it becomes a grid of 2 columns of `minmax(0, 1fr)`, with `.input-column` and `.results-column` side by side and `.scope` across both, inside a 1400 px wide frame. Long words in passages and clauses wrap with `overflow-wrap: anywhere`, so nothing pushes the page wider (R25.3).

`AppConfig` gains `links: readonly [AppLink, ...AppLink[]]`, with `AppLink = { text: string; href: string }`. `checkAppConfig` refuses a blank link text and an `href` that is not a relative path (no ":" and not starting with "//"). The funeral App links to `../pay-range/` and `../`, and the pay-range App to `../funeral/` and `../`. `ViewTag` gains `a` and `footer`.

### Colour sets (R28, D19)

`shell.css` holds every colour as a custom property in 2 sets: `:root` (light) and `@media (prefers-color-scheme: dark) { :root { ... } }`. Every rule uses `var(--...)`. The only literal colour outside the sets is `#FFFFFF` text on `var(--accent)`. `:root` also sets `color-scheme: light dark` and a default `--accent` for the Root_Page.

| Property | Light | Dark |
|---|---|---|
| --bg | #FFFFFF | #121212 |
| --fg | #1F1F1F | #E6E6E6 |
| --muted | #595959 | #B3B3B3 |
| --border | #595959 | #9E9E9E |
| --pv | #8A5300 | #F2B35B |
| --nhr | #44546A | #A9B8CC |
| --pass | #2E6B30 | #8FD19E |
| --na | #595959 | #B3B3B3 |
| --focus | #005FCC | #8AB4F8 |

The test computes each ratio against its set's `--bg` and requires 4.5 to 1 for every property (R28.2). The default `--accent` is `#3B4A5C`.

### Root page and site build (R29, D20)

`scripts/build-site.mjs` exports `buildSite({ outdir })` and runs from `npm run build:site`. It builds each App with `buildApp(app, { outdir: <outdir>/<app> })`, copies `shell.css` to `<outdir>/app.css`, and writes `<outdir>/index.html` from `renderRootPage(apps)` in `skeleton/browser/root-page.ts`, which returns a ViewNode tree that `toHtml` turns into the body. The root page reads each App's title and sentence from its App_Config, imported by the build script, so no text is typed twice. Its CSP is the App CSP, and it has no script. `npm run build` runs `build:funeral`, `build:pay-range` and `build:site`.

### GitHub Pages (R30)

`.github/workflows/pages.yml`: on `push` to `main` and `workflow_dispatch`; permissions `contents: read`, `pages: write`, `id-token: write`; one `build` job (`actions/checkout@v4`, `actions/setup-node@v4` with Node 24, `npm ci`, `npm run typecheck`, `npx vitest --run`, `npm run build:site`, `actions/upload-pages-artifact@v3` with `path: dist`) and one `deploy` job (`actions/deploy-pages@v4`, environment `github-pages`). No secret.

### Browser checks (R31)

Dev dependencies `@playwright/test` and `@axe-core/playwright`, pinned exactly. `playwright.config.ts` runs `e2e/*.spec.ts` in Chromium with one worker, and starts `node scripts/serve.mjs dist 4173` as its web server. `scripts/serve.mjs` serves files from one folder on `127.0.0.1` only, with no directory listing, and refuses paths outside the folder. `npm run test:browser` runs `npm run build:site` and then `playwright test`. `e2e/` is outside the Vitest `include`.

### Mapped normalization (R32)

`normalize-map.ts` keeps one implementation with a flag: `normalizeMapped(s)` uses the ASCII fast path, `normalizeMappedFull(s)` segments every cluster. P15 compares them on `arbMixedText`, which draws from ASCII letters and spaces, letters outside ASCII (`\u00E9`, `\u00DF`, `\u03A9`, `\u4E2D`), combining marks (`\u0301`, `\u0308`), emoji built with escapes (`\u{1F44D}`, a skin tone modifier, a ZWJ sequence, a flag pair), a Prepend character (`\u0600`), the soft hyphen, a hyphen at a line end, U+000D, U+000A and U+000D U+000A.

### Properties added

- **P13** (`shell-evidence-law.property.test.ts`): R23.1, R23.2, on `arbAppOrLoaded` and `arbAppText`, reading the ViewNode tree.
- **P14** (`shell-summary.property.test.ts`): R24.1.
- **P15** (`normalize-fast-path.property.test.ts`): R32.2.

## Revision 3: judges, glance and frame

Approved in advance Dec 2, 2026 by the user. Requirements 33 to 40, properties P16 and P17, decisions D21 to D26. Nothing here changes a verdict name, a verdict rule, a pack clause, the engine, the extractor or the Content-Security-Policy.

### CI workflow (R33)

`.github/workflows/ci.yml`, named "CI": `on: push` (every branch) and `workflow_dispatch`; `permissions: contents: read`; one job on `ubuntu-latest`: `actions/checkout@v4`, `actions/setup-node@v4` (Node 24, npm cache), `npm ci`, `npm run typecheck`, `npx vitest --run`, `npx playwright install --with-deps chromium`, `npm run test:browser`, `npm run build`, and `actions/upload-artifact@v4` with `if: always()` for `test-results/` (the screenshots). `pages.yml` is not touched. `skeleton/test/repo/ci-workflow.test.ts` reads both files.

### README (R34)

New order: title, the two opening paragraphs, "## Judges: try it", then the sections of revision 2, then "## Third-party material and pre-existing work" and "## How Kiro built this", then "## Licence". The third-party section has 3 tables: packages (name, version range from `package.json`, installed version, licence), legal sources (file, URL, retrieved, status) and fonts and assets ("None: system fonts, no images, no icons"). The bundles hold no third-party code: the esbuild metafile check of R20.4 refuses any input under `node_modules`. Status of the sources: law texts (statutes and regulations) are edicts of government, which copyright does not cover (Georgia v. Public.Resource.Org, 590 U.S. 255 (2020)), and federal works are public domain under 17 U.S.C. 105; agency guidance is quoted for reference with its source named, and its status is written as "state agency publication, quoted with attribution". `skeleton/test/repo/readme.test.ts` gains R34.1 to R34.4; R34.3 reads each installed `node_modules/<name>/package.json` and every file name in `docs/sources/`.

### Summary and the dropped line (R35, P16)

`ResultsScreen` gains `headline: { text: string; tone: "possible_violation" | "pass" | "none"; count: number | null }` and `rest: string | null`. `summary` (R24.1) stays. `renderResults` puts first:

```
div#summary.summary[tabindex=-1]
  p.headline[data-tone=<tone>]  span.headline-count {count} + span.headline-words " possible violation"   (tone possible_violation)
                                {text}                                                                  (other tones)
  p.summary-rest {rest}                                                                                 when rest is not null
```

The count uses `--size-display`, the words `--size-h2`; the colour is `var(--pv)` or `var(--pass)`. `cardBody` skips an absence whose description equals `required` (R35.4). The view model keeps every Evidence item, so P6 and the engine rules are unchanged.

### Card numbers and the Document_View (R36, P17, D22 to D24)

`VerdictCardView` gains `number` (from 1, over all sections in display order). Each passage `EvidenceView` keeps `start` and `end`. A rendered card gets `id="card-<n>"` and `tabindex="-1"`, and a `span.card-number` before its reading. In "From the document", each block quote is followed by `p.quote-link > a#quote-<n>-<k>[href=#doc-<n>-<k>][data-jump]` "Show in your document" (k from 1 per card).

`renderDocument(screen, pastedText)` in `skeleton/browser/document-view.ts`:

```
div.document-view
  h2 "Your document"
  p.doc-note "Read-only. Each number leads to its card."
  div.not-in-doc                         only when some card holds an absence
    p.label "Not in this document:"
    ol > li[value=<n>] > a#absent-<n>-<k>[href=#card-<n>][data-jump] {description}
  div.buttons > button#edit[type=button] "Edit the text"
  div.doc-text                           white-space: pre-wrap
    segments of the Pasted_Text in order
```

The segments come from every boundary (0, the text length, each passage start and end). Before a segment, each passage that starts there adds `a.doc-ref#doc-<n>-<k>[href=#card-<n>][data-jump][aria-label="Card <n>"]` {n}. A segment that any passage covers is a `mark` with `data-cards` listing the numbers; any other segment is a text node. So overlapping passages share marks and the text appears once. `ViewTag` gains `mark` and `ol`.

`renderPage` wraps the sample prompt, label, Paste_Box and Check_Button in `div#paste-area`, and adds `section#document.document-column[hidden]` after `section#results` (R2.1 order unchanged). `dom.ts`: `ShellElements` gains `document` and `setMode(mode: "edit" | "read")`, which sets `hidden` on `#paste-area` or `#document`. `onCheck` on results also fills `#document` and calls `setMode("read")`; on a message it calls `setMode("edit")`. `onEdit` clears `#results`, `#document` and `#status`, calls `setMode("edit")` and focuses the Paste_Box. One click listener on the root handles `#edit` and `a[data-jump]`: it calls `preventDefault`, finds the target by id, focuses it (the `summary` of a collapsed card, which opens nothing), and calls `scrollIntoView({ block: "center" })`. The address bar does not change (D23, R8.4).

Layout at 1024 px and wider: `.input-column` at column 1 row 1, `.results-column` at column 2 rows 1 and 2, `.document-column` at column 1 row 2, `.scope` across both columns. Below 1024 px the DOM order puts the Document_View after the results (R36.7).

### Type (R37)

`:root` defines the scale and the stacks once: `--size-body: 1rem`, `--size-h4: 1.125rem`, `--size-h3: 1.25rem`, `--size-h2: 1.5rem`, `--size-h1: 2rem`, `--size-display: 3rem`; `--font-ui: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`; `--font-law: ui-serif, Georgia, Cambria, "Times New Roman", Times, serif`. Every `font-size` is `var(--size-...)`. Law_Words: `blockquote[data-quote="law"]`, `blockquote[data-quote="guidance"]`, `.law-words` (the Required_Item, a span after the "What the law asks for: " prefix) and `.hero-clause`. Document quotes keep `border-left: 4px solid var(--border)` and `--font-ui`; law quotes lose the rule and get the serif. The dark and light sets gain `--mark-bg` (a background, so `--fg` must reach 4.5 to 1 on it, and it is exempt from the check against `--bg`): light `#FFF0B3`, dark `#4D3B00`. The R2.7 test resolves `var(--size-...)`.

### Root page (R38, D25)

`AppConfig` gains `featured: readonly [FeaturedClause, ...FeaturedClause[]]`, `FeaturedClause = { clauseId: string; excerpt?: string }`, one per Shipped_Pack. `checkAppConfig` adds `featured_count`, `featured_unknown_clause`, `featured_not_law`, `featured_not_verbatim` and `featured_no_obligation`. Funeral: `453.3(b)(2)` with the excerpt "funeral providers must place the following disclosure in immediate conjunction with the price range shown for direct cremations". Pay-range: the California clause 432.3(c)(3) and the Washington clause 49.58.110(1)(a)(i), whole.

`scripts/build-site.mjs` builds each App, groups the metafile inputs into Skeleton_Parts (shared parts as the union over both Apps), counts lines (`text.split("\n")` without a last empty item), and passes `RootPageData` to `rootPageHtml`:

```ts
interface RootPageData {
  apps: { title; forWhom; href; packs: { name; citations: string[] }[]; featured: { text; citation; retrieved; excerpt: boolean }[]; lines: { packs: number; settings: number } }[];
  shared: { extractor: number; engine: number; shell: number };
}
```

`renderRootPage` (no app words, all text from the data and `shell-text.ts`):

```
header.title-bar > h1 "Shall"
main.root
  section.hero
    per featured clause: div.hero-item > blockquote.hero-clause[data-quote=law] {text, with mark.obligation around each shall or must} + p.citation {citation} + p.meta {retrieved}
    p.hero-line "Each clause says what a business shall do. Shall checks whether the document does."
  section.apps > h2 "One skeleton, two apps" + per App article.app-card > h3 {title} + p {forWhom} + per pack p.pack-name + ul > li {citation} + p > a.open[href] "Open"
  section.diagram-section > h2 "One skeleton" + p + div.diagram
    ul.diagram-shared > li.part > span.part-name + span.part-lines "<n> lines"
    div.diagram-apps > per App div.part-app > h3 {title} + ul > li.part (Rule packs, Page settings)
    p.diagram-note {each App's added lines against the shared lines}
  section.add-law > h2 "Add a law in four steps" + ol > li {ADD_LAW_STEPS}
  section.scope > h2 SCOPE_HEADING + ul > li SCOPE_SENTENCES
  p.disclaimer {DISCLAIMER}
footer.site-footer > div.frame > p FOOTER_TEXT
```

The joining lines of the diagram are borders of `.diagram-apps` drawn with CSS. Every number is written with digits and a comma for thousands.

### Scope and frame (R39)

The App Scope_Section becomes: `h2`, `h3 "What it checks"` + per pack `p.pack-name` + `ul > li {citation}`, `h3 "What it does not check"` + `ul > li`, `h3 "Your text"` + `ul > li`. The footer holds one `div.frame`, and `.layout`, `.root` and `.frame` share one width rule: `max-width: 70ch` below 1024 px and `1400px` from 1024 px, the same side padding, `margin: 0 auto`.

### Browser checks (R39)

`e2e/pages.spec.ts` changes R31.6 to measure the Document_View, labels links by id, and runs axe with no impact filter on every state with the Document_View shown. `e2e/visual.spec.ts` adds: for each page, width (390, 768, 1440) and scheme, no sideways scroll, footer edges within 1 px of the main content, a screenshot attached with `testInfo.attach`; for each App after checking the sample: the count's computed font size is at least 2.5 times the body size and its colour equals `--pv`; the Document_View's place; one `a.doc-ref` per passage with the card's number; Enter on a quote link focuses its `a.doc-ref`, and Enter on that focuses the card; law quotes have a serif family and document quotes do not; "Edit the text" shows the Paste_Box with the text kept and focus in it.

### Clause auditor (R40)

`.kiro/agents/clause-auditor.json` in the Kiro CLI agent format (`name`, `description`, `prompt`, `tools`, `allowedTools`, `resources`), with read-only tools. Its prompt names the 3 checks and the report format. It is run once with `kiro-cli chat --agent clause-auditor --no-interactive`, and its report is saved by hand to `docs/agent-runs/clause-auditor-2026-12-02.md`.

### Properties added

- **P16** (`shell-headline.property.test.ts`): R35.1 to R35.3, on `arbAppOrLoaded` and `arbAppText`.
- **P17** (`shell-document-view.property.test.ts`): R36.1, R36.3, R36.5, reading the ViewNode tree of `renderDocument`.

## Revision 4: first-time visitors and judges

Approved in advance Dec 3, 2026 by the user. Requirements 41 to 46, properties P18 and P19, decisions D27 to D33. Nothing here changes a verdict name, a verdict rule, a score, a review reason, a pack clause, the engine, the extractor or the Content-Security-Policy.

### Info_Button (R41, D27, D31, D33)

`skeleton/browser/info.ts` holds the one builder and the toggletip state:

```ts
export function info(term: string, text: string): ViewNode;      // span.info > button.info-button + span.info-tip
export function infoFor(key: InfoKey): ViewNode;                 // info(INFO[key].term, INFO[key].text)
export function withTerms(text: string, terms: readonly InfoTerm[]): ViewChild[]; // text with info() after the first place of each term
export type TipEvent = { kind: "hover" | "leave" | "focus" | "blur" | "press"; tip: number } | { kind: "escape" | "outside" };
export interface TipState { readonly open: number | null; readonly pressed: boolean }
export function nextTip(s: TipState, e: TipEvent): TipState;
```

The tree of one Info_Button:

```
span.info
  button.info-button[type=button][aria-label="About <term>"][data-info=<text>]     (no children; the "i" is CSS content)
  span.info-tip[role=status]                                                       (empty until open)
```

`nextTip` (P19): `hover` and `focus` open their tip and keep `pressed` only when that tip was already open; `press` opens its tip with `pressed` set; `blur` closes its own tip; `leave` closes its own tip unless `pressed`; `escape` and `outside` close all.

Texts. `shell-text.ts` gains `INFO: Record<InfoKey, { term: string; text: string }>` for every Shell and Root_Page place, `VERDICT_INFO: Record<Verdict, string>` and `READING_INFO: Record<CardReading, string>`. The Info_Term of a verdict or a reading is the words shown. `AppConfig` gains `infoTerms: readonly InfoTerm[]`, `InfoTerm = { term: string; text: string }`; `checkAppConfig` adds `info_term_blank`, `info_term_not_in_sentence` and `info_text_rules` (R41.9), with the rules of R41.6 in one function, `infoTextProblem`, which the tests also use.

Places (R41.7, R41.8). Inside the element it explains, after its words, for headings, the Headline, the line under it, the Disclaimer_Line, `.verdict`, `.card-number`, `h4` (the reading), `.label`, `.citation`, the `.meta` lines, `.pack-name`, `.part-name`, `.part-lines`, and `.diagram-label`. A collapsed card (D31) becomes `article.card` with the same `p.card-number`, `h4` and `p.verdict` as an open card, then `details.card-more > summary "Show the details"` with the rest of the card. After the element, inside its wrapper, for controls: the Sample_Button and the Check_Button (inside `.sample-prompt` and `.buttons`), "Edit the text", each "Open" link, and the Paste_Box label, which moves into `div.label-row` so that the label's name stays "Paste the text of the document". The list of Reason_Lines gets `p.label` "Why a person needs to look" above it, with its Info_Button. No other text changes.

Behaviour. `skeleton/browser/help-dom.ts` (browser only) binds one set of listeners on the document: `pointerover` and `pointerout` with `pointerType` "mouse" give `hover` and `leave` (the tip is inside `span.info`, so moving onto the tip keeps it open, WCAG 1.4.13); `focusin` and `focusout` on a button give `focus` and `blur`; `click` on a button gives `press` and calls `preventDefault`; `keydown` Escape gives `escape`; `pointerdown` outside every `span.info` gives `outside`. After each event it renders the state: the open tip gets the `data-info` text as its text and the attribute `data-open`; a closed tip is emptied. The open tip is placed with `left: 0`, then shifted so that its box stays 8 px inside `document.documentElement.clientWidth` (CSSOM, allowed by `style-src 'self'`).

Styles. `.info` is `position: relative; display: inline-block`. `.info-button` is 24 by 24 px, round, with a 2 px `var(--focus)` border, `var(--bg)` fill and `content: "i"` in `var(--focus)`, so its non-text contrast is the focus colour's. `.info-tip` is hidden; `.info-tip[data-open]` is `position: absolute; top: calc(100% + 0.25rem); left: 0; z-index: 10`, at most `min(20rem, calc(100vw - 2rem))` wide, in `--font-ui` at `--size-body`, with `var(--bg)`, `var(--fg)` and a 2 px `var(--border)`. No new colour.

### Guide (R42, D29, D30)

Shell text: `GUIDE_HEADING` "New here?", `GUIDE_STEPS` (App) and `ROOT_GUIDE_STEPS` (Root_Page), 3 each; `GUIDE_CLOSE` "Close the guide"; `GUIDE_CLOSED` "The guide is closed. It stays closed until you close this tab."

```
section#guide.guide[aria-labelledby=guide-heading][data-closed-text=<GUIDE_CLOSED>]
  h2#guide-heading "New here?" + info
  ol.guide-steps > li > span.step-name {name} + " " + {words}      (3 items)
  div.buttons > button#guide-close[type=button] "Close the guide"
```

`renderPage(config, state, { guide })` puts it in `.input-column` after the App_Config sentence; `renderRootPage` puts it first in `main`. `help-dom.ts` exports `guideClosed()` and `bindGuide(root)`. On "Close the guide": write the flag (in `try`, D29, R42.4), replace the Guide with an empty `p#guide-status[role=status]`, which the CSS clips to 1 px out of the flow, so the Guide's space collapses; focus the first main action after it (`#sample` or `a.action`) with `preventScroll`; then put `data-closed-text` in the line, so screen readers announce it. The removal runs inside the click, so the browser counts no layout shift (bug fix, Dec 3, 2026: keeping the height left a tall empty box). `mountShell` passes `guide` as true unless `guideClosed()` is true. The Root_Page loads the Help_Script in `head` without `defer`: it adds `guide-closed` to `html` at once when the flag is set (CSS `.guide-closed .guide { display: none }`), so the Guide is hidden before the first paint, and binds the toggletips and the Guide on `DOMContentLoaded`.

### Help_Script and build (D28, R46)

`skeleton/browser/root-main.ts` imports only `help-dom.ts` and `info.ts`. `scripts/build-site.mjs` bundles it with the App options into `dist/help.js` and refuses any input outside `skeleton/browser/`. `rootPageHtml` adds `<script src="help.js"></script>`. `tsconfig.json` excludes, and `tsconfig.browser.json` includes, `skeleton/browser/help-dom.ts` and `skeleton/browser/root-main.ts`. `skeleton/test/repo/byte-budget.test.ts` builds the site into a temporary folder and checks R46.1.

### Principles and their tests (R43)

| Principle | Where the page meets it | Test |
|---|---|---|
| Nielsen 1, visibility of system status | The live region says "Checking", then "Results are ready"; focus moves to the Headline; the Guide says it is closed and for how long. | `skeleton/test/unit/shell-dom.test.ts` "R2.8: the live region says Checking, then Results are ready"; `e2e/help.spec.ts` "R44.3: ${path} closes the Guide with no box left, and keeps it closed in the tab" |
| Nielsen 2, match with the real world | Plain card readings ("Found", "Missing", "Cannot tell", "Does not apply"); every Info_Text is short, plain and free of accusing words. | `skeleton/test/unit/shell-info.test.ts` "R41.6: every Info_Text is 1 or 2 sentences of fewer than 30 words and passes the copy checks"; `skeleton/test/property/shell-copy.property.test.ts` "P7: no accusing word, dash, emoji or exclamation mark in Shell copy" |
| Nielsen 6, recognition rather than recall | An Info_Button next to every term on every card (D33); numbered links from each card to its words and back. | `skeleton/test/property/shell-info.property.test.ts` "P18: info buttons add help and no words"; `e2e/pages.spec.ts` "R36: ${path} shows the document beside its verdicts, with links both ways and Edit the text" |
| Nielsen 5, error prevention | "Use the sample" works with no document at hand; an empty box runs no check; the Check_Button is off when the rules cannot load. | `skeleton/test/unit/shell-run.test.ts` "R3.4: a paste of only whitespace shows the empty message and runs no Check"; `skeleton/test/unit/shell-page.test.ts` "R3.2: on load_failed the Check_Button is disabled and the status line holds the load message" |
| Nielsen 9, help users recognise, diagnose and recover from errors | Each message says what happened and what to do; "Edit the text" keeps the text. | `skeleton/test/unit/shell-run.test.ts` "R3.5: a paste over the limit shows the document_too_long message"; `skeleton/test/unit/shell-dom.test.ts` "R36.6: Edit the text brings back the paste box with the text kept, clears the results, and moves focus to it" |
| Nielsen 10, help and documentation in context | The Guide above the Main_Action and the Info_Buttons next to each term. | `skeleton/test/unit/shell-info.test.ts` "R41.7: every place on the App page and the results holds an Info_Button"; `skeleton/test/unit/shell-info.test.ts` "R42.1: the Guide sits above the main action, with a heading, 3 steps and a close button" |
| WCAG 2.2, 2.5.8 target size (minimum) | Buttons, summaries, links outside sentences and Info_Buttons are 24 by 24 px or more. | `e2e/help.spec.ts` "R43.2: ${path} has targets of at least 24 by 24 px" |
| WCAG 2.2, 2.4.11 focus not obscured (minimum) | Nothing is fixed or sticky; an Info_Tip opens below its button and closes on blur. | `e2e/help.spec.ts` "R43.3: ${path} keeps every focused element in view and uncovered" |
| WCAG 2.2, 1.4.3 and 1.4.11 contrast | 2 colour sets, each colour 4.5 to 1 or more against its background; the Info_Button uses the focus colour. | `skeleton/test/unit/shell-css.test.ts` "R2.9: every colour of the light set meets 4.5 to 1 with its background"; `skeleton/test/unit/shell-css.test.ts` "R28.2: every colour of the dark set meets 4.5 to 1 with its background" |
| WCAG 2.2, 1.4.10 reflow | One column below 1024 px; Info_Tips are kept inside the viewport. | `e2e/help.spec.ts` "R43.4: ${path} does not scroll sideways at 320 px, also with an Info_Tip open" |
| WCAG 2.2, 1.4.13 content on hover or focus | An Info_Tip can be closed with Escape, can be hovered, and stays until the pointer or focus leaves. | `skeleton/test/property/toggletip.property.test.ts` "P19: the toggletip follows its rules"; `e2e/help.spec.ts` "R44.1: ${path} opens an Info_Tip on hover, focus, Enter and tap, and closes it on Escape, a tap outside and blur" |
| One primary action per screen | Only the Check_Button is filled with the Accent_Colour. | `e2e/help.spec.ts` "R43.5: ${path} shows at most one primary action"; `skeleton/test/unit/shell-page.test.ts` "R1.4: the accent is used only by the Header_Band and the Check_Button" |
| Plain-language results first, details on demand | The Headline comes first; each card leads with its reading; the clause sits in a closed "Show the full clause". | `skeleton/test/unit/shell-page.test.ts` "R24.1: the results start with the Results heading, then the Summary_Line, which can take focus"; `skeleton/test/unit/shell-page.test.ts` "R26.3: the clause sits in a collapsed Show the full clause disclosure" |

`skeleton/test/repo/judge-audit.test.ts` reads this table and fails if a named title is not in its file (R43.1).

### Browser checks (R43, R44)

`e2e/help.spec.ts` runs on the Root_Page and each App, before and after checking the sample. A tap is `page.touchscreen.tap` in a context with `hasTouch`. "R43.3" walks the Tab order and tests `document.elementFromPoint` at each element's centre. "R43.5" counts visible buttons and links whose computed background colour is the Accent_Colour. `e2e/pages.spec.ts` lets the keyboard walk take up to 1,000 steps, because each card now has its own Info_Buttons, and lists `/help.js` as a Root_Page file. `e2e/visual.spec.ts` adds 320 px.

### Judge audit (R45)

The audit reads `C:/Hackathons/Kiroween 2026/Rules.md` (read only), the live site, the README and `.kiro/`. The Clause_Auditor runs with `kiro-cli chat --agent clause-auditor --no-interactive --v3`, with a prompt file that adds the Info_Texts, the Guide and the App Info_Terms to its usual 3 checks.

### Properties added

- **P18** (`shell-info.property.test.ts`): R41.1, R41.2, R41.6, R41.7, on `arbAppOrLoaded` and `arbAppText`.
- **P19** (`toggletip.property.test.ts`): R41.3, R41.4, on generated event sequences over 1 to 5 tips.

## Revision 5: design for people and judges

Approved in advance Dec 3, 2026 by the user. Requirements 47 to 56, properties P20 to P22, decisions D34 to D40. Nothing here changes a verdict name, a verdict rule, a review reason, a card reading, a pack clause, an extraction plan, the engine, the extractor, the Sample_Documents or the Content-Security-Policy.

### Files

| Change | Where |
|---|---|
| Storage for the Guide flag and the Theme_Flag, each in `try` | new `skeleton/browser/prefs.ts`: `readGuideClosed`, `writeGuideClosed`, `readTheme`, `writeTheme`. `help-dom.ts` imports it and names no storage itself. |
| Theme before the first paint | new `skeleton/browser/theme-boot.ts` (imports only `prefs.ts`; sets `document.documentElement.dataset.theme = "night"` when the Theme_Flag is set), bundled to `theme.js` by `scripts/build-app.mjs` (each App folder) and `scripts/build-site.mjs` (`dist/`), loaded with `<script src="theme.js"></script>` in `head`, without `defer`, in both App `index.html` files and in `rootPageHtml` before `help.js`. `tsconfig.json` excludes it; `tsconfig.browser.json` includes it. |
| Toggle binding | `bindTheme(doc)` in `help-dom.ts`, called by `mountShell` and `root-main.ts`. It syncs `aria-pressed` with `html[data-theme]` when bound and on each press. |
| App_Config members and checks | `skeleton/browser/app-config.ts`, both `apps/*/src/config.ts`. New problem codes: `blank_moment`, `moment_too_long`, `bad_fact`, `blank_paste_label`, `blank_paste_hint`, `blank_sample_prompt`, `blank_check_label`, `next_step_unknown_check`, `next_step_not_verbatim`, `blank_next_step`, `bad_feature`, `blank_root_panel`, `clause_count_mismatch`. The Site_Build also checks that each Fact's address is in `docs/brief.md` or `docs/sources.md`. |
| Band, Checklist, scope line, Next_Step, App_Feature, results order, form | `render.ts`, `cards.ts` (section order, `nextStep` on each card and `lead` on the screen), new `featured.ts` (the Featured_Clause view both pages use, with `markObligations`), `dom.ts` (print, focus without scroll at 1024 px and wider, the quiet status, the landing highlight), `document-view.ts`. |
| Root_Page | `root-page.ts` (the new order, the Panels, the Skeleton_Plate), `root-main.ts` (`bindTheme`), `scripts/build-site.mjs` (Panel data from the App_Configs, the generated accent block, `theme.js`). |
| Styles, print styles, motion | `skeleton/browser/shell.css` only. |
| Copy | `skeleton/browser/shell-text.ts` and the 2 App_Configs only. |
| Steering | `.kiro/steering/design-system.md`, in the commit of task 18.1, the first code that departs from it. |

### Theme (R47, D34, D35)

```
html[data-theme="night"]?            set by theme.js before the first paint when shall.theme is "night"
  ... header.band > div.frame > div.band-top
        a.home | span.wordmark  "Shall"
        button#theme-toggle.theme-toggle[type=button][aria-pressed=false|true]  "Night reading"
```

`:root` holds the Light_Set and `color-scheme: light`; `html[data-theme="night"]` holds the revision 2 dark values unchanged plus `--surface` and `--pv-tint`, and `color-scheme: dark`. There is no `prefers-color-scheme` query. A press sets or removes `data-theme`, writes the flag (in `try`, R47.4) and sets `aria-pressed`. No colour has a transition.

### App_Config, revision 5 (R49.1)

```ts
voice: "law" | "ui";
moment: readonly [string, ...string[]];             // 1 or 2 sentences
fact?: { text: string; source: string; sourceHref: string };
pasteLabel: string; pasteHint: string; samplePrompt: string; checkLabel: string;
nextSteps: readonly { checkId: string; text: string; quote: string }[];
feature: { kind: "print"; label: string } | { kind: "lead"; heading: string; info: string; checkIds: readonly [string, ...string[]] };
rootPanel: { document: string; heading: string; moment: string; action: string };   // document: "a <document>" for ROOT_LEAD (R1.6)
```

The Lead's Info_Text is `feature.info` in the App_Config, because it names the App's document (D37, R1.6); P18 counts it as an App text, like the Info_Terms.

### Header_Band (R48, R49.2)

```
header.band[data-voice=law|ui]
  div.frame
    div.band-top: a.home[href="../"][aria-label="Shall: one skeleton, two apps"] "Shall" + button#theme-toggle
    div.band-body
      div.band-words: h1 {title} + p.moment {moment joined by a space} + p.fact? {fact.text} " " a[href][rel=noreferrer] {source}
      div.band-clauses: div.band-clause per Featured_Clause: blockquote.hero-clause[data-quote=law] (marked) + p.citation + p.meta "Text retrieved ..." + p.meta excerpt note
```

`--size-band-h1` and `--size-moment` size the heading and the Moment. Inside `.band` and `.panel`, `:focus-visible` uses `var(--band-focus)`, because the focus blue is 1.2 to 1 on the funeral accent. `voice` law: `.band-body` at most 44rem, heading and Moment in `--font-law`. `voice` ui: a 2-column grid at 1024 px and wider.

### Form (R49.5, R53)

```
div#paste-area
  p.sample-prompt  {samplePrompt} " " button#sample.text-button "Use the sample" + info
  div.label-row    label[for=paste] {pasteLabel} + info
  p#paste-hint     {pasteHint}
  textarea#paste[rows=10][aria-describedby=paste-hint]
  div.buttons      button#check {checkLabel} + info
p#status[role=status][aria-live=polite][data-quiet]?     "Checking" and "Results are ready" visually hidden
```

### Checklist (R50, D38, P22)

```
section.checklist[aria-labelledby=checklist-heading]
  h2#checklist-heading "What the law asks the document to show" + info
  for each pack: p.pack-name {name} + info; ol.checklist-items > li[data-check=<id>]
      span.law-words {requiredItem} + " " + span.checklist-cites "(<citations>)" + " " + span.pending "Not checked yet"
  p.checklist-note  Press "<checkLabel>" to check your document against each line.
```

`renderChecklist(config)` builds it; `renderPage` puts it in `section#results`, and `dom.ts` puts it back whenever the results are cleared (edit, sample, a changed paste, D24).

### Results_Screen, revision 5 (R49.3, R49.4, R50.2, R51, R52)

```
h2 "Results" + info
div#summary.summary[tabindex=-1]  p.headline ... + p.summary-rest?
div.feature                         button#print.secondary {label}        (print)
                                  | div.lead > p.lead-label {heading} + info, then blockquote[data-quote=document] + p.quote-link a#lead-quote, or p.lead-line
p.disclaimer
section.pack (most serious first)
  h3 {heading} + info
  p.pack-scope "This checks <n> clauses of this law, not all of it." + " " + a[href=#scope][data-jump] "What is not checked"
  article.card[data-verdict]
    p.card-number "Card <n>" + info
    div.card-head: h4 {reading} + info, span.verdict.verdict-tag {label} + info
    p.required, p.reason, p.absent*, div.from-document?, reasons?
    div.next-step? (possible violation only): p.label "What you can do" + info, p {text}, blockquote[data-quote=law-excerpt] {quote}, p.citation, p.meta "Part of the clause, word for word."
    details.full-clause ...
```

`cards.ts`: `buildResultsScreen(sections, text, extras)` sorts the sections by `min(VERDICT_RANK)` of their cards (error sections rank 4, ties keep App_Config order) before numbering (P21). Each card gets `nextStep: { text, quote, citation } | null` from the App's `nextSteps` when its Verdict is Possible_Violation (P20). The screen gets `lead: { kind: "quote", text, card, k } | { kind: "line", text } | null`. `loadShell` keeps `nextSteps` and `feature` in the ready state, so `runCheckRun` passes them on. The Scope_Section gets `id="scope"` and `tabindex="-1"` as a jump target. P2 and P13 read only `data-quote="law"` and `"guidance"`; the Next_Step excerpt is `law-excerpt` and is checked by P20.

Print (R49.3): `onPrint(root, win)` in `dom.ts` sets `open` on every closed `details` in `#results` and `#document`, calls `win.print()`, and on `afterprint` removes it from those. `@media print` uses the Light_Set values, shows the band's h1, the Headline, the Disclaimer_Line, every card, the Document_View and the Scope_Section, and hides the rest listed in R49.3.

Focus (R52.4): `revealSummary(summary, wide)` focuses with `preventScroll` when `wide` (`matchMedia("(min-width: 1024px)")`), and otherwise scrolls it into view first; `.summary` has `scroll-margin-top: 1rem`.

### Root_Page, revision 5 (R54)

```
header.band > div.frame > div.band-top (span.wordmark "Shall" + toggle) + h1 "Hold a document up to the law" + p.moment {ROOT_LEAD}
main.root
  section#guide
  section.apps: h2 "One skeleton, two apps" + info
    div.panels > article.panel[data-app=<slug>]
      h3 {rootPanel.heading} + info, p.moment {rootPanel.moment}, p.fact? + source link,
      p.panel-action > a.action[href=<slug>/] {rootPanel.action} + info,
      div.band-clause per Featured_Clause, p.pack-name + ul citations per pack
  p.hero-line {HERO_LINE} + info
  section.diagram-section: h2 "The skeleton both apps share" + info, p {DIAGRAM_SENTENCE}
    div.diagram
      div.limb[data-side=left]  (first App: h3, own lines, ul of 2 parts)
      div.spine (p.diagram-label shared lines, ul.vertebrae of 3 parts)
      div.limb[data-side=right] (second App)
  section.add-law, section.scope, p.disclaimer
footer.site-footer > div.frame > p {FOOTER_TEXT} + p {KIROWEEN_LINE}
```

`scripts/build-site.mjs` builds `RootPageApp` from each App_Config (`slug`, `rootPanel`, `fact`, the Featured_Clauses, packs, lines) and appends the generated block of R54.3 to `dist/app.css` only; the App folders keep the plain `shell.css`. The Skeleton_Plate is a 3-column grid at 768 px and wider (limb, spine, limb), with 4 px `--bone` connectors drawn by `::before` on each limb, and one column below. Its colours are `--plate`, `--vertebra`, `--bone` and `--bone-muted`, the same in both sets.

### Tokens (shell.css)

Light (`:root`): the revision 2 light values plus `--surface: #F3F4F6; --pv-tint: #FDF3E1; --band-fg: #FFFFFF; --band-focus: #FFFFFF; --ease-out: cubic-bezier(0.23, 1, 0.32, 1); --size-band-h1: clamp(2rem, 1.2rem + 2.6vw, 3.5rem); --size-moment: clamp(1.25rem, 1rem + 0.9vw, 1.75rem)`. Night (`html[data-theme="night"]`): the revision 2 dark values plus `--surface: #1C1F23; --pv-tint: #2A2112`. Plate (`.diagram`): `--plate: #13202B; --vertebra: #233645; --bone: #E9E4D8; --bone-muted: #A9B4BF`. The 2 hard-coded `#FFFFFF` become `var(--band-fg)`.

Measured contrasts the tests keep: `--pv` on `--pv-tint` 5.75 (light) and 8.59 (night); `--muted` on `--surface` 6.36; `--focus` on `--surface` 5.44; `--bone` on `--plate` 13.04 and on `--vertebra` 9.82; `--bone-muted` on `--plate` 7.85 and on `--vertebra` 5.92; `--band-fg` on #3B5B7A 7.09 and on #2F5D50 7.49; night `--muted` on `--surface` 7.89 and `--focus` on `--surface` 7.85.

### Surfaces and motion (R55, R56)

Cards lose their box: a 4 px left rule in the verdict colour, padding `1rem 1.25rem`, and `var(--pv-tint)` behind a Possible_Violation card. The footer, `.doc-text`, the plate parts and the Panels use tone steps. Every `transition` and `animation` sits in `@media (prefers-reduced-motion: no-preference)` and names only `transform` and `opacity`: the press scale (120ms), the Info_Tip growth (125ms, `data-instant` set by `help-dom.ts` when a tip opens within 300ms of a close), the results entry (200ms, delays of 0, 60, 120 and 180ms, with `animation-fill-mode: backwards` so nothing stays hidden if it does not run), and the 900ms landing fade on `[data-landed]::after`. Under reduced motion `[data-landed]::after` shows with no animation for the 900ms that `data-landed` is set. Hover styles sit in `@media (hover: hover) and (pointer: fine)`.

### Byte budgets (R46)

Each `theme.js` is at most 1,000 bytes. If an `app.js` passes 100,000, the App and Help_Script builds first add `minifyWhitespace: true`, recorded as a decision in `tasks.md`; a budget is raised only if that is not enough, by the smallest amount, with the measured sizes, and `dist/` never above 280,000.

### Tests (revision 5)

| Criterion or property | Test file | Test title |
|---|---|---|
| R47.1 | `e2e/theme.spec.ts` | R47.1: ${path} opens in the light set with a dark system setting |
| R47.2 | `e2e/theme.spec.ts`, `skeleton/test/unit/shell-page.test.ts`, `skeleton/test/repo/site-build.test.ts` | R47.2: ${path} switches to night and back at once; R47.2: the page header holds the Night reading toggle; R47.2: the root page header holds the Night reading toggle and loads the Theme_Script first |
| R47.3 | `e2e/theme.spec.ts` | R47.3: the night set is kept for the tab, applied before the first paint, and a new context opens light |
| R47.4 | `e2e/theme.spec.ts` | R47.4: ${path} switches the set when sessionStorage throws |
| R47.5, R28.1 (changed) | `skeleton/test/unit/shell-css.test.ts` | R47.5: the night set sits under [data-theme="night"], with no prefers-color-scheme query; R28.1: the dark set sets every colour of the light set |
| R8.4 (changed), R42.5 (changed) | `skeleton/test/unit/shell-source-words.test.ts` | R8.4: no Shell or App source touches storage, cookies, location or history; R42.5: only prefs.ts names browser storage, and only for the Guide flag and the Theme_Flag |
| R46.1 (changed) | `skeleton/test/repo/byte-budget.test.ts` | R46.1: the built site keeps every byte budget |
| R48.1, R48.2, R49.2 | `skeleton/test/unit/shell-page.test.ts` | R48.1: the header band holds the top row, the heading, the moment, the fact and the featured clauses in order; R48.2: the wordmark is a home link on an App page; R49.2: the voice is set on the band |
| R48.3, R48.4, R49.1 | `skeleton/test/unit/shell-config.test.ts` | R48.3: every moment, fact and panel line is plain and each sentence has fewer than 30 words; R48.4: checkAppConfig reports a blank or long moment and a bad fact; R48.4: each fact address appears in docs/brief.md or docs/sources.md; R49.1: checkAppConfig reports blank App words, a bad feature and a blank root panel |
| R49.5, R2.1 (changed), R27.1 (changed) | `skeleton/test/unit/shell-page.test.ts` | R49.5: the paste label, hint, sample prompt and Check label come from the App_Config; R2.1: the page shows its parts in order |
| R50.1, P22 | `skeleton/test/unit/shell-page.test.ts`, `skeleton/test/unit/shell-dom.test.ts`, `skeleton/test/property/shell-checklist.property.test.ts` | R50.1: before a Check_Run the results column shows the checklist; R50.1: clearing the results brings back the checklist; P22: the checklist becomes the results |
| R50.2 | `skeleton/test/unit/shell-page.test.ts` | R50.2: each Pack_Section says how many clauses it checks and links to the scope |
| R50.3 | `skeleton/test/unit/shell-config.test.ts` | R50.3: checkAppConfig reports a sentence that does not state the clause count |
| R51.1, R51.3, P20 | `skeleton/test/unit/shell-cards.test.ts`, `skeleton/test/unit/shell-page.test.ts`, `skeleton/test/property/shell-next-step.property.test.ts` | R51.1: a possible violation card with a next step carries its text, quote and citation; R51.3: no next step on any other verdict; R51.1: the next step sits after the evidence and before Show the full clause, one on each sample; P20: next steps quote the law |
| R51.2 | `skeleton/test/unit/shell-config.test.ts` | R51.2: checkAppConfig reports a next step with an unknown check, a quote not in its clauses, or blank words |
| R52.1, R24.1 (changed) | `skeleton/test/unit/shell-page.test.ts` | R24.1: the results start with the Results heading, then the Summary_Line, which can take focus |
| R52.2, P21 | `skeleton/test/unit/shell-cards.test.ts`, `skeleton/test/property/shell-section-order.property.test.ts`, `e2e/pages.spec.ts` | R52.2: pack sections are ordered by their most serious verdict, error sections last; P21: most serious first; R52.2: the pay-range sample shows the Washington section first, with card 1 |
| R52.3 | `skeleton/test/unit/shell-page.test.ts` | R52.3: an open card shows its number, then its reading as its heading with the verdict tag |
| R52.4, R24.2 (changed) | `skeleton/test/unit/shell-dom.test.ts`, `e2e/pages.spec.ts` | R52.4: wide, the summary takes focus without scrolling; narrow, it scrolls into view first; R52.4: ${path} keeps scrollY at 0 at 1440 px and shows the summary at 390 px |
| R49.3 | `skeleton/test/unit/shell-page.test.ts`, `skeleton/test/unit/shell-dom.test.ts`, `e2e/features.spec.ts` | R49.3: the print feature is a secondary button after the Headline; R49.3: print opens every details, prints and closes them again; R49.3: the funeral print button prints once and the print styles show the right parts |
| R49.4 | `skeleton/test/unit/shell-page.test.ts`, `e2e/features.spec.ts` | R49.4: the lead quotes a pass card, says no pay range found, gives the review reason, or is absent; R49.4: the pay-range lead quotes the pay range and its link reaches the Highlight |
| R49.3, R49.4 | `e2e/features.spec.ts` | R49.3 and R49.4: the funeral page has no lead and the pay-range page no print button |
| R53.1 to R53.4, R27.2 (changed), R31.6 | `skeleton/test/unit/shell-css.test.ts`, `skeleton/test/unit/shell-page.test.ts`, `e2e/help.spec.ts` | R53.1: the Check_Button is the one filled control, 48 px tall, at 1.125rem and weight 600; R53.2: the sample button is an underlined text button at least 44 px tall; R53.3: the paste box has 10 rows and a clamped height; R53.4: the live region hides only Checking and Results are ready; R53: ${path} has a 48 px Check_Button, a 44 px sample button and a quiet status |
| R54.1 to R54.5, R29.1, R38.1, R41.8 (changed) | `skeleton/test/repo/site-build.test.ts`, `skeleton/test/unit/shell-info.test.ts`, `e2e/visual.spec.ts` | R54.1: the root page shows its parts in order; R54.2: the root page title and the panel action links; R54.3: the panel accents are generated from the App_Configs; R54.4: the skeleton plate has a spine of 3 parts and 2 limbs with the line counts; R54.5: the footer names Kiroween; R41.8: every place on the Root_Page holds an Info_Button; R54: the panel action links are in the first screen at 1440 px |
| R55.1, R55.2, R54.4 colours | `skeleton/test/unit/shell-css.test.ts` | R55.1: no 1 px border outside the paste box and the highlight numbers; R55.2: cards have a 4 px verdict rule and the possible violation tint; R54.4: the plate colours meet 4.5 to 1 against the plate and the vertebrae |
| R56.1 to R56.6, R2.10 (changed) | `skeleton/test/unit/shell-css.test.ts`, `skeleton/test/unit/shell-dom.test.ts`, `e2e/pages.spec.ts` | R2.10: every transition and animation sits in the no-preference query and moves only transform and opacity; R56.2: buttons and button-styled links scale to 0.97 when pressed, over 120ms; R56.3: an open Info_Tip grows from its button over 125ms, and an instant one does not; R56.3: a tip opened within 300ms of another closing opens at once; R56.4: the Summary_Line and each Pack_Section enter over 200ms, 60ms apart, with at most 4 delays and nothing left hidden; R56.5: a landed target shows a mark layer that fades over 900ms, and shows without a fade under reduced motion; R56.6: every hover style sits in the hover and fine pointer query; R56.5: a jump marks its target as landed for 900ms; R31.4: ${path} has no animation or transition with reduced motion |

## Page icon (Dec 4)

Each page carried no icon, so the browser asked for `/favicon.ico` and logged a 404 console error. Each page now has `<link rel="icon">` with an inline `data:image/svg+xml` ghost in its own colour: `#3B4A5C` (the shell accent) on the Root_Page, and each App's accent colour in its `index.html`. The browser makes no request for it. The link sits right after `<meta charset>`, before the Content-Security-Policy, because the policy allows images from `'self'` only and refuses a `data:` icon read after it. The policy itself is unchanged (R8.2). The icon adds about 255 bytes to each `index.html`, inside the byte budgets of R46. The browser check "R31.5: <page> logs no console error and asks for no /favicon.ico" holds it.
