---
inclusion: always
---
## Shipped for Dec 4

What exists in this version:

- Both apps check text a person pastes into a page in the browser. Spec 03, 03-checks-on-pasted-text, built the shared page in `skeleton/browser/` and a deterministic extractor in `skeleton/src/extract/`. No model, no server, no network request, nothing stored.
- `apps/funeral` runs the 16 CFR 453 pack: 4 required statements of a general price list.
- `apps/pay-range` runs the California pack (Cal. Lab. Code 432.3), the Washington pack (RCW 49.58.110) and, from spec 07, the New York State pack (N.Y. Lab. Law 194-b), added with the `add-a-law` power in `powers/`.
- `skeleton/mcp/server.ts` is a stdio MCP server over the same Check_Engine, for Kiro and other MCP clients. No network.
- Each app builds to a static folder with esbuild, published with the root page on GitHub Pages.
- From spec 09, a public API on AWS: `POST /v1/check` runs the same skeleton code in AWS Lambda behind Amazon API Gateway, and `POST /v1/keys` gives a key with no account, counted in Amazon DynamoDB (`api/`, `infra/api/template.json`). The 2 apps still make no network request; only the Key_Page (`api/` of the site) may connect, to the API's origin. No document text is stored or logged.
- From spec 09, 3 hearing agents (`family-advocate`, `provider-counsel`, `arbiter`) in `.kiro/agents/`.

Spec 03 is now 03-checks-on-pasted-text, so deeds move to a later spec. Next.js, AWS Amplify, Amazon Textract, Amazon Bedrock and the server come later, with spec 02 tasks 14 to 38. The rest of this file describes the full plan.

# Product: Shall

Shall lets a person hold a document a business gave them up against a consumer law. It shows each clause the document may not meet, quotes the evidence, and pre-fills the complaint or request the law provides. The person reviews it and sends it themselves.

Read the brief, `docs/brief.md`, before proposing scope changes.

## One skeleton, two apps

This is a Kiroween 2026 Skeleton Crew entry. It shares no code, data or users with the entrant's other entries.

- `skeleton/` is the engine: intake, extraction, rule packs, checks, verdicts and deeds. It knows nothing about funerals or jobs.
- `apps/funeral/` checks a funeral home's General Price List against the FTC Funeral Rule, 16 CFR Part 453.
- `apps/pay-range/` checks a job posting against the California, New York State and Washington pay-range laws. New York City and Colorado are out of scope for this version (see `docs/sources.md`).

An app supplies rule packs and a screen. All shared logic lives in the skeleton, in general form.

## The rule-pack idea

A law reads like requirements ("a funeral provider shall ..."), and so does EARS. Shall makes that mapping the unit of work.

- One clause of law becomes one EARS requirement, with its citation and the quoted clause text.
- Each requirement gets a check and a test.
- One rule pack is a typed TypeScript module plus its own Kiro spec. Adding a law means writing one spec and one module.

A rule pack declares:

- its clauses, each with citation, quoted text and the date the text was retrieved;
- the fields it needs extracted from a document;
- its checks, each tied to one or more clauses;
- its remedies, such as a request to the business or a complaint to an agency.

Every check traces to a clause, and every clause to a check. Clause text comes only from `docs/sources/`.

## The four verdicts

Each check returns one of: pass, possible violation, needs human review, not applicable. Rules are in `legal.md`.

## Specs

| Spec | Feature |
|---|---|
| 01-rule-pack-format | Rule-pack format, check engine, verdicts, evidence passages |
| 02-intake-and-extraction | Text, web address, PDF and photo in; fields out, unsure fields marked |
| 03-deeds | Request and complaint templates, filled from verdicts, never sent |
| 04-funeral-pack | The 16 CFR 453 pack and its screen |
| 05-pay-range-pack | The state packs, Greenhouse and Lever readers, headline scan |
| 06-deploy-and-guide | Two live URLs, a judge's README, "add a law in one spec" |

## Out of scope

Accounts, sending anything, state funeral law beyond California's posting rule (Bus. & Prof. Code 7685(b)), and laws outside the US.

## Stack

TypeScript workspace: one package for the skeleton, one Next.js app per use. Amazon Textract transcribes photos and scans. One model on Amazon Bedrock extracts fields from text. Vitest and fast-check for tests. Each app hosted separately on AWS Amplify. Apache-2.0 licence.
