# Run record: Kiro cloud session with --repo, a first-time judge on a fresh clone

Dec 3, 2026. Kiro CLI 3.8.1 on Windows, after GitHub was connected to Kiro. Command: `kiro-cli chat --cloud --repo usv240/shall`, with a prompt asking for a review of a fresh clone as a first-time judge. Session 56e75ee1-d39a-4eaf-bdf5-bc18b1b730ea. The CLI printed "Sandbox is on. Current network mode: allow all. Outbound network access is open." and "1 MCP server in ~/.kiro/settings/mcp.json not used: a cloud session uses its cloud config instead". The session cloned the repository through its GitHub connection, then got HTTP 403 from the sandbox proxy for the live site and for the npm registry. Those 403s come from the sandbox, not from the project; from the development computer the live site answered as usual.

## What changed after this report

- README, "Judges: try it": says the addresses need only a browser, and a new part "If the live pages do not load, or you want to run it" gives Node.js 24, `npm install`, `npm run build`, `npm run serve` and the local address, plus a one-line MCP call with Node.js alone (points 1, 2, 3 and 5).
- README: the claims "no network request" and "no cookies" now say how to check them (the Content-Security-Policy meta tag and `npm run test:browser`) (section 2).
- README: the MCP server and the power's `mcp.json` use a path relative to the repository root, and the README now says to start from the root (point 6). The configs were not changed.
- README: the Kiro CLI install page and version 3.8.1 next to the power install command (point 7).
- README: `npx playwright install chromium` and `npm run test:live` are in the command block, in order, and `test:live` says it needs network access (point 9).
- `docs/brief.md` is marked as background, and its 2008 inspection figure is marked as having no saved source (point 8). "Shipped for Dec 4, 2026" is no longer in the README.
- Not changed: the network failures (sandbox), a committed sample-output file (point 4: the README states each sample's verdict counts) and a move of README sections into `docs/` (point 10).

## The session's final report, as written
### Kiroween 2026 judge report for Shall

I could not open the live site or run the README's local commands in this sandbox. The live URLs and the npm registry both returned 403. The review is therefore partial, and I say below what I did and did not verify.

Environment: Node v22.23.4, npm 11.4.2, no browser, no `kiro-cli`. I changed nothing in the repository.

### 1. "Judges: try it"

The section lists only three URLs and a click path. It lists no commands.

| Step | Result |
|---|---|
| Open `https://usv240.github.io/shall/` | **Failed.** `web_fetch` returned `Error: Failed to fetch URL: HTTP 403: Forbidden`. `curl` returned `curl: (7) CONNECT tunnel failed, response 403`. |
| Open `.../funeral/` and `.../pay-range/` | **Failed.** Same 403 for both. |
| "Use the sample", then the check button | **Not run in a browser.** I ran the same Check_Engine through the MCP server on each app's `sampleDocument`. The funeral sample returned "1 possible violation, 3 pass". The pay-range sample returned "1 possible violation, 1 needs human review, 1 pass, 1 not applicable". Both match the README. |

I also ran the "Run, test and build" commands, which sit outside the Judges section:

- **`npm install` failed.**
  - Output: `npm warn EBADENGINE Unsupported engine { required: { node: '>=24' }, current: { node: 'v22.23.4' } }`.
  - Then: `npm error code E403 ... 403 Forbidden - GET https://registry.npmjs.org/why-is-node-running`.
  - The 403 is a sandbox network block. `npm view esbuild version` fails the same way.
- **Every later command depends on that install.** I did not run `vitest`, `typecheck`, `build`, `serve` or `test:browser`.

Points that were unclear or needed knowledge the README doesn't give:

- The section says "nothing to install", but the commands that exist are in a different section, far below. A judge who wants to run something has to find them.
- "Node.js 24 or later" is stated only in the "Run, test and build" section. My default sandbox has Node 22 and npm only warns about it. `package.json` has an `engines` field of `>=24`.
- There is no stated fallback if GitHub Pages is unreachable. In my sandbox it was not.
- `npx playwright install chromium` appears at the end of a long paragraph, not before the `npm run test:browser` line it belongs to.
- The README does not list the `test:live` command in the code block.

### 2. Claims in the live page and the README's first screen

I could not read the live page, so I checked the README's first screen and the sources it cites. I did not check the rendered "i" explanations, the start page text, or the figures shown on the cards.

- **Sources backing the clauses.** Every file in `docs/sources/` has its SHA-256 listed in `docs/sources.md`. The clause quotes returned by the engine name their source file and retrieval date, and these match.
- **Sample verdict counts.** These match, as shown above.
- **Statistics in `docs/brief.md`, not in the README first screen.** They are "26% gave no price information after hours", "33% quoted packages without itemized prices" and "26 of 104 homes". The first two cite an FTC press release URL. The "26 of 104" in-person inspection figure has no URL next to it. These statistics are not saved in `docs/sources/`, and the README says clause text comes only from that folder.
- **First-screen claims with no cited source:**
  - "Nothing you paste leaves the page" and "no cookies" can only be checked by reading the CSP and running `test:browser`. I could not do that here.
  - "Shipped for Dec 4, 2026" is a date claim. No source backs it.
- **Counts quoted in the README.** The "15 wrong verdicts in 29 documents" claim is in the README. The backing run record is `docs/agent-runs/opposing-counsel-2026-12-03.md`. I did not open it, so I can't confirm it.

### 3. Kiro power and MCP server

- **MCP server: worked as documented, from a clean clone with no `npm install`.**
  - I ran `node skeleton/mcp/server.ts` under Node 22.
  - It printed `shall mcp: 2 apps, 4 packs, 13 clauses` to stderr.
  - `initialize` returned `serverInfo: {name: "shall", version: "1.0.0"}`.
  - `tools/list` showed the three tools `list_packs`, `check_document` and `quote_clause`.
  - `list_packs` and `check_document` returned the clause text, citations and source file names the README promises.
  - Run from the repository root, it works. The documented `args` are `skeleton/mcp/server.ts`, a relative path, so it fails from any other working directory. The README doesn't say this.
- **`.kiro/settings/mcp.json`** configures the server as `shall` with the three tools auto-approved. This matches the README.
- **Power `powers/add-a-law`: not installed.**
  - `kiro-cli` is not installed here (`which: no kiro-cli`).
  - The README gives `kiro-cli powers install ./powers/add-a-law` but no link to install the CLI or the minimum CLI version.
  - I only inspected `plugin.json` and `mcp.json`, and they look well formed.
- **Power MCP config mismatch.** The power's `mcp.json` also uses the relative path `skeleton/mcp/server.ts`. Once the power is installed, that path will not resolve unless the user's current directory is the Shall repository.

### What worked

- The sample verdict counts, the clause quoting with citations, source hashes and retrieval dates.
- The stdio MCP server, with no dependencies installed.
- The README is detailed about what each verdict means and about what is deferred.

### Ten fixes that would most help a first-time judge

1. **Put the commands in the Judges section.** Add a "No browser or Pages blocked?" block: `node -v`, `npm install`, `npm run build`, `npm run serve`, then open `http://127.0.0.1:4173/`.
2. **State the Node requirement up front.** Say "Node 24 or later" in the Judges section, and make the failure obvious (an `engines.strict` setting, or a one-line check script) so it is not just an npm warning.
3. **Say what to expect if the live URL does not load.** Add a fallback such as "build locally" and a static screenshot or `docs/` copy of the sample result, so the check can be seen without GitHub Pages.
4. **Commit a sample-run record.** Put the exact output of the two samples in a file, such as `docs/sample-output.md`. It would let a judge compare without running anything.
5. **Add a no-install MCP quick start.** Give a one-line example of `node skeleton/mcp/server.ts` and a sample JSON-RPC call. I used one to test it, and the README has none.
6. **Make the MCP path independent of the working directory.** Use an absolute or repository-root-relative path, or a `cwd` field, in `.kiro/settings/mcp.json` and `powers/add-a-law/mcp.json`.
7. **Say how to install `kiro-cli`.** Give the install link and the version used (3.8.1), and show the expected output of `kiro-cli powers install ./powers/add-a-law`.
8. **Source the statistics.** Add the FTC "26 of 104 homes" figure to `docs/sources/` with a hash. Alternatively, mark `docs/brief.md` as background, not as a source Shall relies on. Also cite where "Dec 4, 2026" comes from.
9. **Move `npx playwright install chromium` before `npm run test:browser`.** Put it in the command block. Also list `npm run test:live` in that block and note that it needs network access.
10. **Shorten the README for first reading.** Put a three-line summary, a link to the live site and the Judges section at the top. Move "Third-party material" and "How Kiro built this" into `docs/` and link to them.

I did not run the unit tests, type check, build or browser tests, so I can't say whether they pass.
