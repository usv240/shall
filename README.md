# Shall

Shall lets a person hold a document a business gave them up against a consumer law. It shows each clause the document may not meet, quotes the law word for word, and shows the exact words in the document that the result rests on.

This version, shipped for Dec 4, 2026, checks text you paste into a page in your browser. Nothing you paste leaves the page, and nothing is saved.

This is information, not legal advice.

## Judges: try it

There is no login and nothing to install.

- Start here: https://usv240.github.io/shall/
- Funeral app, for a funeral home's general price list: https://usv240.github.io/shall/funeral/
- Pay-range app, for a job posting: https://usv240.github.io/shall/pay-range/

The start page explains the idea and links to the 2 apps. To see a check:

1. Open one of the 2 apps. You can do both, one after the other.
2. Press "Use the sample". It puts a made-up document, not a real business, in the text box, in place of anything already there.
3. Press the check button under the box: "Check the price list" on the funeral app, "Check the posting" on the pay-range app.
4. Read the cards. The funeral sample gives 1 possible violation and 3 pass. The pay-range sample gives 1 possible violation, 1 needs human review, 1 pass and 1 not applicable.

You can also paste your own text: a funeral home's price list on the funeral app, or a job posting on the pay-range app.

New to the page? A short "New here?" guide above the "Use the sample" button gives 3 steps. You can close it, and it stays closed until you close the tab. Every term, label, verdict, figure and heading has a small "i" button next to it. Hover over it, move to it with the Tab key, or click or tap it for a plain explanation of one or two sentences. Escape, or a click or tap anywhere else, closes it. Every page opens in light colours. "Night reading", at the top of each page, switches to darker colours on every page until you close the tab, and pressing it again switches back.

Each card gives one of 4 verdicts:

- possible violation: the document lacks something the clause asks for. The card quotes the clause, says what is missing and, under "What you can do", gives a step you can take yourself.
- needs human review: the text does not settle it, for example the scope or a price is unclear. The card says why.
- pass: the document shows what the clause asks for. The card quotes the words it found.
- not applicable: the document shows the clause does not apply, for example the job is in another state.

After the check, your text appears read-only beside the cards, or below them on a narrow screen. Each quoted passage is marked with its card's number. "Edit the text" brings the box back.

Nothing you paste leaves the page. The pages make no network request, store nothing you type and use no cookies. The only things kept are 2 flags in the tab's session storage: one says you closed the "New here?" guide, and one says you turned on "Night reading". They hold no text and are gone when you close the tab. A Content-Security-Policy in each page blocks any connection.

## The skeleton

`skeleton/` is the engine. It knows nothing about funerals or jobs.

- `skeleton/src/` holds the rule-pack format, the pack validator and the Check_Engine of spec 01, the normalization and Quote search of spec 02, and the deterministic extractor of spec 03. The extractor takes from the pasted text only what the text proves: a required statement found word for word, a labelled line such as a location, or a pay range read with its exact numbers. When it cannot decide, the field is unsure. It never calls a model.
- Each check returns one of 4 verdicts: pass, possible violation, needs human review, or not applicable. A possible violation always carries the clause text, its citation, and either a passage that appears in the document or a plain statement that a required item is absent. Anything less becomes needs human review.
- `skeleton/browser/` is the shared page: a paste box, a check button that each app names in its own words, a "Use the sample" button, one card per check, and the read-only view of your text with each quoted passage marked. Each card says "Found", "Missing", "Cannot tell" or "Does not apply", names the verdict, quotes the clause, and shows its citation, source file and retrieval date.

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

## Try it

Live site: https://usv240.github.io/shall/. The root page, "Hold a document up to the law", links to both apps: https://usv240.github.io/shall/funeral/ and https://usv240.github.io/shall/pay-range/.

