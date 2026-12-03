// The funeral App_Config (spec 03 design, "App configurations").
import type { AppConfig } from "../../../skeleton/browser/app-config.ts";
import { shipped } from "../packs/index.ts";
import { sampleDocument } from "./sample.ts";

export const config: AppConfig = {
  packs: shipped,
  title: "Check a funeral home's price list",
  forWhom: "For anyone who was given a general price list by a funeral home and wants to see which statements the FTC Funeral Rule asks for.",
  accentColour: "#3B5B7A",
  sampleDocument,
  notChecked: [
    "It does not check whether prices are fair or correct.",
    "It does not check the casket price list, the outer burial container price list or the statement of goods and services selected.",
    "It does not check the other items a general price list must show, such as each itemized price.",
    "It does not check state funeral law.",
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
};