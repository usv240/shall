// The funeral App_Config (spec 03 design, "App configurations").
import type { AppConfig } from "../../../skeleton/browser/app-config.ts";
import { shipped } from "../packs/index.ts";
import { sampleDocument } from "./sample.ts";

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
    "It does not check where each statement sits on the list, such as next to the embalming price, or whether other words on the list contradict it.",
    "It does not check that the caption is the heading of the list, or that the list of containers is filled in. It reads a price only when it has a $ sign.",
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
  featured: [{ clauseId: "16-cfr-453.3-b-2", excerpt: "funeral providers must place the following disclosure in immediate conjunction with the price range shown for direct cremations" }],
  // Revision 5 (spec 03 R49.1): the App's own words. A family takes the result to a meeting, so it prints (D37).
  voice: "law",
  moment: [
    "You may be at the kitchen table the day after a parent died, holding the price list the funeral home gave you.",
    "You are tired, and you do not know what it must say.",
  ],
  // The FTC's figures, recorded with their retrieval date in docs/sources.md ("Facts shown on the pages").
  fact: {
    text: "In the FTC's 2023 phone sweep of 278 funeral providers, 26% gave no price information after hours. At least 33% quoted packages without itemized prices.",
    source: "FTC staff report, Nov 20, 2024",
    sourceHref: "https://www.ftc.gov/news-events/news/press-releases/2024/11/ftc-staff-issues-report-undercover-funeral-rule-phone-sweep",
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