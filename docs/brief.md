# Shall (working name)

Brief written Nov 15, 2026 by Claude Code with the entrant, before any Kiro work on this repo. The write-up discloses it. Kiro turns it into steering, specs, code, tests and hooks.

Background only. The pages and the README do not use the figures in this brief. Their figures cite their own sources, and clause text comes only from `docs/sources/`. The 2008 inspection figure under "Facts" has no saved source.

## One line

Laws are already written as requirements. Shall turns each clause of a consumer law into a Kiro requirement with its citation, so a person can hold a document a business gave them up against the law, see every clause it may not meet with the evidence quoted, and send the complaint the law provides.

## Category

Skeleton Crew: one skeleton, two very different apps built on it.

- **App 1, funeral price lists.** A grieving family checks a funeral home's price list against the FTC Funeral Rule.
- **App 2, job postings.** A job seeker checks a posting against the state pay-range laws.

The video adds a third law live, as one new Kiro spec, to show the skeleton is general.

## The insight, and why Kiro is the engine

A regulation says "a funeral provider SHALL ...". A Kiro requirement in EARS form says "WHEN ... THE SYSTEM SHALL ...". The skeleton makes that mapping the unit of work:

- one clause of law becomes one EARS requirement, with the citation and the quoted clause text;
- each requirement gets a check and a property test, written by Kiro;
- a "rule pack" is one Kiro spec, so adding a law means writing one spec.

The repo shows this directly: open any rule pack and every check traces to a clause, a citation and a test.

## Repo layout

