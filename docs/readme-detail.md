# Shall in detail

The root README gives the short version. This file keeps the full detail it links to: what each screen shows, what runs live today, the API, the test commands, the field study, the hearing and the Kiro story.

## On the pages

1. Open one of the 2 apps. You can do both, one after the other.
2. Press "Use the sample", the button beside the check button. It puts a made-up document, not a real business, in the text box, in place of anything already there.
3. Press the check button: "Check the price list" on the funeral app, "Check the posting" on the pay-range app.
4. Read the cards. The funeral sample gives 1 possible violation and 3 pass; one pass card asks you to check one thing yourself (the sample's list of containers is a placeholder). The pay-range sample gives 1 possible violation, 1 needs human review, 1 pass and 1 not applicable; its needs human review card shows "Why this needs a person", with the 2 sides the hearing's arbiter wrote.
5. Under the cards, the funeral app lists "Questions for the arrangement meeting", with a print button, and the pay-range app lists "What to ask the employer", with a copy button. The pay-range app also draws the posting's pay range as a bar.

When no card is a possible violation but a card needs a person, the result opens with "1 needs a person to look" (or the number of such cards) in blue-gray, never in green. Green "No possible violation found" means every card is pass or not applicable and none asks you to look.

When a required statement is close to the law's words but not the same, the card shows "Word by word": the law's words and the closest words in your text, with each word that differs marked.

You can also paste your own text: a funeral home's price list on the funeral app, or a job posting on the pay-range app. Or press "Open a PDF": the page reads the PDF's text with pdf.js, in your browser, and puts it in the box; the file is not sent anywhere.

New to the page? A short "New here?" guide above the text box gives 3 steps of one sentence each. You can close it, and it stays closed until you close the tab. The legal terms, the check button, the result count and the first card of each verdict have a small "i" button, at most 18 on a checked page. Rest the pointer on it for a moment, move to it with the Tab key, or click or tap it for a plain explanation of one or two sentences. Escape, or a click or tap anywhere else, closes it. Every page opens in light colours. "Night reading", at the top of each page, switches to darker colours on every page until you close the tab; it then reads "Day reading", and pressing it switches back.

Each card gives one of 4 verdicts:

- possible violation: the document lacks something the clause asks for. The card quotes the clause, says what is missing and, under "What you can do", gives a step you can take yourself.
- needs human review: the text does not settle it, for example the scope or a price is unclear. The card says why.
- pass: the document shows what the clause asks for. The card quotes the words it found.
- not applicable: the document shows the clause does not apply, for example the job is in another state.

After the check, your text appears read-only beside the cards, or below them on a narrow screen. Each quoted passage is marked with its card's number. "Edit the text" brings the box back.

Nothing you paste leaves the page. The pages make no network request, store nothing you type and use no cookies. The only things kept are 2 flags in the tab's session storage: one says you closed the "New here?" guide, and one says you turned on "Night reading". They hold no text and are gone when you close the tab. A Content-Security-Policy in each page blocks any connection. You can check these claims yourself: the policy is the `Content-Security-Policy` meta tag in each page's source, and `npm run test:browser` fails if any page asks for a file from another origin.

## What runs live today, what is a labelled example, what comes next

| Part | Status | Where to see it |
|---|---|---|
| The 2 apps, checking pasted text in the browser | Runs live today | https://usv240.github.io/shall/funeral/ and https://usv240.github.io/shall/pay-range/ |
| The public API, `POST /v1/check` and `POST /v1/keys`, on AWS | Runs live today, in us-east-1 | https://usv240.github.io/shall/api/ and `api/openapi.json` |
| The MCP server for Kiro and other MCP clients | Runs live today, on your own computer | `skeleton/mcp/server.ts`, `.kiro/settings/mcp.json` |
| The field study: 300 Washington postings and 77 California price lists | Measured on real public documents, Dec 3, 2026 | `docs/field-study.md` |
| The 2 sample documents on the pages | Labelled examples, made up, "Sample document, not a real business" | the "Use the sample" button |
| The opposing-counsel and hearing documents | Labelled synthetic examples, written by Kiro agents | `docs/agent-runs/`, `docs/hearing/documents.json` |
| The negative control: 1,338 generated documents | Labelled synthetic examples, seed fixed | `npm run negative-control`, `docs/negative-control.json` |
| Opening a PDF with a text layer, read in your browser | Runs live today | "Open a PDF" on each app |
| Reading a web address or a photo; Amazon Textract and Amazon Bedrock | Next: spec 02 tasks 14 to 38 | `.kiro/specs/02-intake-and-extraction/` |
| Pre-filled requests and complaints (deeds) | Next | `.kiro/specs/03-checks-on-pasted-text/requirements.md` |
| Scope questions such as headcount, answered by you | Next | the same |

## Safety, law and privacy

- This is information about what a document shows next to the words of a law. Shall gives no legal advice and says nothing about what an agency or a court would decide.
- The laws, each quoted word for word from a saved official copy in `docs/sources/` with its SHA-256 in `docs/sources.md`: the FTC Funeral Rule, 16 CFR Part 453; Cal. Lab. Code 432.3; RCW 49.58.110; N.Y. Lab. Law 194-b. Agency guidance is shown as guidance, never as law, and never supports a possible violation.
- A possible violation always carries the clause, its citation and the evidence: words that appear in the document, or a plain statement that a required item is absent. Anything less is needs human review.
- The pages store nothing you paste, send nothing and set no cookie; a Content-Security-Policy in each page blocks every connection. The 2 flags the pages keep (the "New here?" guide closed, and "Night reading" on) are gone when you close the tab.
- The API stores no document text and logs none: each check logs its route, status, app, number of cards and time. Key requests keep a SHA-256 of the UTC day and the network address, deleted after 2 days, never the address. Logs are kept 1 day.
- Shall never contacts a business or an agency for you.
- The field study keeps counts only: no business, address or sampled address is in this repository.

## Use this in your own AWS project

Two parts are built to be reused.

**The add-a-law power and the clause-tag spec pattern.** `powers/add-a-law/` is a Kiro power in the Agent Plugins format. Install it with `kiro-cli powers install ./powers/add-a-law` in a copy of this repository, then ask Kiro to "add a law". It was built and installed with Kiro CLI 3.8.1; the install steps for the Kiro CLI are at https://kiro.dev/docs/getting-started/installation/. The power's `mcp.json` starts the `shall` server with the relative path `skeleton/mcp/server.ts`, so start Kiro from the root of the repository. Its skill walks 7 steps: fetch the clause once from its official source, save it with its SHA-256, write a Pack_Spec with one EARS requirement per clause, each quoting the clause word for word and tagged `[clause:<id>]`, then the pack module, its extraction plan and its tests. A repository check fails when a pack and its Pack_Spec cite different clauses. The same pattern fits any rule-checking work on AWS where each finding must cite its rule: a policy, a contract term or a service quota. The New York pack was added this way on Dec 3, 2026 (`docs/agent-runs/add-a-law-power-2026-12-03.md`).

**The guarded API template.** `infra/api/template.json` is a plain CloudFormation template for a public API with self-serve keys: API Gateway REST with API keys and a usage plan (100 requests a day, 1 a second), 2 Lambda functions on Node.js 24 with one role each (logs of their own group only; the key function adds one DynamoDB table and the 2 API key paths), reserved concurrency 2, key creation capped per network per day and in all, CORS to one origin, no stage execution or data logging, and 1-day log retention. The handlers in `api/src/` cap request bodies at 262,144 bytes and stay pure, so their tests run with fakes and no AWS call. Change the 2 handlers in `api/src/` and the origin, then deploy with the commands in `.kiro/specs/09-public-api-and-hearing/design.md`. Add a monthly cost budget with an alert to the account, as this one has.
## The skeleton

`skeleton/` is the engine. It knows nothing about funerals or jobs.

- `skeleton/src/` holds the rule-pack format, the pack validator and the Check_Engine of spec 01, the normalization and Quote search of spec 02, and the deterministic extractor of spec 03. The extractor takes from the pasted text only what the text proves: a required statement found word for word, a labelled line such as a location, or a pay range read with its exact numbers. When it cannot decide, the field is unsure. It never calls a model.
- Each check returns one of 4 verdicts: pass, possible violation, needs human review, or not applicable. A possible violation always carries the clause text, its citation, and either a passage that appears in the document or a plain statement that a required item is absent. Anything less becomes needs human review.
- `skeleton/browser/` is the shared page: a paste box, a check button that each app names in its own words, a "Use the sample" button, one card per check, and the read-only view of your text with each quoted passage marked. Each card says "Found", "Missing", "Needs a look" or "Does not apply", names the verdict, quotes the clause, and shows its citation, source file and retrieval date.

## The two apps

Each app is one configuration, its rule packs and one constructed sample document. Each builds to a static folder with no server and no runtime dependency.

`apps/funeral` checks a funeral home's general price list against the "FTC Funeral Rule: general price list" pack:

- 16 CFR 453.2(b)(4)(i)(C)(2), the "general price list" caption;
- 16 CFR 453.4(b)(2)(i)(A), the statement that you may choose only the items you desire;
- 16 CFR 453.3(a)(2)(ii), the embalming statement;
- 16 CFR 453.3(b)(2), the alternative container statement.

`apps/pay-range` checks a job posting against 3 packs:

- "California pay scale in job postings": Cal. Lab. Code 432.3(c)(3) and Cal. Lab. Code 432.3(m)(1), with 2 passages of the Labor Commissioner's FAQ quoted as guidance, not law;
- "Washington wage or salary range in job postings": RCW 49.58.110(1)(a)(i), RCW 49.58.110(1)(a)(ii) and RCW 49.58.110(3);
- "New York compensation disclosure in job advertisements": N.Y. Lab. Law 194-b(1)(a)(i) and N.Y. Lab. Law 194-b(6)(b)(i). It was added on Dec 3, 2026 with the `add-a-law` Kiro power (see "How Kiro built this"). It never says not applicable, because the law also covers a job outside New York that reports to a site in New York, and employment agents of any size.

Clause text comes only from the saved sources in `docs/sources/`, listed with their SHA-256 in `docs/sources.md`.

## API

The same check, from your own code. Get a key at https://usv240.github.io/shall/api/ (one click, no account, no email), or with `curl -s -X POST https://dbnm2qdxe0.execute-api.us-east-1.amazonaws.com/prod/v1/keys`. Then:

```
curl -s -X POST https://dbnm2qdxe0.execute-api.us-east-1.amazonaws.com/prod/v1/check \
  -H "x-api-key: YOUR_KEY" -H "content-type: application/json" \
  -d '{"app": "funeral", "text": "General Price List\nThese prices are effective as of January 1, 2026."}'
```

`app` is `funeral` or `pay-range`; `pack` is optional and runs one pack. The answer is the page's own result as JSON: `outcome.screen.summary`, then one card per check with its verdict, reason, evidence, and each clause quoted with its citation and retrieval date. `api/openapi.json` is the OpenAPI 3.1 description.

Usage, exactly as deployed in `infra/api/template.json` and `api/src/`: each key 100 requests a day and 1 request a second (burst 1); each client network 3 keys a day; 200 keys in all; a JSON body of at most 262,144 bytes. The stage throttles `POST /v1/keys` to 1 a second (burst 2) and everything else to 5 a second (burst 10). Each function has reserved concurrency 2.

The 2 apps make no network request. The API is a separate door, in us-east-1: API Gateway (REST, API keys, a usage plan), 2 Lambda functions on Node.js 24 and one DynamoDB table. The document text is never stored or logged: the check function logs the route, the status, the app, the number of cards and the time. The key function stores a SHA-256 of the UTC day and the client IP with a count, deleted after 2 days, and never the IP itself. Logs are kept 1 day. The account's monthly cost budget ($10, alerts at 80% and 100%) covers the stack.

`node api/build.mjs` bundles the 2 functions; the deploy commands are in `.kiro/specs/09-public-api-and-hearing/design.md`. `SHALL_LIVE_TESTS=1 npx vitest --run api/test/live.test.ts` makes one key, checks the funeral sample with it, then turns the key off.

## Run, test and build

You need Node.js 24 or later.

```
npm install
npx vitest --run
npm run typecheck
npm run build:funeral
npm run build:pay-range
npm run build:site
npm run build
npm run serve
npx playwright install chromium
npm run test:browser
npm run test:live
```

`npx playwright install chromium` is needed once, before the first `npm run test:browser`. `npm run test:live` needs network access to GitHub Pages.

`npm run build:funeral` and `npm run build:pay-range` build one app into `apps/<app>/dist`. `npm run build:site` builds the root page and both apps into `dist/`, which the GitHub Pages workflow publishes. `npm run build` runs all three.

Open the apps from the GitHub Pages address or from a local server, not from disk. `npm run serve` serves `dist/` at http://127.0.0.1:4173/ on your own computer only. Open that address, choose an app, press "Use the sample", then the check button.

`npm run test:browser` builds the site and runs the browser checks in Chromium with Playwright: keyboard use, an axe check in the light and night colour sets, reduced motion, page widths of 320, 390, 768 and 1440 pixels, and that no page asks for any file but its own. They also check every "i" button (hover, focus, Enter, tap, Escape and a tap outside), the "New here?" guide (closing it leaves no box and moves nothing else, at 390, 768 and 1440 pixels), targets of at least 24 by 24 pixels, that a focused element is never hidden, and one primary action per screen. `.kiro/specs/03-checks-on-pasted-text/design.md` has a table of each usability and accessibility principle applied and the test that checks it.

`npm run test:live` is opt-in. It loads the published site at https://usv240.github.io/shall/ in Chromium, checks the sample on both apps and fails on any console error or any request to another origin. It sends nothing.

The GitHub Actions workflow `.github/workflows/ci.yml` runs the type check, every test, the browser checks and the build on every push.

## Field study and negative control

The field study is a held-out evaluation. It ran on Dec 3, 2026, at commit 5605b1a, on real public documents that were never used to write the extractor or the packs: `skeleton/src/` and the packs did not change between the run and Dec 4, when the hearing moved 7 kinds of pass to needs human review (spec 09 task 3), which can lower the pass counts and changes no found, not found or needs a look count. The whole result is in `docs/field-study.md`, with every share it measured: found, not found, needs a look, and not read (23 of 100 price lists, with the reason for each). What it teaches: a reworded statement is the most common case on real price lists (47 of 77), so the Word_Check shows a person which words differ; most postings that need a look list one range per city (46 of 87).

Rerun it in one line, with your own list of boards or price list addresses: `node scripts/field-study.mjs pay-range` or `node scripts/field-study.mjs funeral`. It reads robots.txt first, sends at most one request per second, and writes counts to `docs/field-study/`. No business, address or sampled address is in the repository.

`npm run negative-control` runs both apps' own checks on 1,338 synthetic documents generated with a fixed seed (338 of them with a statement reworded by one word). It counts 0 possible violations without the clause, its citation and the evidence, 0 forbidden words such as "illegal", and 0 possible violations for a statement that was only reworded. It writes `docs/negative-control.json`, and the root page reads that file when the site is built.

**The hearing.** 3 read-only Kiro agents heard the 8 synthetic documents that opposing-counsel found the checker passed and a careful reader doubted: `family-advocate` argued each falls short of its clause, `provider-counsel` argued each meets it, and `arbiter` ruled from the quoted clause and the document text only. The arbiter agreed with the checker on 1 and ruled differently on 7. All 7 now give needs human review, each with a test (`apps/*/test/hearing.test.ts`). Records: `docs/agent-runs/hearing-*-2026-12-04.md`.
## How Kiro built this, in full

- `.kiro/EVIDENCE.md`: the append-only, hash-chained log of finished tasks and failing property runs, written only by `scripts/evidence.mjs`.

Each Kiro CLI run below was saved with `kiro-cli chat --output-format stream-json` and turned into a Markdown record by `scripts/acp-log.mjs`, so each record shows every tool call Kiro made.

**Spec 09: the API and the hearing.** `.kiro/specs/09-public-api-and-hearing/` adds the public API on AWS (`api/`, `infra/api/template.json`) and the hearing of 3 agents. `family-advocate` and `provider-counsel` ran from the Kiro CLI 3.8.1 in parallel (`--agent <name> --v3 --no-interactive --output-format stream-json`); the arbiter ran as a Kiro CLI sub-agent. Kiro friction met on the way, with steps, messages and a suggested fix for each, is in `docs/kiro-feedback.md`.

**Spec 08 and Kiro sub-agents.** `.kiro/specs/08-field-study-and-two-products/` answers the second judge review. Its research ran as 4 Kiro sub-agents in parallel from the Kiro CLI on Dec 3, 2026: past winners and competing tools, official figures and the legal texts, and the 2 field study frames. Their notes are in `docs/research/judge-2.md`; the frames were never committed. The spec's tasks note where a test came after the code.

**Kiro IDE and Kiro CLI.** Everything up to spec 03 task 14 was built in the Kiro IDE, from Nov 15 to Dec 2, 2026. Spec 03 tasks 15 to 18, the freeze passes and spec 07 were run from the Kiro CLI 3.8.1 on Dec 2 and 3, 2026. Spec 07's design records the CLI's help and the Kiro doc pages it was built from.

**MCP.** `skeleton/mcp/server.ts` is the skeleton's own stdio MCP server, with the tools `list_packs`, `check_document` and `quote_clause`. It runs the same Check_Engine as the pages and returns the page's own result object. It opens no connection and writes no file. `.kiro/settings/mcp.json` configures it as `shall`. Record: `docs/agent-runs/mcp-calls-2026-12-03.md`, where Kiro checks both samples from chat and quotes the clauses. `e2e/mcp-parity.spec.ts` checks that the page shows the same verdicts as the server for the same text, and spec 07's property P1 checks it for generated texts. The server reads the packs when it starts, so a pack added later needs a restart.

**Kiro power.** `powers/add-a-law/` packages "Add a law" as a power in the Agent Plugins format: `plugin.json`, a skill with the 7 steps, steering on legal honesty for packs, and `mcp.json` that starts the `shall` server. It was installed with `kiro-cli powers install ./powers/add-a-law` and used once to add New York Labor Law 194-b to the pay-range app. Record: `docs/agent-runs/add-a-law-power-2026-12-03.md`. The same power is the reusable part for any rule-checking project (see "Use this in your own AWS project").

**Custom agents and agent hooks.** All 5 agents are read only. `clause-auditor` checks clause text, verdict names and citations, and its Stop hook runs `scripts/clause-check.mjs`, the Repository_Check, when it stops. `opposing-counsel` writes synthetic documents meant to fool the checker and runs them through `check_document`; its SessionStart hook gives it the limits already recorded. Records: `docs/agent-runs/clause-auditor-2026-12-03-toolbox.md` and `docs/agent-runs/opposing-counsel-2026-12-03.md`, and the earlier clause, write-up and judge audits in the same folder. Opposing-counsel found 15 cards in 29 documents where a careful reader would answer differently. 3 were fixed test first, each toward needs human review; the 8 passes among the rest went to the hearing, and the others are listed in spec 07's design and in each app's "Outside this check" list.

**Hooks.** Every hook command runs through `scripts/hook-log.mjs`, which appends one line of names, times and an exit code to `docs/agent-runs/hook-runs.tsv`. In the spec 07 runs every hook fired on its own: `pack-spec-check-on-save` and `repo-check-on-source-save` (PostFileSave) when Kiro saved a pack or `docs/sources.md` with its write tools, `evidence-guard` (PreToolUse) when it blocked an agent command that named the evidence log, `evidence-task-completed` (PostTaskExec) from the spec task tools of `kiro-cli chat --mode spec` (record: `docs/agent-runs/spec-task-runner-2026-12-03.md`), and the 2 agent hooks. Tasks run outside `--mode spec` ran the PostTaskExec command by hand, and their notes say "run by hand".

**Specs.** One clause of law is one EARS requirement, quoted word for word and tagged `[clause:<id>]`, and a check fails if a pack and its Pack_Spec cite different clauses. Tasks are test first, with the failing run recorded under each; where a test came after the code, the task note says so.

**Steering.** 4 files are always included (product, legal, copy, testing). 2 load on a file match (design-system for page files, aws for infrastructure files). `adversarial-documents.md` is manual: only opposing-counsel loads it, so the list of ways to fool the checker never steers the session that writes the checker. Spec 07's design says why for each.

**Property-based testing.** Every correctness property in every spec is a fast-check property. `skeleton/test/repo/properties-covered.test.ts` maps each spec's properties to their test files and fails if one is missing. It found that spec 03 P5 had only an example test, which now has a property over every date. 12 properties of spec 02 belong to deferred tasks and are listed with them. When a property fails, the Vitest reporter logs it to the evidence log by itself.

**Kiro cloud sessions.** `kiro-cli chat --cloud --repo` asks for a connected GitHub account (`docs/kiro-feedback.md`, entry 3). 5 cloud sessions ran without `--repo` (their network answers are in entry 2). The fifth reviewed the exact text of "Judges: try it" as a first-time judge, and its points were fixed in the root README. Record: `docs/agent-runs/cloud-judge-2026-12-03.md`. After GitHub was connected, a sixth ran with `kiro-cli chat --cloud --repo usv240/shall` on a fresh clone. Its sandbox proxy answered HTTP 403 for the live site and npm, so it ran the MCP server with Node.js alone; its points about the root README were fixed there. Record: `docs/agent-runs/cloud-judge-shall-2026-12-03.md`.

**AWS.** The apps make no network request, and the Content-Security-Policy blocks every connection: nothing a person pastes leaves the page. The public API is the AWS door: API Gateway, 2 Lambda functions and one DynamoDB table in us-east-1, from `infra/api/template.json` (see "API").

