# Research for spec 08 (judge round 2)

Notes gathered on Dec 3, 2026 with the Kiro web search and fetch tools, before the requirements of `.kiro/specs/08-field-study-and-two-products/` were written. Every web claim names its source. Where a page could not be opened, the note says so. Quotes from government pages are exact; other sources are paraphrased.

## (a) What made past winners win

Every devpost.com page answered HTTP 403 to the fetch tool, so the galleries were read through search results and the local notes in `C:/Hackathons/Kiroween 2026/winner-patterns.md` and `past_winners_2025.md` (outside this repository). Claims that rest only on those notes are marked "unverified online".

| Entry | Prize | What carried it | Source |
|---|---|---|---|
| InteractionKit | Kiroween 2025 Grand Prize | A skeleton with 2 demo apps; 3 hooks that wire any new gesture into the controller; each Kiro feature does one named job | Repository title "Winner of the Kiroween 2025 Grand Prize", https://github.com/Harpita-P/Kiro-InteractionKit |
| Impulse Kit | Best Skeleton Crew (unverified online) | One engine, several themes, one mechanism explained in one line | https://devpost.com/software/impulse-kit (search result) |
| Faxi | Best Resurrection (unverified online) | A real input from a real person carried to a real action | local notes |
| SpookBnB | 3rd place (unverified online) | One memorable moment: the dark mode toggle | local notes |
| Upload Drive-In | Code with Kiro 1st (unverified online) | A real product for a real job, with a candid Kiro story | https://github.com/johnfmorton/upload-drive-in (search result) |

What this round takes from them:

1. A stranger can feed it something real, and one real run gives one headline number in the user's units. Shall had only synthetic samples. Spec 08 adds a field study on real public documents (`docs/field-study.md`).
2. One memorable moment carries the idea. Spec 08 adds the root page sequence: the word "shall" in a real clause becomes the EARS line, the pack line and the card.
3. Each Kiro feature does one named job, shown, not listed.

## (b) The harm, from official sources only

All fetched Dec 3, 2026. Counts are given as the source prints them.

| Figure | Exact words | Source |
|---|---|---|
| 221 of 278 funeral homes | "A total of 221 funeral providers (79.5% of all funeral providers called) did not tell the caller about at least one additional fee until the caller asked about the fee in question or whether there are additional fees generally." | FTC staff report "Calling for Information About Funeral Pricing", Nov 20, 2024, p. 20, https://www.ftc.gov/system/files/ftc_gov/pdf/staff-report_-calling-for-funeral-services.pdf |
| 278 randomly selected providers, called Feb to Dec 2023 | "Commission staff placed and reviewed undercover calls to 278 randomly selected funeral providers from around the country" | same report, p. 1 |
| 39 warning letters | "FTC staff sent 39 warning letters to funeral providers across the country" | same report, p. 4, footnote 13 |
| 114 of 187 websites | "leaving 114 (61%) of the websites that did not appear to provide any price information" | FTC staff report "Shopping for Funeral Services Online", Oct 2022, p. 6, https://www.ftc.gov/system/files/ftc_gov/pdf/P034410ShoppingFuneralServicesOnlineReport.pdf. The report says its sample was "not based on a statistical sample". |
| 3,072,666 deaths in 2024 | "Number of deaths: 3,072,666" | CDC NCHS FastStats, "Deaths and Mortality", https://www.cdc.gov/nchs/fastats/deaths.htm |
| 62,972 thousand hires in 2025 | Table 13, "TOTAL U.S.", 2025 column | BLS State Job Openings and Labor Turnover, Annual 2025, released July 22, 2026, https://www.bls.gov/news.release/jltst.t13.htm |
| 1,223 thousand hires in Washington in 2025 | Table 13, "Washington", 2025 column | same table |

Not used, because no official figure was found: a count of families who arrange a funeral each year (only deaths are published), an official dollar cost of a funeral newer than 2009, and any count of complaints about job postings alone in Washington, California or New York.

The laws, checked against the official text in this run:

- RCW 49.58.110(1)(a) still requires "The wage scale or salary range" and "a general description of all of the benefits and other compensation" in each posting. It was amended by 2025 c 383 (SSB 5408), effective July 27, 2025, which added a fixed wage alternative and, in (1)(b), a chance for the employer to correct a posting "within five business days of receiving the written notice", for postings through July 27, 2027. https://app.leg.wa.gov/RCW/default.aspx?cite=49.58.110. The saved copy `docs/sources/wa-rcw-49.58.110_2026-11-15.txt` holds the same text.
- Cal. Bus. & Prof. Code 7685(b)(1): "Each licensed funeral establishment that maintains an Internet Web site shall post on its Internet Web site the list of funeral goods and services that are required to be included in the establishment's general price list, pursuant to federal rule, and a statement that the general price list is available upon request." Saved as `docs/sources/ca-bpc-7685_2026-12-03.txt`.
- 16 CFR 453.3(a)(2)(ii) still begins "Except in certain special cases, embalming is not required by law." https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-453/section-453.3. It matches `docs/sources/16-cfr-453_2026-11-15.txt`.

The figure that leads the root page is the FTC's 221 of 278, because it is the moment Shall is for: a family learns about a fee only when they know to ask. It comes from an official source, with its date and page.

## (c) Best tools in this space, and what each does better

| Tool | What it does better than Shall | Source |
|---|---|---|
| FTC "Funeral Costs and Pricing Checklist" | Walks a family through every line item and total cost; Shall checks 4 statements | https://consumer.ftc.gov/articles/funeral-costs-pricing-checklist |
| Funeral Consumers Alliance price surveys | Puts one home's price next to its neighbours' prices | https://www.funerals.org/funeral-price-surveys/ |
| Washington L&I Equal Pay and Opportunities Act page | Tells the person the next step and the 5 business day clock | https://lni.wa.gov/workers-rights/wages/equal-pay-opportunities-act/ |
| Indeed Hiring Lab pay transparency tracker | Places one posting against a measured baseline | https://github.com/hiring-lab/pay-transparency |

None of them shows the law's own words beside the document's words. That is the gap the new feature fills.

## The inventive feature: Word check

When a required statement is close to the law's words but not exact, the card now lines up the law's words and the closest words in your text, word by word, and marks each word that differs. The verdict stays "needs human review"; the card only shows the person exactly where to look.

Why this one: the field study found that in 47 of the 77 California price lists Shall could read, the embalming statement was close but not word for word (`docs/field-study.md`). Before, each of those was a "Cannot tell" card with a reason. With Word check, a person sees in one read that a list says "some special cases" where the law says "certain special cases". It raises Potential Impact (the most common real result becomes something a person can settle in seconds) and Innovation (no tool above compares a document to the law's exact words). It fits the conditions: deterministic, in the page, no network, no verdict change.
