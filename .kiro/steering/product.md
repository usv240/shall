---
inclusion: always
---

# Product: Shall

Shall lets a person hold a document a business gave them up against a consumer law. It shows each clause the document may break, quotes the evidence, and pre-fills the complaint or request the law provides. The person reviews it and sends it themselves.

The full brief is `docs/brief.md`. Read it before proposing scope changes.

## One skeleton, two apps

This is a Kiroween 2026 Skeleton Crew entry. It shares no code, data or users with the entrant's other entries.

- `skeleton/` is the engine: intake, extraction, rule packs, checks, verdicts and deeds. It knows nothing about funerals or jobs.
- `apps/funeral/` checks a funeral home's General Price List against the FTC Funeral Rule, 16 CFR Part 453.
- `apps/pay-range/` checks a job posting against the California, New York State, New York City, Washington and Colorado pay-range laws.

An app supplies rule packs and a screen. All shared logic lives in the skeleton, in general form.

## The rule-pack idea

A law already reads like requirements: "a funeral provider shall ...". A Kiro requirement in EARS form reads "WHEN ... THE SYSTEM SHALL ...". Shall makes that mapping the unit of work.

- One clause of law becomes one EARS requirement, with its citation and the quoted clause text.
- Each requirement gets a check and a test.
- One rule pack is one Kiro spec. Adding a law means writing one spec.

A rule pack declares:

- its clauses, each with citation, quoted text and the date the text was retrieved;
- the fields it needs extracted from a document;
- its checks, each tied to one or more clauses;
- its remedies, such as a request to the business or a complaint to an agency.

Every check traces to a clause, and every clause to a check. Clause text comes only from `docs/sources/`, listed in `docs/sources.md`.

## The four verdicts

Each check returns exactly one of: pass, possible violation, needs human review, not applicable. The rules for each are in `legal.md`.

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

TypeScript workspace: one package for the skeleton, one Next.js app per use. One model on Amazon Bedrock for extraction, including photos. Vitest and fast-check for tests. Each app hosted separately on AWS Amplify. Apache-2.0 licence.
