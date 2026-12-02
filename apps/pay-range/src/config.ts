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
};