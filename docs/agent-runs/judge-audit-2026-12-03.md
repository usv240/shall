# Judge audit, Dec 3, 2026

- What was read: `C:/Hackathons/Kiroween 2026/Rules.md` (the Devpost overview, the official rules and the judging criteria; read only, not changed), the live site at https://usv240.github.io/shall/ and both apps, `README.md`, and every file in `.kiro/`.
- When: Dec 3, 2026, from the Kiro CLI, during spec 03 task 17.4, at commit ab505f2 (after tasks 17.1 to 17.3).
- How the live site was checked: the opt-in live check (`npm run test:live`, 3 of 3 pass: each page loads with no console error, asks no other origin, and the sample check gives its results), and the local browser checks of the same build (`npx playwright test`, 63 of 63).
- How it was scored: each criterion as its question in the rules is written, out of 5, as a judge who has never heard of the project would score it from the live site and the README. A score is an estimate, not a promise.
- Category: Skeleton Crew. The rules ask for "a skeleton code template lean enough to be clear but flexible enough to support various use cases" and "two distinct applications from your foundation".

## Potential Impact

Score: 4 out of 5.

Reason: the problem is real and the audience is named: a grieving family handed a funeral home's general price list, and a job seeker reading a posting. Both laws are real (16 CFR Part 453; Cal. Lab. Code 432.3 and RCW 49.58.110), each card quotes the law with its citation and retrieval date, and nothing leaves the page. With the "New here?" guide and the "i" buttons, a first-time visitor can use it without help. What holds it below 5: this version reads pasted text only, so a person with a paper price list or a PDF must type or copy it first, and the pre-filled request or complaint (deeds) is not built yet. The README says both are deferred.

## Technological Implementation

Score: 4.5 out of 5.

Reason: the use of Kiro is deep and on record. 6 specs in `.kiro/specs/`, each rule pack with its own Pack_Spec in EARS form that quotes its clause word for word; 6 steering files, of which `legal.md` and `copy.md` bind every word on screen; 4 hooks (an evidence-log guard that fires in the CLI, a task logger, and 2 checks on save); a read-only custom agent, the clause auditor, run 3 times with reports in `docs/agent-runs/`; 19 fast-check properties in spec 03 alone, run against generated and shipped packs; and a hash-chained evidence log of 179 entries. The work moved from the Kiro IDE to the Kiro CLI, and the README says what differed (the PostTaskExec and PostFileSave hooks did not fire in the CLI, so their commands were run by hand). What holds it below 5: no MCP server or Kiro power appears in the repository, and the rules ask about both in the write-up.

## Design

Score: 4 out of 5.

