// The pay-range App_Config (spec 03 design, "App configurations").
import type { AppConfig } from "../../../skeleton/browser/app-config.ts";
import { shipped } from "../packs/index.ts";
import { sampleDocument } from "./sample.ts";

export const config: AppConfig = {
  packs: shipped,
  title: "Check a job posting for pay information",
  forWhom: "For job seekers who want to see whether a posting for a job in California or Washington states its pay.",
  accentColour: "#2F5D50",
  sampleDocument,
  notChecked: [
    "It does not check New York State, New York City or Colorado law.",
    "It does not check whether the pay range is a good faith estimate.",
    "It does not check whether a single fixed pay amount meets the Washington rule. A person needs to look at that.",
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
  ],
};