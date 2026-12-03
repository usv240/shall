---
name: add-a-law
description: Add one law to a Shall skeleton as a new rule pack inside an existing App, from its official source to a registered, tested pack. Use when asked to add a law, a statute, a regulation or a clause to Shall.
---

# Add a law

Work in the repository root. Read `.kiro/steering/legal.md`, `copy.md` and `testing.md` first, and `dev.kiro/steering/legal-honesty-for-packs.md` of this power. Do the steps in order. Each step ends with a check; do not start the next step until it passes.

## Step 1: Get the clause text once, from its official source

- Find the official source: the eCFR API for federal regulations, the state legislature's own site for a statute, the agency's own site for guidance.
- First look in `docs/sources/` and `docs/sources.md`. If the file is already saved and listed, do not fetch it again. Run `node powers/add-a-law/skills/add-a-law/scripts/source-hash.mjs docs/sources/<file>` and check that its hash equals the one listed.
- If it is not saved, fetch it once. Save the raw file, and a `.txt` beside it that starts with these header lines, then a line of dashes, then the text with no word changed:

```
Title: <the law's title>
Source URL: <the address you fetched>
Retrieved: <YYYY-MM-DD>
Method: <the tool you used, and the HTTP status>
Notes: <any whitespace you changed, or "None">
```

- Name the file `<jurisdiction>-<code>-<section>_<YYYY-MM-DD>.txt`. Name guidance `guidance-<...>`.
- Check: the script prints the header as complete and one `sha256sum` line.

## Step 2: List it in docs/sources.md

- Add a row to the "Laws fetched" or "Guidance fetched" table, with the URL and method.
- Add the line the script printed to the `sha256` block. Keep the block sorted by path.
- Check: `npm run check:repo` passes.

## Step 3: Write the Pack_Spec

Create `.kiro/specs/<NN>-<app>-<short>-pack/requirements.md`. Copy the shape of an existing Pack_Spec in `.kiro/specs/`. For each clause the pack relies on:

- one `### Requirement <n>: <title>` with a user story;
- the clause in a block quote (`> `), copied character for character from the `.txt` file, curly quotes and section signs included;
- `#### Acceptance Criteria`, each a numbered EARS sentence (WHEN ... THE ... SHALL ..., IF ... THEN ... SHALL ...) that ends with `[clause:<id>]` for every clause it rests on.

Clause ids are lower case, with dots and dashes only, for example `ny-lab-194-b-1-a-i`.

Write one criterion per verdict the check can give, and say why for each needs human review. Say in the introduction which cases the text alone cannot settle.

- Check: call `quote_clause` after step 4 for each id; every one must say `verbatimInSource: true`.

## Step 4: Write the pack module and its extraction plan

Under `apps/<app>/packs/<pack-id>/`:

- `index.ts`: the `RulePack` with `id`, `name`, `jurisdiction`, `version`, `specPath`, `clauses` (each with `kind`, `citation`, `quotedText` equal to the block quote, `retrievalDate`, `sourcePath`, `sourceUrl`), `fields`, `checks` and `remedies`. See `references/pack-template.md`.
- `extraction-plan.ts`: one rule per field (`statement`, `label_line`, `pay_range` or `search_only`). The extractor never guesses: a field it cannot settle is unsure, and the check must answer needs human review for it.
- Reuse shared helpers of the App (for example `apps/pay-range/packs/scope.ts`) only when their rows match the new law's scope exactly. If the new law reaches further, write its own rows.
- Check: `npm run check:pack-spec` passes, and `npm run typecheck` passes.

## Step 5: Write the pack's tests

Create `apps/<app>/test/<pack-id>.test.ts`, test first. Read clause text from `docs/sources/` in the test, never retype it. Cover:

- every acceptance criterion, with its `R<n>.<m>:` id in the test title;
- for each check: a document that passes, and one for each other verdict it can give;
- one fast-check property for the rule that matters most, titled `P<n> (<pack-id>):`.

- Check: run only that file with `npx vitest --run apps/<app>/test/<pack-id>.test.ts --maxWorkers=1`. It fails before step 4 and passes after.

## Step 6: Register the pack

- Add it to `apps/<app>/packs/index.ts`, both to `packs` and to `shipped`, in display order.
- Update the App's own text that names its laws, and its "It does not check" list, in `apps/<app>/src/config.ts`.
- Check: call `check_document` on the App's sample and on a document of your own, and read every card.

## Step 7: Run the shared checks

- `npm run check:repo`, `npm run check:pack-spec`, `npm run typecheck`, and the App's test folder.
- The shared skeleton properties run on every registered pack by themselves. Report any that fail; never weaken a shared test to make a pack pass.
- Report what you did as a list of files, the checks you ran and their result, and any case you could not settle.
