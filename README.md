# Shall

Shall lets a person hold a document a business gave them up against a consumer law. It shows each clause the document may break, quotes the law word for word, and shows the exact words in the document that the result rests on.

This version, shipped for Dec 4, 2026, checks text you paste into a page in your browser. Nothing you paste leaves the page, and nothing is saved.

This is information, not legal advice.

## The skeleton

`skeleton/` is the engine. It knows nothing about funerals or jobs.

- `skeleton/src/` holds the rule-pack format, the pack validator and the Check_Engine of spec 01, the normalization and Quote search of spec 02, and the deterministic extractor of spec 03. The extractor takes from the pasted text only what the text proves: a required statement found word for word, a labelled line such as a location, or a pay range read with its exact numbers. When it cannot decide, the field is unsure. It never calls a model.
- Each check returns one of 4 verdicts: pass, possible violation, needs human review, or not applicable. A possible violation always carries the clause text, its citation, and either a passage that appears in the document or a plain statement that a required item is absent. Anything less becomes needs human review.
- `skeleton/browser/` is the shared page: a paste box, a Check button, a "Use the sample" button, and one card per check. Each card says "Found", "Missing", "Cannot tell" or "Does not apply", names the verdict, quotes the clause, and shows its citation, source file and retrieval date.

## The two apps

Each app is one configuration, its rule packs and one constructed sample document. Each builds to a static folder with no server and no runtime dependency.

`apps/funeral` checks a funeral home's general price list against the "FTC Funeral Rule: general price list" pack:

- 16 CFR 453.2(b)(4)(i)(C)(2), the "general price list" caption;
- 16 CFR 453.4(b)(2)(i)(A), the statement that you may choose only the items you desire;
- 16 CFR 453.3(a)(2)(ii), the embalming statement;
- 16 CFR 453.3(b)(2), the alternative container statement.

`apps/pay-range` checks a job posting against 2 packs:

- "California pay scale in job postings": Cal. Lab. Code 432.3(c)(3) and Cal. Lab. Code 432.3(m)(1), with 2 passages of the Labor Commissioner's FAQ quoted as guidance, not law;
- "Washington wage or salary range in job postings": RCW 49.58.110(1)(a)(i), RCW 49.58.110(1)(a)(ii) and RCW 49.58.110(3).

Clause text comes only from the saved sources in `docs/sources/`, listed with their SHA-256 in `docs/sources.md`.

## Run, test and build

You need Node.js 24 or later.

```
npm install
npx vitest --run
npm run typecheck
npm run build:funeral
npm run build:pay-range
npm run build
```

`npm run build` builds both apps. Then open `apps/funeral/dist/index.html` or `apps/pay-range/dist/index.html` in a browser. Press "Use the sample", then "Check". You can also serve either `dist` folder from any static host.

## Add a law

Write one Pack_Spec under `.kiro/specs/` with one EARS requirement per clause, write one pack module and one extraction plan under `apps/<app>/packs/<pack>/`, and add one line to `apps/<app>/packs/index.ts`. The test suite then runs every shared property on the new pack.

## Deferred

These are planned and not in this version:

- spec 02 tasks 14 to 38: model output, OCR, PDF, photo and HTML intake, Amazon Bedrock and Amazon Textract, the server package and the live tests;
- Next.js and hosting on AWS Amplify;
- the server and any network request from the apps;
- deeds, the pre-filled requests and complaints;
- scope questions, which would let you confirm facts such as headcount;
- the New York State pack, and New York City and Colorado.

## Licence

Apache-2.0.