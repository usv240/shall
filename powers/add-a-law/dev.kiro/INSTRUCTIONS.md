# Add a law

This power adds one law to a Shall skeleton as a rule pack. A rule pack turns each clause of the law into one EARS requirement, one check and one test. The pages then show each clause the document may not meet, with the clause quoted word for word and the passage of the document the result rests on.

## What it covers

- Getting the clause text once from its official source, and saving it with its SHA-256 so it can never be retyped from memory.
- Writing the Pack_Spec: one requirement per clause, the clause in a block quote, and a `[clause:<id>]` tag on every acceptance criterion.
- Writing the pack module and its extraction plan, then the pack's tests, then registering it in the App.
- The legal honesty rules a pack must meet. They are in `dev.kiro/steering/legal-honesty-for-packs.md`.

## Tools

The `shall` MCP server starts with `node skeleton/mcp/server.ts` in the repository root. Use it while you work:

- `list_packs` to see the packs and clause ids already registered;
- `quote_clause` to check a clause is word for word in its saved source (`verbatimInSource: true`);
- `check_document` to run the new pack on a test posting or price list, exactly as the page does.

## Where to start

Ask to add a law, for example "Add New York Labor Law 194-b to the pay-range app". The `add-a-law` skill walks through the 7 steps. Do not skip a step, and stop if a source cannot be fetched.
