// Every fixed string a person reads in the Shell (spec 03 design, "Fixed Shell text"). Plain words,
// no accusing words, no dashes, no exclamation marks (Requirement 18).
import { CHECK_ERROR_TEXT } from "../src/reasons.ts";
import type { ReviewCode } from "../src/types.ts";

export const PASTE_LABEL = "Paste the text of the document";
export const CHECK_BUTTON = "Check";
export const SAMPLE_BUTTON = "Use the sample";
export const RESULTS_HEADING = "Results";
export const SCOPE_HEADING = "What this checks and what it does not";
export const SCOPE_CHECKS = "What it checks";
export const SCOPE_NOT_CHECKED = "What it does not check";
export const SCOPE_YOUR_TEXT = "Your text";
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
export const LAW_LABEL = "The law says";
export const SAMPLE_PROMPT = "No document at hand?";
export const REQUIRED_PREFIX = "What the law asks for: ";
export const SHOW_FULL_CLAUSE = "Show the full clause";
export const NO_CHECK_RAN = "No check could run.";
export const NO_PV_FOUND = "No possible violation found";
export const CARD_LABEL = "Card";
export const QUOTE_LINK = "Show in your document";
export const DOC_HEADING = "Your document";
export const DOC_NOTE = "Read-only. Each number leads to its card.";
export const NOT_IN_DOC = "Not in this document:";
export const EDIT_BUTTON = "Edit the text";
export const FOOTER_TEXT = "Built on the Shall skeleton. Both apps share it.";
export const ROOT_TITLE = "Shall";
export const HERO_LINE = "Each clause says what a business shall do. Shall checks whether the document does.";
export const EXCERPT_NOTE = "Part of the clause, word for word.";
export const ROOT_APPS_HEADING = "One skeleton, two apps";
export const OPEN_LINK = "Open";
export const DIAGRAM_HEADING = "One skeleton";
export const DIAGRAM_SENTENCE = "Both apps run on the same shared code. Each app adds only its rule packs and its page settings. The numbers are lines of code in each app's built page.";
export const SHARED_LABEL = "Shared by both apps";
export const PART_EXTRACTOR = "Extractor";
export const PART_ENGINE = "Check engine";
export const PART_SHELL = "Browser shell";
export const PART_PACKS = "Rule packs";
export const PART_SETTINGS = "Page settings";
export const ADD_LAW_HEADING = "Add a law in four steps";
/** The same steps as "Add a law" in the root README, without code marks (R38.4). */
export const ADD_LAW_STEPS = [
  "Save the law's text in docs/sources/ and list it with its hash in docs/sources.md.",
  "Write one Pack_Spec under .kiro/specs/, with one EARS requirement per clause that quotes the clause word for word.",
  "Write the pack module and its extraction plan under apps/<app>/packs/<pack>/.",
  "Add the pack to apps/<app>/packs/index.ts. The test suite then runs every shared property on the new pack.",
] as const;
export const RETRIEVED_PREFIX = "Text retrieved ";
export const SOURCE_PREFIX = "Source file: ";

export type CardReading = "Found" | "Missing" | "Cannot tell" | "Does not apply" | "See the clause";

/** R6.1. The check_error line is the engine's own text (R6.3). */
export const REASON_LINES: Readonly<Record<ReviewCode, string>> = {
  unsure_field: "The text does not show this item clearly enough to decide: <description>",
  scope_not_confirmed: "The text does not show whether this rule applies here: <description>",
  absence_contradicted: "The text has words that may be this item, so a person needs to look: <description>",
  missing_or_invalid_evidence: "There are no exact words in the text that settle this item.",
  model_judgment_only: "This result would rest on judgment alone, with no exact words from the text.",
  low_ocr_confidence: "Some words in the scan are hard to read.",
  guidance_only: "Only agency guidance supports this result, and guidance is not law.",
  check_error: CHECK_ERROR_TEXT,
};