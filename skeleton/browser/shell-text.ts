// Every fixed string a person reads in the Shell (spec 03 design, "Fixed Shell text"). Plain words,
// no accusing words, no dashes, no exclamation marks (Requirement 18).
import { CHECK_ERROR_TEXT } from "../src/reasons.ts";
import type { ReviewCode, Verdict } from "../src/types.ts";

export const PASTE_LABEL = "Paste the text of the document";
export const CHECK_BUTTON = "Check";
export const SAMPLE_BUTTON = "Use the sample";
export const RESULTS_HEADING = "Results";
export const SCOPE_HEADING = "Scope";
export const SCOPE_CHECKS = "What it checks";
export const SCOPE_NOT_CHECKED = "Outside this check";
export const SCOPE_YOUR_TEXT = "Your text";
export const SCOPE_SENTENCES = [
  "It reads the text you paste, or the text of a PDF you open. Web addresses and photos come next.",
  "Your text stays in this page. It is not sent anywhere and not saved.",
  "You decide what to send, and to whom. Shall contacts no one for you.",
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
/** Spec 08 R8.1: the line under the action row. */
export const SAMPLE_TAIL = "\"Use the sample\" puts in a made-up one, not a real business.";
export const REQUIRED_PREFIX = "What the law asks for: ";
export const SHOW_FULL_CLAUSE = "Show the full clause";
export const NO_CHECK_RAN = "No check could run.";
export const NO_PV_FOUND = "No possible violation found";
export const CARD_LABEL = "Card";
/** Revision 4 (D31): the disclosure of a collapsed card. */
export const CARD_MORE = "Show the details";
export const QUOTE_LINK = "Show in your document";
export const DOC_HEADING = "Your document";
export const DOC_NOTE = "Read-only. Each number leads to its card.";
export const NOT_IN_DOC = "Not in this document:";
export const EDIT_BUTTON = "Edit the text";
export const FOOTER_TEXT = "Built on the Shall skeleton. Both apps share it.";
export const HERO_LINE = "Each clause says what a business shall do. Shall checks whether the document does.";
export const EXCERPT_NOTE = "Part of the clause, word for word.";
export const ROOT_APPS_HEADING = "One skeleton, two apps";
/** Changed in revision 5 (R54.4). */
export const DIAGRAM_HEADING = "The skeleton both apps share";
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

export type CardReading = "Found" | "Missing" | "Needs a look" | "Does not apply" | "See the clause";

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
// ---------- Revision 4: Info_Texts (R41.6). Each is 1 or 2 plain sentences of fewer than 30 words. ----------

export const REASONS_LABEL = "Why a person needs to look";

export interface InfoEntry {
  /** The words the button explains. Its accessible name is "About " and these words. */
  readonly term: string;
  readonly text: string;
}

export const INFO = {
  guide: { term: "this guide", text: "3 short steps for a first visit. Close it when you no longer need it." },
  sample: { term: "the sample", text: "A made-up document written for this page, not a real business. Use it to see how a check works." },
  paste: { term: "pasting text", text: "Copy the words of the document and paste them here. This version reads text only, not files or photos." },
  check: { term: "Check", text: "Runs every rule on the text in the box. It runs inside this page and sends nothing anywhere." },
  scope: { term: "this section", text: "What the page looks at, what it leaves out, and what happens to your text." },
  scope_checks: { term: "what it checks", text: "The laws this page checks, by name and by the part of the law each rule comes from." },
  scope_not_checked: { term: "outside this check", text: "Parts of the law this page leaves to you. A result here says nothing about them." },
  scope_your_text: { term: "your text", text: "What happens to the text you paste. It stays in this page." },
  headline: { term: "this count", text: "The number of cards marked possible violation. Each of those cards quotes the law and shows what the result rests on." },
  summary_rest: { term: "the other counts", text: "How many cards got each other verdict. The cards below follow this order." },
  results: { term: "the results", text: "One card for each rule. Each card says what the text shows, gives a verdict and quotes the law." },
  disclaimer: { term: "this notice", text: "The page compares your text with the words of the law. For advice about your own case, ask a lawyer." },
  pack: { term: "this rule pack", text: "The rules this page takes from one law, with the law's own words. Each card is one rule." },
  card_number: { term: "card numbers", text: "The same number marks the words in your document that this card quotes." },
  required: { term: "what the law asks for", text: "The item this rule asks the document to show, in the words of the rule." },
  from_document: { term: "from the document", text: "Exact words copied from the text you pasted, with nothing changed." },
  not_found: { term: "not found", text: "An item the rule asks for that the page did not find anywhere in your text." },
  reasons: { term: "the reasons", text: "Why the page could not decide. Each line names what a person should look at." },
  law_says: { term: "the law says", text: "The clause copied word for word from a saved copy of the law." },
  guidance: { term: "agency guidance", text: "What a state agency says about the law. It can explain the law, but it is not law." },
  citation: { term: "the citation", text: "Where this clause sits in the law, so you can look it up yourself." },
  retrieved: { term: "the retrieval date", text: "The day the text of the law was copied from its official source." },
  source: { term: "the source file", text: "The saved copy of the law in this project. You can read it in the public code on GitHub." },
  document: { term: "your document", text: "Your pasted text, unchanged. Marked words are quoted on the card with the same number." },
  not_in_doc: { term: "items not in this document", text: "Items a rule asks for that your text does not show. Each number leads to its card." },
  checklist: { term: "this list", text: "The items this page looks for, one per check. Each one comes from a clause of the law." },
  next_step: { term: "what you can do", text: "A step you can take yourself. Shall does not contact anyone for you." },
  edit: { term: "Edit the text", text: "Brings back the box with your text in it. The results are cleared, because they would no longer match." },
  // Revision 5: the excerpt note now sits on App pages too (R48.1).
  excerpt: { term: "part of the clause", text: "Only part of a longer clause is shown here. Its words are exact, and the app shows the whole clause." },
} as const satisfies Record<string, InfoEntry>;
export type InfoKey = keyof typeof INFO;

/** The Root_Page's own Info_Texts, apart so that the App bundles leave them out (R46). */
export const ROOT_INFO = {
  api: { term: "the API", text: "Your code can send a document to the Shall API and get these cards as JSON. The apps here make no network request." },
  obligation: { term: "the marked words", text: "The words \"shall\" and \"must\" say what a business has to do. Each check tests one such duty." },
  apps: { term: "one skeleton, two apps", text: "The skeleton is the shared code. Each app adds only its own rules and page settings." },
  app: { term: "this app", text: "One app built on the skeleton. It checks one kind of document against the laws listed here." },
  open: { term: "this app's page", text: "Opens the app in this tab. Then press \"Use the sample\" and the check button." },
  diagram: { term: "the skeleton", text: "The code both apps run. Each app adds only its rule packs and its page settings." },
  shared_lines: { term: "shared lines", text: "Lines of code that both apps run, counted from the built pages when the site is built." },
  app_parts: { term: "this app's own code", text: "The code only this app adds to the skeleton: its rule packs and its page settings." },
  own_lines: { term: "lines of its own", text: "Lines of code only this app has, counted from its built page." },
  part_extractor: { term: "Extractor", text: "Finds the exact words each rule needs in the text. It uses fixed rules, not a model." },
  part_engine: { term: "Check engine", text: "Runs each rule on what the extractor found and gives one of 4 verdicts with its proof." },
  part_shell: { term: "Browser shell", text: "The page itself: the paste box, the cards and the view of your document." },
  part_packs: { term: "Rule packs", text: "Each law as code: its clauses word for word, the items to find, and one check per item." },
  part_settings: { term: "Page settings", text: "The app's title, colour, sample document, and the list of what sits outside its check." },
  lines: { term: "line counts", text: "Lines of source code in the built page, counted when the site is built." },
  add_law: { term: "adding a law", text: "How a developer adds a new law. Each step is one file in this project." },
  pack_spec: { term: "Pack_Spec", text: "A short spec for one law. It lists each clause as one requirement, with its citation and exact text." },
  ears: { term: "EARS requirement", text: "A plain pattern for a requirement, such as: when this happens, the system shall do that." },
  extraction_plan: { term: "extraction plan", text: "Says how to find each item in the text, such as an exact sentence or a labelled line." },
} as const satisfies Record<string, InfoEntry>;
export type RootInfoKey = keyof typeof ROOT_INFO;

/** The Info_Text of each Verdict_Label. Its Info_Term is the label shown. */
export const VERDICT_INFO: Readonly<Record<Verdict, string>> = {
  possible_violation: "The text may not meet this rule. The card quotes the clause and its citation, and shows the exact words or the missing item.",
  needs_human_review: "The page cannot decide this rule from the text alone. A person needs to read the card and the document.",
  pass: "The text shows what this rule asks for. The card shows the words the result rests on.",
  not_applicable: "The text shows this rule does not apply here. The card says why.",
};

/** The Info_Text of each Card_Reading. Its Info_Term is the reading shown. */
export const READING_INFO: Readonly<Record<CardReading, string>> = {
  Found: "The text shows the item this rule asks for. The card quotes the exact words.",
  Missing: "The rule asks for an item and the text does not show it. The card names the item.",
  "Needs a look": "The text alone does not settle this. The card says why, so a person can look.",
  "Does not apply": "The text shows this rule does not apply to it. The card says why.",
  "See the clause": "This result has no quoted words. Read the full clause and the text to check it yourself.",
};

// ---------- Revision 4: the Guide (R42). ----------
export const GUIDE_HEADING = "New here?";
export const GUIDE_CLOSE = "Close the guide";
export const GUIDE_CLOSED = "The guide is closed. It stays closed until you close this tab.";
/** Spec 08 R7.3: 3 plain steps of 1 sentence each. The Shell fills in <checkLabel> (R49.5). */
export const GUIDE_STEPS = [
  "Press \"Use the sample\" to fill the box with a made-up document, or paste your own text.",
  "Press \"<checkLabel>\".",
  "Read each card: it gives a verdict, quotes the law and shows the words it rests on.",
] as const;
/** The 3 steps of the Root_Page. */
export const ROOT_GUIDE_STEPS = [
  "Choose one of the 2 apps below.",
  "Press \"Use the sample\", then the check button.",
  "Read each card: it gives a verdict, quotes the law and shows the words it rests on.",
] as const;
// ---------- Revision 5 (R47): Night reading. ----------
export const THEME_TOGGLE = "Night reading";
/** Spec 08 R8.3: the label while night colours are on. */
export const THEME_TOGGLE_DAY = "Day reading";

// ---------- Revision 5 (R48): the Header_Band. ----------
export const WORDMARK = "Shall";
export const HOME_LABEL = "Shall: one skeleton, two apps";
export const FACT_SOURCE = "Source:";

// ---------- Revision 5 (R50): the Checklist and the scope line. ----------
export const CHECKLIST_HEADING = "What the law asks the document to show";
export const CHECKLIST_PENDING = "Not checked yet";
/** The Shell fills in <checkLabel>. */
export const CHECKLIST_NOTE = "Press \"<checkLabel>\" to check your document against each line.";
/** The Shell fills in <n>; for 1 it says "1 clause". */
export const PACK_SCOPE = "This checks <n> clauses of this law.";
export const PACK_SCOPE_ONE = "This checks 1 clause of this law.";
export const PACK_SCOPE_LINK = "Other parts of the law";

// ---------- Revision 5 (R51): next steps. ----------
export const NEXT_STEP_LABEL = "What you can do";

// ---------- Revision 5 (R49.4): the Lead. ----------
export const NO_PAY_FOUND = "No pay range found in the text.";

// ---------- Revision 5 (R54): the Root_Page as the front door. ----------
export const ROOT_DOC_TITLE = "Shall: hold a document up to the law";
export const ROOT_HEADLINE = "Hold a document up to the law";
/** The Root_Page fills in <documents> from each App_Config's rootPanel.document, joined by " or ", because no App
 * word may sit in skeleton/browser/ (R1.6). The result is the approved sentence. */
export const ROOT_LEAD = "Paste <documents>. Shall reads it against named clauses of the law, quotes the words each result rests on, and keeps your text in this page.";
export const KIROWEEN_LINE = "Made for Kiroween 2026, in the Skeleton Crew category.";

// ---------- Spec 08 R5, R6: an honest Headline and the Care_Notes. ----------
/** R5.2: the review Headline. */
export function lookHeadline(n: number): string {
  return n === 1 ? "1 needs a person to look" : `${n} need a person to look`;
}
/** R5.4: the line about pass cards that carry a Care_Note. */
export function careLine(n: number): string {
  return n === 1 ? "1 pass card asks you to check one thing yourself." : `${n} of the pass cards ask you to check one thing yourself.`;
}
export const CARE_LABEL = "Check this yourself";

// ---------- Spec 08 R13: the Word_Check. ----------
export const WORD_CHECK_LABEL = "Word by word";
export const WORD_CHECK_LAW = "The words the law asks for";
export const WORD_CHECK_DOC = "The closest words in your text";
/** The Shell fills in <shared> and <words>. */
export const WORD_CHECK_NOTE = "<shared> of the <words> words match, in order. The marked words are not in both, so a person needs to decide whether the difference matters.";

// ---------- Spec 08 R4: the Lead_Figure. ----------
export const LEAD_METHOD = "How this was counted";
export const LEAD_SOURCE = "Source:";

// ---------- Spec 08 R8.4: the scope block after a Check_Run. ----------
export const SCOPE_SUMMARY = "Scope of this check";

// ---------- Spec 08 R11: copying and the pay bar. ----------
export const COPIED = "The questions are copied. You can paste them into your own message.";
export const COPY_FALLBACK = "Press Ctrl+C or Command+C to copy.";
/** The Shell fills in <p>. */
export const PAY_BAR_SPREAD = "The top of the range is <p>% above the bottom.";
export const PAY_BAR_LABEL = "The range on a scale from $0";

// ---------- Spec 08 R12, R14: the Root_Sequence and the Negative_Control. ----------
export const SEQUENCE_HEADING = "How a law becomes a check";
export const SEQUENCE_STEPS = ["The law says", "The Kiro requirement says", "The rule pack says", "The card says"] as const;
export const SEQUENCE_NOTE = "Each line above is read from its file in this project when the site is built. The card comes from this short synthetic example:";
export const SEQUENCE_REPLAY = "Show it again";
export const CONTROL_HEADING = "Every result carries its proof";
/** The Shell fills in <documents>, <packs>, <unsupported>, <forbidden> and <reworded>. */
export const CONTROL_TEXT = "On <documents> synthetic documents generated for the <packs> rule packs, the check engine gave <unsupported> possible violations without the clause, its citation and the evidence, used a forbidden word <forbidden> times, and gave <reworded> possible violations for a statement that was only reworded.";
export const CONTROL_RERUN = "Run it yourself: npm run negative-control";
export const SCALE_HEADING = "How many people this reaches";
/** Spec 09 R6.2: the field study line of the opening. */
export const MEASURED_HEADING = "What Shall measured on real documents";
/** Spec 09 R4.5: the link from the Root_Page to the Key_Page. */
export const API_LINK = "Use the API";
// ---------- Spec 09 R5.4: the 2 sides of a sample's needs human review card. ----------
export const WHY_PERSON_HEADING = "Why this needs a person";
export const WHY_FOR_YOU = "For you:";
/** The business is named by its role, as copy.md asks, from the App's own words in its whyPerson. */
export const WHY_FOR_BUSINESS = "For the other side:";

// ---------- Spec 09 R7: Open a PDF, read in the page. ----------
export const PDF_BUTTON = "Open a PDF";
export const PDF_HINT = "Shall reads the PDF's text here, in this page. The file is not sent anywhere.";
export const PDF_READING = "Reading the PDF";
export const PDF_DONE = "The PDF's text is in the box. Check it, or edit it first.";
export const PDF_NO_TEXT = "This PDF has no text to read. It may be a scan. Copy the text from the website, or type the parts you need.";
export const PDF_TOO_BIG = "This PDF is larger than 10 MB or 50 pages. Open a shorter file, or paste the text.";
export const PDF_FAILED = "We could not open this PDF. Try another copy of the file, or paste the text.";
