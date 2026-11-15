---
inclusion: always
---

# Testing

## Tools

- Vitest for all tests.
- fast-check for property-based tests.
- Run tests once with `npx vitest --run`. Never start watch mode from an agent session.

## Every requirement gets a test

- Every acceptance criterion in every spec's `requirements.md` is covered by at least one property test or one example test.
- Every correctness property in a spec is implemented as a fast-check property.
- Name each test after what it covers, and tag it with the requirement or property ID in the test title, for example `"R3.2: a possible violation without evidence becomes needs human review"` or `"P4: evidence passages appear verbatim in the document"`.
- A spec's tasks are not done until each of its requirements and properties maps to a passing test. Keep that mapping visible, for example in a table in the spec or in a comment block at the top of the test file.

## Rule packs

- Each rule pack has an example test per check, built from a document that should pass and one that should trigger each non-pass verdict the check can return.
- Shared skeleton properties (verdict rules, evidence rules, clause-to-check mapping) run against every registered rule pack, not just one.
- Clause text in tests is read from `docs/sources/`, never retyped.

## Property tests

- Write generators (arbitraries) for documents, extracted fields, unsure flags and rule packs. Keep them in one shared module in the skeleton.
- Prefer properties that hold for every pack and every document: invariants, round-trips and "never" rules.
- Use the default fast-check run count unless a test is slow. If you lower it, say why in a comment.
- When a property fails, keep the shrunk counterexample as a new example test.

## Model calls

- Unit and property tests never call Amazon Bedrock or any network service. Use recorded fixtures or a fake extractor.
- The fake extractor must be able to mark fields unsure, so the "needs human review" paths are tested.
- Any test that calls a live service is opt-in, skipped by default, and named as such.

## Fixtures

- Real documents used as fixtures are public, such as a posted General Price List or a public job posting. Record where each came from and when.
- Never put personal data in fixtures.
