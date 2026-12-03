// The pay-range App_Config (spec 03 design, "App configurations").
import type { AppConfig } from "../../../skeleton/browser/app-config.ts";
import { shipped } from "../packs/index.ts";
import { sampleDocument } from "./sample.ts";

export const config: AppConfig = {
  packs: shipped,
  title: "Check a job posting for pay information",
  forWhom: "Paste or type the job posting below. Shall checks it against 7 clauses of the California, Washington and New York State pay laws, to see whether it states its pay, and quotes the words each result rests on.",
  accentColour: "#2F5D50",
  sampleDocument,
  notChecked: [
    "It does not check New York City or Colorado law.",
    "It does not check the job description or the commission statement that New York State law also asks for.",
    "It does not check whether the pay range is a good faith estimate.",
    "It does not check whether a single fixed pay amount meets the Washington rule. A person needs to look at that.",
    "It reads pay only as a range of amounts with a $ sign. It does not read pay written in words, or tell the pay of this job from other pay figures in the posting.",
    "It reads the employer's size only from a labelled line, such as \"Company size: 250 employees\".",
  ],
  links: [
    { text: "Check a funeral home's price list", href: "../funeral/" },
    { text: "Shall: one skeleton, two apps", href: "../" },
  ],
  // Info_Terms of the sentence above, in the order they appear there (spec 03 R41.9).
  infoTerms: [
    { term: "posting", text: "A job ad, such as one on a job board or on an employer's own careers page." },
    { term: "states its pay", text: "Gives a pay range or pay scale for the job in the posting itself." },
  ],
  // The Root_Page sets these, word for word from each clause, with "shall" and "must" marked (R38.2).
  featured: [
    { clauseId: "ca-lab-432.3-c3" },
    { clauseId: "wa-rcw-49.58.110-1-a-i", excerpt: "The employer must disclose in each posting for each job opening: (i) The wage scale or salary range" },
    { clauseId: "ny-lab-194-b-1-a-i", excerpt: "No employer, employment agency, employee, or agent thereof shall advertise a job, promotion, or transfer opportunity" },
  ],
  // Revision 5 (spec 03 R49.1): the App's own words. A job seeker wants the pay line first, so it leads with it (D37).
  // No figure here: the brief marks its pay figures "to verify before use".
  voice: "ui",
  moment: [
    "You may have found a job you want, in a posting that does not say what it pays.",
    "You have to decide whether to spend an evening on the application.",
  ],
  pasteLabel: "Paste or type the job posting",
  pasteHint: "Copy the posting from the job site, or type it in. Include the location, the company size if it is shown, and any line about pay.",
  samplePrompt: "No posting at hand?",
  checkLabel: "Check the posting",
  feature: {
    kind: "lead",
    heading: "What the posting says about pay",
    info: "The words in the posting about pay, quoted exactly. The pay results below rest on them.",
    checkIds: ["wa-pay-range", "pay-scale-in-posting", "ny-compensation"],
  },
  rootPanel: {
    document: "a job posting",
    heading: "Job postings",
    moment: "A posting for a job you want does not say what it pays. You have to decide whether to apply anyway.",
    action: "Check a job posting",
  },
  // Each quote is word for word from a clause its check implements (spec 03 R51.2).
  nextSteps: [
    {
      checkId: "pay-scale-in-posting",
      text: "You can ask the employer for the pay scale for this position. The law asks that the posting itself include it:",
      quote: "An employer with 15 or more employees shall include the pay scale for a position in any job posting.",
    },
    {
      checkId: "wa-pay-range",
      text: "You can ask the employer for the wage scale or salary range before you apply. The law asks that each posting disclose:",
      quote: "The wage scale or salary range",
    },
    {
      checkId: "wa-benefits",
      text: "You can ask the employer to describe the benefits and other pay for this job. The law asks that each posting disclose:",
      quote: "a general description of all of the benefits and other compensation to be offered to the hired applicant.",
    },
    {
      checkId: "ny-compensation",
      text: "You can ask the employer for the pay or pay range for this job. The law asks that the advertisement disclose:",
      quote: "the compensation or a range of compensation for such job, promotion, or transfer opportunity",
    },
  ],
};