// The pay-range App_Config (spec 03 design, "App configurations").
import type { AppConfig } from "../../../skeleton/browser/app-config.ts";
import { shipped } from "../packs/index.ts";
import { sampleDocument } from "./sample.ts";
import { careRules } from "./care.ts";

/** The field study page and the BLS table, both listed in docs/sources.md ("Facts shown on the pages"). */
const STUDY = "https://github.com/usv240/shall/blob/main/docs/field-study.md";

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
    "It reads pay only as a range of amounts with a $ sign. It does not read pay written in words. It does not decide whether a range is the pay of this job, but when other words nearby suggest it may not be, the card asks you to look.",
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
  voice: "ui",
  // Spec 08 R4.3: the App's own Field_Study figure, equal to docs/field-study/pay-range.json (a repository test checks it).
  lead: {
    figure: "206 of 300",
    text: "public Washington job postings showed one clear pay range when Shall read them.",
    beside: "Needs a look: 87 of 300 (29%), most of them with more than one range. No pay range found: 7 of 300 (2%).",
    source: "Shall field study of 300 public postings",
    sourceHref: STUDY,
    date: "Dec 3, 2026",
  },
  fact: {
    text: "0 of those 300 postings said on a labelled line how many people the employer has, so for each one a person needs to confirm the law applies.",
    source: "Shall field study, Dec 3, 2026",
    sourceHref: STUDY,
  },
  careRules,
  // Spec 09 R5.4: word for word after "For you:" and "For the employer:" from the arbiter's ruling on this sample,
  // docs/agent-runs/hearing-arbiter-2026-12-04.md, "A ninth document".
  whyPerson: [
    {
      checkId: "ny-compensation",
      forYou: "the post shows a pay range, but it does not say whether this Seattle job reports to a boss or an office in New York.",
      businessLabel: "For the employer:",
      forBusiness: "the post says the job is in Seattle, and the New York rule only covers a job outside the state if it reports to someone or somewhere in New York.",
    },
  ],
  module: {
    kind: "ask",
    heading: "What to ask the employer",
    intro: "You can send these yourself, by email or with your application. Shall sends nothing.",
    copyLabel: "Copy the questions",
    lines: [
      { checkId: "wa-pay-range", when: "possible_violation", text: "What is the wage scale or salary range for this job?" },
      { checkId: "wa-pay-range", text: "Can you confirm the pay range for this job, and how many employees you have?" },
      { checkId: "wa-benefits", text: "Can you describe all of the benefits and other pay that come with this job?" },
      { checkId: "pay-scale-in-posting", when: "possible_violation", text: "What is the pay scale for this position?" },
      { checkId: "pay-scale-in-posting", text: "Is this job in California, and what is its pay scale?" },
      { checkId: "ny-compensation", when: "possible_violation", text: "What is the pay or pay range for this job?" },
      { checkId: "ny-compensation", text: "Does this job report to a site in New York State, and what is its pay range?" },
    ],
  },
  // Spec 08 R12: the clause, Check and synthetic example of the Root_Sequence.
  sequence: {
    clauseId: "ca-lab-432.3-c3",
    checkId: "pay-scale-in-posting",
    example: ["Synthetic example, not a real business", "[Business name] is hiring a bookkeeper.", "Location: Los Angeles, California", "Company size: 40 employees"].join("\n"),
  },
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
    scale: { text: "Employers made 62,972,000 hires in the United States in 2025.", source: "BLS State Job Openings and Labor Turnover, Table 13, Jul 22, 2026", sourceHref: "https://www.bls.gov/news.release/jltst.t13.htm" },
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