Source: https://github.com/usv240/shall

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
npm run test:browser
```

`npm run build:funeral` and `npm run build:pay-range` build one app into `apps/<app>/dist`. `npm run build:site` builds the root page and both apps into `dist/`, which the GitHub Pages workflow publishes. `npm run build` runs all three.

Open the apps from the GitHub Pages address or from a local server, not from disk. `npm run serve` serves `dist/` at http://127.0.0.1:4173/ on your own computer only. Open that address, choose an app, press "Use the sample", then the check button.

`npm run test:browser` builds the site and runs the browser checks in Chromium with Playwright: keyboard use, an axe check in the light and night colour sets, reduced motion, page widths of 320, 390, 768 and 1440 pixels, and that no page asks for any file but its own. They also check every "i" button (hover, focus, Enter, tap, Escape and a tap outside), the "New here?" guide (closing it leaves no box and moves nothing else, at 390, 768 and 1440 pixels), targets of at least 24 by 24 pixels, that a focused element is never hidden, and one primary action per screen. `.kiro/specs/03-checks-on-pasted-text/design.md` has a table of each usability and accessibility principle applied and the test that checks it. The first time, run `npx playwright install chromium`.

`npm run test:live` is opt-in. It loads the published site at https://usv240.github.io/shall/ in Chromium, checks the sample on both apps and fails on any console error or any request to another origin. It sends nothing.

The GitHub Actions workflow `.github/workflows/ci.yml` runs the type check, every test, the browser checks and the build on every push.

## Add a law

1. Save the law's text in `docs/sources/` and list it with its hash in `docs/sources.md`.
2. Write one Pack_Spec under `.kiro/specs/`, with one EARS requirement per clause that quotes the clause word for word.
3. Write the pack module and its extraction plan under `apps/<app>/packs/<pack>/`.
4. Add the pack to `apps/<app>/packs/index.ts`. The test suite then runs every shared property on the new pack.

## Deferred

These are planned and not in this version:

- spec 02 tasks 14 to 38: model output, OCR, PDF, photo and HTML intake, Amazon Bedrock and Amazon Textract, the server package and the live tests;
- Next.js and hosting on AWS Amplify;
- the server and any network request from the apps;
- deeds, the pre-filled requests and complaints;
- scope questions, which would let you confirm facts such as headcount;
- the New York State job description and commission statement, which are in the saved source `docs/sources/ny-lab-194-b_2026-11-15.txt` but are not clauses of any pack yet, and New York City and Colorado.

## Third-party material and pre-existing work

All code in this repository was written from Nov 15, 2026, the date of the first commit, inside the Oct 30 to Dec 4, 2026 submission period. There is no pre-existing code beyond the packages listed below.

### Packages

The built apps hold no third-party code: the build refuses any bundled file under `node_modules` (spec 03 R20.4). These packages are used to build and test, or by the deferred server package. Their own dependencies are listed in `package-lock.json`.

| Package | Installed version | Licence | Used for |
|---|---|---|---|
| `@axe-core/playwright` | 4.14.1 | MPL-2.0 | Accessibility checks in the browser tests (dev) |
| `@playwright/test` | 1.65.2 | Apache-2.0 | Browser checks in Chromium (dev) |
| `@types/node` | 24.19.2 | MIT | Node.js type definitions (dev) |
| `esbuild` | 0.28.2 | MIT | Bundles each app into a static folder (dev) |
| `fast-check` | 4.10.2 | MIT | Property-based tests (dev) |
| `typescript` | 7.0.2 | Apache-2.0 | Type check (dev) |
| `vitest` | 5.1.0 | MIT | Test runner (dev) |
| `parse5` | 8.1.1 | MIT | HTML reading in `skeleton/html/`, for the deferred web address intake; not in the apps |
| `@aws-sdk/client-bedrock-runtime` | 3.1172.0 | Apache-2.0 | Deferred server package; not in the apps |
| `@aws-sdk/client-textract` | 3.1172.0 | Apache-2.0 | Deferred server package; not in the apps |
| `pdf-lib` | 1.17.1 | MIT | Deferred server package; not in the apps |
| `pdfjs-dist` | 6.5.438 | Apache-2.0 | Deferred server package; not in the apps |
| `server-only` | 0.0.1 | MIT | Deferred server package; not in the apps |

### Legal sources

Every file was retrieved on 2026-11-15. Statutes, regulations and enacted local laws are edicts of government, which copyright does not cover (Georgia v. Public.Resource.Org, 590 U.S. 255 (2020)); federal works are also public domain under 17 U.S.C. 105. Agency guidance is a government agency's publication, quoted with attribution; it names no licence. These 2 legal citations explain the copyright status of the sources; they are not clauses Shall checks or shows, so they have no file in `docs/sources/`. `docs/sources.md` gives the method and SHA-256 of each file. The California and New York State legislature sites show a browser check before the page, so an automated link checker gets a 403 from them; the addresses open in a normal browser. The eCFR address answers 406 to a client that sends no `Accept-Encoding` header; a browser, or curl with `Accept-Encoding: gzip, deflate`, gets the file.

| File | URL | Retrieved | Status |
|---|---|---|---|
| `16-cfr-453_2026-11-15.xml` | https://www.ecfr.gov/api/versioner/v1/full/2026-11-12/title-16.xml?part=453 | 2026-11-15 | Federal regulation, public domain |
| `16-cfr-453_2026-11-15.txt` | same, text derived from the XML | 2026-11-15 | Federal regulation, public domain |
| `ca-lab-432.3_2026-11-15.txt` | https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=LAB&sectionNum=432.3 | 2026-11-15 | State statute, not covered by copyright |
| `ny-lab-194-b_2026-11-15.txt` | https://www.nysenate.gov/legislation/laws/LAB/194-B | 2026-11-15 | State statute, not covered by copyright |
| `wa-rcw-49.58.110_2026-11-15.html` | https://app.leg.wa.gov/RCW/default.aspx?cite=49.58.110 | 2026-11-15 | State statute, not covered by copyright |
| `wa-rcw-49.58.110_2026-11-15.txt` | same, text derived from the HTML | 2026-11-15 | State statute, not covered by copyright |
| `wa-wac-296-123-010_2026-11-15.html` | https://app.leg.wa.gov/WAC/default.aspx?cite=296-123-010 | 2026-11-15 | State regulation, not covered by copyright |
| `wa-wac-296-123-010_2026-11-15.txt` | same, text derived from the HTML | 2026-11-15 | State regulation, not covered by copyright |
| `wa-wac-296-123-060_2026-11-15.html` | https://app.leg.wa.gov/WAC/default.aspx?cite=296-123-060 | 2026-11-15 | State regulation, not covered by copyright |
| `wa-wac-296-123-060_2026-11-15.txt` | same, text derived from the HTML | 2026-11-15 | State regulation, not covered by copyright |
| `wa-wac-296-123-105_2026-11-15.html` | https://app.leg.wa.gov/WAC/default.aspx?cite=296-123-105 | 2026-11-15 | State regulation, not covered by copyright |
| `wa-wac-296-123-105_2026-11-15.txt` | same, text derived from the HTML | 2026-11-15 | State regulation, not covered by copyright |
| `nyc-local-law-59-2022_2026-11-15.pdf` | https://nyc.gov/assets/cchr/downloads/pdf/amendments/Local-Law-59.pdf | 2026-11-15 | Enacted local law, not covered by copyright; out of scope |
| `nyc-local-law-59-2022_2026-11-15.txt` | same, text derived from the PDF | 2026-11-15 | Enacted local law, not covered by copyright; out of scope |
| `co-session-law-2023-ch347-sb23-105_2026-11-15.pdf` | https://leg.colorado.gov/laws/session-laws/SB23-105/347/download | 2026-11-15 | State session law, not covered by copyright; out of scope |
| `co-session-law-2023-ch347-sb23-105_2026-11-15.txt` | same, text derived from the PDF | 2026-11-15 | State session law, not covered by copyright; out of scope |
| `co-session-law-2019-ch247-sb19-085_2026-11-15.pdf` | https://leg.colorado.gov/laws/session-laws/SB19-085/247/download | 2026-11-15 | State session law, not covered by copyright; out of scope |
| `co-session-law-2019-ch247-sb19-085_2026-11-15.txt` | same, text derived from the PDF | 2026-11-15 | State session law, not covered by copyright; out of scope |
| `guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.html` | https://www.dir.ca.gov/dlse/california_equal_pay_act.htm | 2026-11-15 | State agency guidance, quoted with attribution |
| `guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt` | same, text derived from the HTML | 2026-11-15 | State agency guidance, quoted with attribution |
| `guidance-ny-dol-p689-pay-transparency-faqs_2026-11-15.pdf` | https://dol.ny.gov/pay-transparency-law-faqs-p689 | 2026-11-15 | State agency guidance, not quoted in this version |
| `guidance-ny-dol-p689-pay-transparency-faqs_2026-11-15.txt` | same, text derived from the PDF | 2026-11-15 | State agency guidance, not quoted in this version |
| `guidance-ny-dol-p687-pay-transparency-employers_2026-11-15.pdf` | https://dol.ny.gov/system/files/documents/2023/10/p687-pay-transparency-law-for-employers_0.pdf | 2026-11-15 | State agency guidance, not quoted in this version |
| `guidance-ny-dol-p687-pay-transparency-employers_2026-11-15.txt` | same, text derived from the PDF | 2026-11-15 | State agency guidance, not quoted in this version |
| `guidance-ny-dol-proposed-12-nycrr-194-2_2026-11-15.pdf` | https://dol.ny.gov/pay-transparency-proposed-regulatory-text | 2026-11-15 | Proposed rule, state agency publication, not quoted in this version |
| `guidance-ny-dol-proposed-12-nycrr-194-2_2026-11-15.txt` | same, text derived from the PDF | 2026-11-15 | Proposed rule, state agency publication, not quoted in this version |
| `guidance-wa-lni-es-e-2-job-posting-requirements_2026-11-15.pdf` | https://lni.wa.gov/workers-rights/_docs/ES.E.2.pdf | 2026-11-15 | State agency guidance, not quoted in this version |
| `guidance-wa-lni-es-e-2-job-posting-requirements_2026-11-15.txt` | same, text derived from the PDF | 2026-11-15 | State agency guidance, not quoted in this version |

### Fonts and assets

None. The pages use the fonts already on your computer (a system sans and a system serif), and hold no images, icons or font files. The skeleton drawing on the root page is HTML and CSS.

## How Kiro built this

Everything Kiro did is in `.kiro/`:

- `.kiro/specs/`: one folder per spec, each with requirements in EARS form, a design and a task list; each rule pack has its own Pack_Spec.
- `.kiro/hooks/`: the hooks that guard the evidence log, log finished tasks and run the pack-to-spec and source checks on save.
- `.kiro/steering/`: the product, legal, copy, testing, design and AWS rules every change follows.
- `.kiro/agents/`: the clause-auditor custom agent, which checks clause text, verdict names and citations; its report is in `docs/agent-runs/`.
- `.kiro/EVIDENCE.md`: the append-only, hash-chained log of finished tasks and failing property runs, written only by `scripts/evidence.mjs`.

Everything up to spec 03 task 14 was built in the Kiro IDE, from Nov 15 to Dec 2, 2026. Spec 03 tasks 15 and 16 were run from the Kiro CLI 3.8.1 on Dec 2 and 3, 2026, in commits 85b0e11 to efebc37. The wrap-up checks of Dec 3, 2026 and spec 03 task 17 (revision 4: the "i" buttons, the guide, the principle checks and the judge audit, commits 8c5b46f to 0d84ce3) were also run from the Kiro CLI, as were spec 03 task 18 (revision 5: light first with "Night reading", the checklist, the next steps, the results order and the print button, commits 228769a to 405b4d2) and the freeze passes of Dec 3, 2026.

Hooks in the Kiro CLI runs:

- Fired on its own: `evidence-guard` (PreToolUse). On Dec 3 it blocked 2 shell commands of the agent that named the evidence log, and 1 more in each of the 2 freeze passes.
- Run by hand: `evidence-task-completed` (PostTaskExec). The Kiro CLI has no spec task runner, so after each box was ticked its command, `node scripts/evidence.mjs tasks --via hook`, was run by hand. The 27 task entries from 15.1 to 18 say `via: hook` for that reason, and each task note says the command was run by hand.
- Run by hand: `pack-spec-check-on-save` and `repo-check-on-source-save` (PostFileSave). They showed no sign of running when a matched file was saved, so `npm run check:pack-spec` and `npm run check:repo` were run by hand. The CI workflow runs both with the full suite on every push.

The clause-auditor agent, `.kiro/agents/clause-auditor.json`, is read only. It was run with `kiro-cli chat --agent clause-auditor --no-interactive --v3`; without `--v3` the CLI does not load it. Its reports:

- `docs/agent-runs/clause-auditor-2026-12-02.md`: the clause audit of the 3 Pack_Specs, verdict names and citations, with 2 findings and what was done about each.
- `docs/agent-runs/write-up-check-2026-12-03.md`: a check of the Devpost write-up's claims and numbers against this repository.
- `docs/agent-runs/clause-auditor-2026-12-03.md`: the clause audit run again, with a fourth check over every "i" text and the guide.
- `docs/agent-runs/judge-audit-2026-12-03.md`: a score of the live site, this README and `.kiro/` against the 5 judging criteria and the submission rules, with what was fixed and what was not.

Property-based testing: every correctness property in the specs is a fast-check property, run against generated rule packs and documents and against every shipped pack. Spec 03 alone has 22 (P1 to P22). When a property fails, the Vitest reporter logs it to the evidence log by itself, so the failures that shaped the code are on record.

## Licence

Apache-2.0.