Reason: it is a complete product, not a proof of concept: a root page that explains the idea with real clauses, two apps with a sample, a headline count, cards that lead with plain words, the document beside its verdicts with numbered links both ways, a light and a dark theme, and help in context on every term. The design doc has a table of each usability and accessibility principle and the test that checks it (Nielsen's heuristics, WCAG 2.2 AA target size, focus not obscured, contrast and reflow, one primary action, plain results first), and the browser checks find no axe violation of any impact. What holds it below 5: it is plain by choice (calm for grieving users), so a judge looking for a "Kiroween" look will find none; and the many "i" buttons add Tab stops, about 10 per card.

## Innovation

Score: 4 out of 5.

Reason: the core idea is new and fits Kiro closely: a law already reads as requirements ("a funeral provider shall ..."), so each clause becomes one EARS requirement with its citation, then one check and one test. The skeleton is shown working for two unrelated laws, and adding a law is one spec and one module. The four verdicts, with "possible violation" allowed only with its proof, are a careful answer to the risk of an app that accuses a business. What holds it below 5: checking documents against rules is known in compliance software; the novelty is in the spec-to-law mapping and the honesty rules, which a judge must read the README to see.

## Presentation

Score: 3 out of 5.

Reason: the README is clear for a judge: "Judges: try it" comes first with the 3 live addresses, the 2 presses to make and what each verdict means, then the skeleton, the two apps, how to run it, the third-party material and how Kiro built it. The live site now explains itself with the guide and the "i" buttons. What holds it at 3: the demo video is not in the repository or linked from it, and the rules say judges may judge on the video and the text description alone. The Devpost text lives outside this repository (`C:/Hackathons/Kiroween 2026/submission/shall.md`) and was not scored here beyond the Dec 3 write-up check.

## Submission requirements

| Requirement (Rules.md) | State | Where |
|---|---|---|
| A working app built with Kiro | Met | https://usv240.github.io/shall/, live check 3 of 3 |
| URL to the working apps, no login needed | Met | README "Judges: try it"; no login |
| Text description of features | Outside this repository | Devpost form; the README covers the same ground |
| Demo video under 3 minutes, public on YouTube, no third-party trademarks or music | Not in this repository | The entrant records and links it; see "Not fixed" |
| Public GitHub repository with all source, assets and instructions | Met | https://github.com/usv240/shall, public; README "Run, test and build" |
| Open source licence, detected in the About section | Met | `LICENSE`, Apache-2.0; `gh repo view` shows "Apache License 2.0" |
| `/.kiro` at the root, not in `.gitignore` | Met | `.kiro/` with specs, hooks, steering and agents; the last 2 lines of `.gitignore` keep `.kiro/` and everything in it tracked |
| Category named | Outside this repository | Devpost form; the README and topics say Skeleton Crew |
| Skeleton Crew: 2 separate folders for the 2 apps | Met | `apps/funeral/` and `apps/pay-range/` |
| New project, built in the submission period; pre-existing work disclosed | Met | README "Third-party material and pre-existing work": all code from Nov 15, 2026 |
| Third-party SDKs, APIs and data used under their terms | Met | README lists each package with its licence and each legal source with its status |
| Write-up on how Kiro was used (IDE or CLI, agents, hooks, specs, steering, MCP, PBT, powers) | Partly in the README | README "How Kiro built this" covers IDE and CLI, the custom agent, hooks, specs, steering and property tests; MCP and powers are not covered |

## Where a judge could take points off

1. No demo video linked from the README or the repository (Presentation).
2. The write-up does not say whether MCP or Kiro powers were used (Technological Implementation).
3. Only pasted text works; no PDF, photo or web address yet (Potential Impact).
4. No pre-filled request or complaint yet, which the product idea promises (Potential Impact, Innovation).
5. Before this round, a first-time visitor met words such as "Pass", "Text retrieved", "Source file", "Pack_Spec" and "Check engine" with nothing to explain them (Design).
6. Before this round, the README's first paragraph and `.kiro/steering/product.md` said the document "may break" a clause, and `docs/brief.md` said "every clause it breaks", close to the words `legal.md` forbids about a document (Design, and the honesty rules).
7. Before this round, the footer links were 21 px tall, under the 24 px of WCAG 2.2, 2.5.8 (Design).
8. Before this round, the "possible violation" help text used the "X, not Y" pattern that `copy.md` avoids, and the guide promised proof on every card, which a "needs human review" card does not have (found by the clause auditor).
9. The two PostFileSave hooks and the PostTaskExec hook did not fire in the Kiro CLI, so their commands were run by hand; a judge may count that against hook use (Technological Implementation).
10. Each card has about 10 "i" buttons, so a keyboard user tabs through many more stops (Design).
11. The plain look carries no Halloween theme; Skeleton Crew does not ask for one, but some judges may expect it (Design).

## Fixed in this round

- Point 5: an "i" button next to every term, label, verdict name, figure, badge, section heading and control on the root page and both apps, one component (`skeleton/browser/info.ts`), with texts of 1 or 2 sentences under 30 words in `skeleton/browser/shell-text.ts` and each App_Config. A "New here?" guide of 3 steps above the main action, which closes for the tab with nothing moving (spec 03 tasks 17.1 and 17.2).
- Point 6: the README, `product.md` and `brief.md` now say "may not meet".
- Point 7: links on their own line are at least 24 px tall, and a browser check keeps every target at 24 by 24 px or more (task 17.3).
- Point 8: the "possible violation" help text now says what the card holds: "The text may not meet this rule. The card quotes the clause and its citation, and shows the exact words or the missing item." The guide step now says "each card gives a verdict and the reason for it."
- Point 2, in part: the README now has a line on property-based testing and lists the new agent reports. The MCP and powers part is left, see below.
- The README "Judges: try it" now names the guide and the "i" buttons, and says what the one stored flag is.
- The principles table in the design, with a test that fails if a named test is missing (R43.1).

## Not fixed

- Point 1, the demo video: it is the entrant's to record and link. The rules ask for it under 3 minutes, on YouTube, public, showing the apps working, with no third-party music or trademarks. Suggested: show the root page, the guide, an "i" button, "Use the sample", "Check", the headline and one card with its quoted clause.
- Point 2, MCP and powers: this run cannot tell from the repository whether they were used, and the write-up must not claim what did not happen. The entrant should say plainly in the Devpost write-up which were used, or that none were.
- Points 3 and 4: PDF, photo and web address intake, and deeds, are spec 02 tasks 14 to 38 and a later deeds spec. They need the server, Amazon Textract and Amazon Bedrock, which this version leaves out on purpose, and they would add network requests, which this round's conditions forbid.
- Point 9: the hooks are Kiro IDE features that the Kiro CLI did not run; the README already says so and which ones fired.
- Point 10: fewer buttons would break the request to put one next to every term. Each button is a real button with its own name, so a screen reader user can skip by heading or landmark.
- Point 11: a Halloween look would go against `design-system.md` ("Calm and readable over clever") and the grieving users the funeral app serves.