The Devpost manager confirmed this layout is acceptable (https://kiroween.devpost.com/forum_topics/45873-skeleton-crew-is-a-shared-skeleton-folder-with-two-app-folders-ok):

```
/.kiro            steering, specs, hooks for the whole repo
/skeleton         the engine: intake, extraction, rule packs, verdicts, deeds
/apps/funeral     app 1
/apps/pay-range   app 2
```

## What the skeleton does

1. **Intake.** Pasted text, a web address, a PDF or a phone photo.
2. **Extraction.** A model reads the document into the fields the rule pack declares. A field the model is unsure of is marked unsure. It is never guessed.
3. **Checks.** Each rule-pack check returns one of four verdicts:
   - pass;
   - possible violation;
   - needs human review;
   - not applicable.

   A "possible violation" must quote the clause and point at the exact passage of the document it relies on (or state plainly that a required item is absent). Anything that depends on the model's judgment alone becomes "needs human review". The app never accuses a business on a model's say-so.
4. **The deed.** Each rule pack declares its remedies, such as a request to the business or a complaint to the agency, with the fields pre-filled from the verdicts. The person reviews and sends it themselves. The app never sends anything.
5. **Sources.** The rule text comes from the official source at a stated date, for example the eCFR API, never from memory. The eCFR API is keyless but requires compressed responses (send an Accept-Encoding header); on Nov 15, 2026 it returned 16 CFR 453, sections 453.1 to 453.9.

## App 1: funeral price lists (16 CFR Part 453)

- **Input.** A General Price List as a photo, a PDF or a web address. California homes with websites must post their goods and services list, or link to the full price list (Bus. & Prof. Code 7685(b)), so a judge can test real ones.
- **Checks.** Kiro lists the clauses from the eCFR text, for example:
  - itemized prices for the goods and services the rule names;
  - the required disclosures, in the rule's exact wording;
  - package prices that come with no itemized prices;
  - fees charged as a condition of service beyond those the rule permits, which covers a casket bought elsewhere (453.4(b)(1)(ii)).
- **Deed.** A request to the funeral home for a compliant, itemized list, plus a complaint to the FTC.
- **Facts.** In the FTC's 2023 undercover phone sweep of 250+ providers, 26% gave no price information after hours, and at least 33% quoted packages without itemized prices (FTC staff report, Nov 20, 2024: https://www.ftc.gov/news-events/news/press-releases/2024/11/ftc-staff-issues-report-undercover-funeral-rule-phone-sweep). In 2008, in-person inspectors found significant violations at 26 of 104 homes.
- **Rival, named honestly.** Itemized (https://github.com/butchewing/itemized), an open-source hackathon project, checks GPL photos against the same rule. Shall differs in three ways: the rule is one pack on a general skeleton, each verdict quotes its evidence, and the deed is pre-filled.

## App 2: job postings (state pay-range laws)

- **Input.** Pasted posting text, or a Greenhouse or Lever posting address, read through their keyless public APIs (`boards-api.greenhouse.io/v1/boards/<company>/jobs?content=true` returned 214 Airbnb jobs on Nov 15, 2026; `api.lever.co/v0/postings/<company>?mode=json` also answered).
- **First rule packs.** California, New York State, New York City, Washington and Colorado. Kiro takes each one's text and scope from the official source: employer-size thresholds, what counts as a range, and remote-work rules.
- **Honest limits.** A posting does not show the employer's headcount, so a size threshold the app cannot confirm gives "needs human review", not a violation.
- **Deed.** The complaint for the right agency, pre-filled for the person to submit. New York's form is online (https://apps.labor.ny.gov/DOL_Complaint_Form/SalaryComplaint.faces). California uses DLSE form 001 (https://www.dir.ca.gov/dlse/Pay-Trans-Instructions.pdf).
- **Headline number, from one real run.**
  - Scan the public boards of a fixed, recorded list of companies.
  - Count postings located in covered states that show no pay range.
  - Report the count and the share, worded as "no pay range found", not "violations".
  - Do not guess the value before it is computed.
- **Context, to verify before use.** Indeed Hiring Lab: 51.8% of US postings showed explicit pay in August 2026. A New York Fed analysis: about 25% of postings legally required to show pay did not, as of January 2025. Both reached us through secondary sources.
- **Rivals.** Several free paste-in checkers exist, mostly aimed at employers (salarytransparencycheck.com, paytransparencycheck.com). None found both checks a posting and files the complaint.

## Third law, added live in the video

The candidate is the FTC rule on unfair or deceptive fees (16 CFR Part 464, in force May 12, 2025, covering live-event tickets and short-term lodging). On camera: write the spec, let Kiro generate the checks and tests, and run it.

## Honesty rules (these become steering)

- The app gives information, not legal advice, and says so once, plainly.
- Use "possible violation", never "illegal".
- Every possible violation quotes its clause, citation and evidence.
- Unsure extraction leads to "needs human review".
- The app never contacts a business or an agency.
- No accounts. Uploaded documents are not stored beyond the session. No personal data in logs.

## Scope: about five days of Kiro work

| Spec | Feature |
|---|---|
| 01-rule-pack-format | The rule-pack format, the check engine, the four verdicts, evidence passages |
| 02-intake-and-extraction | Text, web address, PDF and photo in; fields out, with unsure fields marked |
| 03-deeds | Request and complaint templates, filled from verdicts, never sent by the app |
| 04-funeral-pack | App 1: the 16 CFR 453 pack and its screen |
| 05-pay-range-pack | App 2: the state packs, the Greenhouse and Lever readers, the headline scan |
| 06-deploy-and-guide | Two live URLs, a README a judge can follow, and "add a law in one spec" |

Out of scope: accounts, sending anything, state funeral law beyond California's posting rule, and laws outside the US.

## Stack (Kiro proposes the final design)

- TypeScript workspace: one package for the skeleton, one Next.js app per use.
- One model on Amazon Bedrock for extraction, including photos. Look up the current model id instead of guessing it.
- Vitest and fast-check for tests.
- Each app is hosted separately on AWS Amplify.
- Apache-2.0 licence.

## Not the same project as our other entries

The rules allow several entries only if each is "unique and substantially different" (Rules.md, Multiple Submissions). Shall shares no code, data or users with Unghost (insurer directories, Python) or What Haunts This House (hazard records for an address).
