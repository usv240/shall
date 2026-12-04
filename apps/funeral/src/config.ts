// The funeral App_Config (spec 03 design, "App configurations").
import type { AppConfig } from "../../../skeleton/browser/app-config.ts";
import { shipped } from "../packs/index.ts";
import { TEXT_EMBALMING } from "../packs/ftc-funeral-rule/index.ts";
import { careRules } from "./care.ts";
import { sampleDocument } from "./sample.ts";

/** The field study page and the FTC report, both listed in docs/sources.md ("Facts shown on the pages"). */
const STUDY = "https://github.com/usv240/shall/blob/main/docs/field-study.md";
const FTC_REPORT = "https://www.ftc.gov/system/files/ftc_gov/pdf/staff-report_-calling-for-funeral-services.pdf";
/** Spec 08 R10.4: the embalming clause from its first word to "by law.", word for word. */
const EMBALMING_EXCERPT = TEXT_EMBALMING.slice("(ii) ".length, TEXT_EMBALMING.indexOf("by law.") + "by law.".length);

export const config: AppConfig = {
  packs: shipped,
  title: "Check a funeral home's price list",
  forWhom: "Paste or type the general price list below. Shall checks it against 4 clauses of the FTC Funeral Rule and quotes the words each result rests on.",
  accentColour: "#3B5B7A",
  sampleDocument,
  notChecked: [
    "It does not check whether prices are fair or correct.",
    "It does not check the casket price list, the outer burial container price list or the statement of goods and services selected.",
    "It does not check the other items a general price list must show, such as each itemized price.",
    "It does not check state funeral law.",
    "It does not decide where each statement sits on the list, such as next to the embalming price, or whether other words on the list contradict it. When it sees a sign of either, the card asks you to look.",
    "It does not decide that the caption is the heading of the list, or that the list of containers is filled in. When it sees a sign of either, the card asks you to look. It reads a price only when it has a $ sign.",
  ],
  links: [
    { text: "Check a job posting for pay information", href: "../pay-range/" },
    { text: "Shall: one skeleton, two apps", href: "../" },
  ],
  // The Root_Page sets this excerpt, word for word from the clause, with "must" marked (R38.2).
  // Info_Terms of the sentence above, in the order they appear there (spec 03 R41.9).
  infoTerms: [
    { term: "general price list", text: "A funeral home's printed list of the goods and services it sells, with the price of each." },
    { term: "FTC Funeral Rule", text: "A federal rule, 16 CFR Part 453, about the price information funeral homes give to the people they serve." },
  ],
  // Spec 08 R10.4: the statement the sample lacks. Its duty word sits in the lead-in of 453.3(a)(2), outside this clause.
  featured: [{ clauseId: "16-cfr-453.3-a-2-ii", excerpt: EMBALMING_EXCERPT }],
  // Revision 5 (spec 03 R49.1): the App's own words. A family takes the result to a meeting, so it prints (D37).
  voice: "law",
  moment: [
    "You may be at the kitchen table the day after a parent died, holding the price list the funeral home gave you.",
    "You are tired, and you do not know what it must say.",
  ],
  // Spec 08 R10.3: the FTC's 2023 call finding, from p. 20 of the report, recorded in docs/sources.md.
  fact: {
    text: "In 2023, FTC staff called 278 funeral homes. 221 of them did not tell the caller about at least one extra fee until the caller asked.",
    source: "FTC staff report \"Calling for Information About Funeral Pricing\", Nov 20, 2024, p. 20",
    sourceHref: FTC_REPORT,
  },
  // Spec 08 R4.3: the App's own Field_Study figure, equal to docs/field-study/funeral.json (a repository test checks it).
  lead: {
    figure: "16 of 77",
    text: "price lists that California funeral homes post online print the FTC's embalming statement word for word.",
    beside: "Cannot tell: 47 of 77 (61%) are close but not word for word, so a person needs to look. Not found: 14 of 77 (18%).",
    source: "Shall field study of 100 posted price lists",
    sourceHref: STUDY,
    date: "Dec 3, 2026",
  },
  careRules,
  module: {
    kind: "questions",
    heading: "Questions for the arrangement meeting",
    intro: "You can take these to the funeral home. Each one is about something the law asks the price list to show.",
    printLabel: "Print the questions",
    lines: [
      { checkId: "gpl-caption", text: "Is this your general price list? May I have a copy to keep?" },
      { checkId: "choose-only-statement", text: "Can you show me where the list says I may choose only the items I want? The law asks it to say:" },
      { checkId: "embalming-statement", text: "Is embalming needed for the arrangement I choose? The law asks the list to say:" },
      { checkId: "alternative-container-statement", text: "Which containers do you offer for a direct cremation? The law asks the list to say:" },
    ],
  },
  pasteLabel: "Paste or type the price list",
  pasteHint: "Copy the words from the funeral home's website or email, or type them from the paper list. The statements and the prices are enough.",
  samplePrompt: "No price list at hand?",
  checkLabel: "Check the price list",
  feature: { kind: "print", label: "Print for your meeting" },
  rootPanel: {
    document: "a funeral home's price list",
    heading: "Funeral price lists",
    moment: "The day after a parent died, a funeral home hands you a price list. You are too tired to know what it must say.",
    action: "Check a price list",
    // Spec 08 R4.1: the Root_Page's opening figure, from p. 20 of the FTC report.
    figure: {
      figure: "221 of 278",
      text: "funeral homes that FTC staff called in 2023 did not tell the caller about at least one extra fee until the caller asked.",
      beside: "A family often does not know what to ask. Shall reads the price list you were given against the exact words of the law and shows what it does not say.",
      source: "FTC staff report \"Calling for Information About Funeral Pricing\", p. 20",
      sourceHref: FTC_REPORT,
      date: "Nov 20, 2024",
    },
    // Spec 09 R6.2: the owner's line, word for word from personal-lines.md (line 2, recommended); its first sentence is the FTC's.
    personal: {
      text: "No state law requires routine embalming for every death. Grieving families should not have to know that already to avoid paying for it.",
      source: "FTC Consumer Advice, \"The FTC Funeral Rule\"",
      sourceHref: "https://consumer.ftc.gov/articles/ftc-funeral-rule",
    },
    scale: { text: "3,072,666 people died in the United States in 2024.", source: "CDC NCHS FastStats, Deaths and Mortality", sourceHref: "https://www.cdc.gov/nchs/fastats/deaths.htm" },
  },
  // Each quote is word for word from a clause its check implements (spec 03 R51.2).
  nextSteps: [
    {
      checkId: "choose-only-statement",
      text: "You can ask the funeral home for a price list that has this statement. The statement the law asks for begins:",
      quote: "The goods and services shown below are those we can provide to our customers. You may choose only the items you desire.",
    },
    {
      checkId: "embalming-statement",
      text: "You can ask the funeral home for this statement in writing. The statement the law asks for says:",
      quote: "If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial.",
    },
    {
      checkId: "alternative-container-statement",
      text: "You can ask the funeral home which containers it offers for a direct cremation. The statement the law asks for begins:",
      quote: "If you want to arrange a direct cremation, you can use an alternative container.",
    },
  ],
};