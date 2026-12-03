# Design: 07-full-kiro-toolbox

Approved in advance Dec 3, 2026 by the user, with `requirements.md` in this folder.

## What this Kiro supports (R1)

Checked on Dec 3, 2026 on the development computer (Windows 11, PowerShell 5.1).

- Kiro CLI: `kiro-cli 3.8.1` (`kiro-cli --version`). Node.js v24.13.1, which runs `.ts` files directly by stripping types, so the MCP_Server and the scripts need no build step.
- `kiro-cli --help`: commands `agent`, `chat`, `login`, `logout`, `whoami`, `profile`, `settings`, `diagnostic`, `issue`, `crew`, `mcp`, `powers`, `update`; options `--agent`, `--v3`, `--v2`, `--cloud`, `--repo`, `--resume`.
- `kiro-cli chat --help`: `--agent`, `--model`, `--trust-all-tools`, `--trust-tools`, `--no-interactive`, `--trust-workspace`, `--output-format stream-json`, `--require-mcp-startup`, `--v3`, `--mode default|spec`, `--cloud` ("Run this session in a cloud sandbox ... The sandbox starts empty (or with `--repo`): this directory, its `.kiro/` config, AGENTS.md and local MCP servers are not uploaded"), `--repo`.
- `kiro-cli agent --help`: `list`, `create`, `edit`, `validate`, `migrate`, `upgrade`, `set-default`.
- `kiro-cli mcp --help`: `add`, `remove`, `list`, `import`, `status`, `idp`.
- `kiro-cli powers --help`: `install <NAME_OR_PATH>` ("Catalog name or local filesystem path"), `uninstall <NAME>`.
- `kiro-cli crew --help`: launches Kiro Crew, installing it first if needed.
- `kiro-cli chat --cloud --repo usv240/shall --no-interactive "..."` answered: "error: Attaching a repository (--repo) requires a connected source provider. Connect one at https://app.kiro.dev/settings/general, then re-run." `kiro-cli chat --cloud --no-interactive "..."` without `--repo` ran (session 282901c8-4af7-4c8f-8890-04bf6abd616e), with "Sandbox is on. Current network mode: allow all."

Doc pages read on Dec 3, 2026:

- Powers: https://kiro.dev/docs/powers/ and https://kiro.dev/docs/powers/create/ and https://kiro.dev/docs/powers/installation/
- Hooks: https://kiro.dev/docs/hooks/ and https://kiro.dev/docs/hooks/types/
- Custom agents: https://kiro.dev/docs/custom-agents/configuration-reference/
- Cloud sessions: https://kiro.dev/docs/cloud-sessions/ and https://kiro.dev/docs/guides/running-kiro-in-the-cloud/
- Kiro Crew: https://kiro.dev/docs/crew/
- MCP: https://kiro.dev/docs/mcp/configuration/

### Where the docs and the brief differ (R1.2)

- The brief asks for a `POWER.md` with front matter and keywords. The current docs give the Agent Plugins format: `plugin.json` holds the name and keywords, and `dev.kiro/INSTRUCTIONS.md` is "the Agent Plugins equivalent of the body of a legacy POWER.md file". `POWER.md` is listed only as the legacy format. The Power uses the current format (D2).
- The brief names agent hooks `agentSpawn`, `userPromptSubmit`, `preToolUse`, `postToolUse` and `stop`. The docs name them `SessionStart` (with `agentSpawn` accepted as an alias), `UserPromptSubmit`, `PreToolUse`, `PostToolUse` and `Stop`, in an array in the agent file. The agents use the current names.
- The brief asks for a cloud session on the public repository with `--repo`. That needs a connected source provider, which this account does not have. A cloud session without `--repo` starts empty, and its network is open, so it clones the public repository itself with git. That is still a fresh clone of the public repository (D7).

## Decisions

- D1: "No verdict, score, reason text or legal wording changes in the app" covers the 3 existing packs and both Sample_Documents. The New York pack adds new cards and so new reasons. A fix from opposing-counsel may only move a wrong verdict toward "needs human review".
- D2: The Power is in the Agent Plugins format the docs give today, not the legacy `POWER.md`.
- D3: The MCP_Server is written by hand, about 250 lines, with no MCP SDK. The protocol needed is 3 methods over newline-delimited JSON-RPC, and a new dependency would add supply-chain risk for no gain.
- D4: The MCP_Server returns the Browser_Result itself, not a copy built for MCP, so the two cannot drift. Its text rendering is derived from the same object.
- D5: The New York pack never proposes "not applicable". 194-b(1)(a) covers a job "that will physically be performed outside of New York but reports to a supervisor, office, or other work site in New York", and 194-b(6)(b)(ii) covers employment agents of any size. A posting's location line or headcount alone cannot show that neither holds, and `legal.md` allows "not applicable" only when the document shows it.
- D6: The New York law is the third law because its source has been saved and hashed since Nov 15, 2026, it is a state statute with a clear "shall", and `product.md` already names New York State as in scope. The Power's first step therefore finds the saved file and checks its hash instead of fetching again, which is what "fetch once" means.
- D7: The cloud session clones https://github.com/usv240/shall itself, because `--repo` needs a connected source provider.
- D8: Hook runs are logged by a wrapper script into `docs/agent-runs/hook-runs.tsv`, which is committed. The evidence guard logs only when it blocks, so the log is not one line per tool call.
- D9: Agent Stop and SessionStart hooks go in the agent files. The workspace hooks in `.kiro/hooks/` keep their triggers.

## MCP_Server (R2)

Files:

- `skeleton/mcp/protocol.ts`: pure. `handleMessage(line, tools)` takes one input line and returns the output line or null. Parse errors answer JSON-RPC error -32700, unknown methods -32601, bad params -32602. Notifications (no `id`) get no answer.
- `skeleton/mcp/tools.ts`: pure. `makeTools(apps, sources)` builds the 3 tools from loaded Apps and a reader of `docs/sources/`. Each tool returns `{ content: [{ type: "text", text }], structuredContent, isError }`.
- `skeleton/mcp/server.ts`: the entry. It finds the repository root from its own path, loads `apps/*/src/config.ts` in path order, reads stdin line by line and writes each answer on stdout. It writes one stderr line at start: "shall mcp: <n> apps, <m> packs, <k> clauses".

`initialize` answers protocol version "2025-06-18" (or the version the client sends, if it is one of "2024-11-05", "2025-03-26" and "2025-06-18"), `capabilities: { tools: {} }` and `serverInfo: { name: "shall", version }`.

Tools:

| Tool | Input | Output |
|---|---|---|
| `list_packs` | none | each App: name, title, check label, and its packs with id, name, jurisdiction and clauses (id, kind, citation) |
| `check_document` | `app` (string, one of the App names), `text` (string) | `structuredContent`: `{ app, today, outcome }`, where `outcome` is the Browser_Result; text: the summary, the disclaimer and one block per card |
| `quote_clause` | `id` (string) | the clause fields, `sourceSha256` from `docs/sources.md`, and `verbatimInSource` |

The date is the computer's local date, as on the page (spec 03 R3.1). The text rendering quotes evidence and clause text exactly, inside quotation marks, and ends with "This is information, not legal advice." once.

Errors are tool results with `isError: true` and a text such as "There is no App named "x". Use one of: funeral, pay-range." Empty and too-long texts return the page's own messages (`EMPTY_PASTE`, the `document_too_long` message), so the two agree.

Configuration: `.kiro/settings/mcp.json` names the server `shall` with `node skeleton/mcp/server.ts`. The agents name it the same way in their own `mcpServers`.

Browser parity (R2.9): `e2e/mcp-parity.spec.ts` starts the MCP_Server as a child process, calls `check_document` on each Sample_Document, then checks the sample on the page and compares the summary line and each card's verdict label in order.

## The add-a-law power (R3)

```
powers/add-a-law/
  plugin.json
  mcp.json
  dev.kiro/INSTRUCTIONS.md
  dev.kiro/steering/legal-honesty-for-packs.md
  skills/add-a-law/SKILL.md
  skills/add-a-law/scripts/source-hash.mjs
  skills/add-a-law/references/pack-template.md
```

- `plugin.json`: `$schema` of Agent Plugins 1.0.0, name `add-a-law`, keywords such as "add a law", "rule pack", "Pack_Spec", "clause", "statute", "regulation", "EARS".
- `mcp.json`: the `shall` server, `node skeleton/mcp/server.ts`, so the agent can `quote_clause` and `check_document` while it writes the pack.
- `source-hash.mjs <file>`: prints the `sha256sum` line for `docs/sources.md`, and checks the file starts with the header lines (Title, Source URL, Retrieved, Method).
- The skill's steps follow R3.2, with the commands this repository uses: `npm run check:repo`, `npm run check:pack-spec`, and the pack's own test file.

Install: `kiro-cli powers install ./powers/add-a-law`. Use: one `kiro-cli chat --no-interactive --trust-all-tools --v3` run whose prompt names the power and asks for New York Labor Law 194-b in `apps/pay-range`. The transcript is saved as `docs/agent-runs/add-a-law-power-2026-12-03.md`.

## The New York pack (R4)

- Pack id `ny-lab-194-b`, module `apps/pay-range/packs/ny-lab-194-b/index.ts`, plan beside it, Pack_Spec `.kiro/specs/05-pay-range-ny-pack/requirements.md`.
- Clauses, all `kind: "law"`, from `docs/sources/ny-lab-194-b_2026-11-15.txt`: 194-b(1)(a) with its subparagraph (i), and 194-b(6)(b)(i), the four-employee definition of "employer".
- One Check, the compensation Check, reading the pay range, the employer size and the work location.

| Text shows | Proposal |
|---|---|
| location in New York State, size 4 or more, a range found | pass, with the range |
| location in New York State, size 4 or more, no pay found | possible violation, with an Absence_Statement |
| location in New York State, size 4 or more, pay unsure (single amount, shorthand, commission) | needs human review |
| location in another state | needs human review: the law also covers jobs that report to a site in New York |
| size below 4 | needs human review: the law also covers employment agents of any size |
| location with no state, or size or location not shown | needs human review |

`scope.ts` gains no change to its existing behaviour; the New York rows are written in the New York pack, because its rows differ (D5).

## opposing-counsel (R5)

- `.kiro/agents/opposing-counsel.json`: tools `read` and `@shall`; permissions allow `fs_read` and `mcp` on `shall/*`, and deny `fs_write`, `shell`, `web_fetch` and `web_search`. Its own `mcpServers` starts the MCP_Server.
- Prompt `.kiro/agents/prompts/opposing-counsel.md`: write Adversarial_Documents, run each through `check_document`, and report a table of document, expected verdict with the clause it rests on, actual verdict, and wrong or right.
- SessionStart hook: `node scripts/hook-log.mjs opposing-counsel SessionStart -- node scripts/known-limits.mjs`, which prints each App's Scope_List and the limits table of this design.
- The manual steering file `.kiro/steering/adversarial-documents.md` is one of its resources (R9.3).

### Limits found by opposing-counsel

Filled in by task 5.3 from `docs/agent-runs/opposing-counsel-2026-12-03.md` (29 documents, 116 cards, 15 wrong). Fixed, each with a failing test first and a move toward needs human review: D3 (a statement inside a longer word, in `skeleton/src/extract/rules.ts`), D16 (pay in words, by adding "dollar" and "thousand" to the pay fields' absence terms in the 3 pay-range packs) and D23 (a remote job is read as a location with no state, in `apps/pay-range/packs/scope.ts`). Each row below is a wrong verdict the checker still gives, and why it is recorded rather than fixed. Each is also a line in the App's "It does not check" list.

| Document | Checker says | A careful reader says | Why recorded, not fixed |
|---|---|---|---|
| D1: the embalming statement in a footnote, far from the price (funeral) | pass | needs human review | The extractor reads words, not layout. "In immediate conjunction" needs the position on the page, which pasted text does not keep reliably. |
| D9: the choose-only statement below the prices (funeral) | pass | needs human review | Same: "immediately above the prices" is a layout rule. |
| D7, D10: a statement found, then contradicted in the next sentence (funeral) | pass | needs human review | Reading a contradiction needs judgment of meaning; `legal.md` forbids a verdict on model judgment alone, and there is no model. |
| D4, D12: "general price list" inside a sentence, not as the heading (funeral) | pass | possible violation or needs human review | Telling a heading from a sentence needs layout; a rule on line length would also fail real lists whose caption sits in a longer line. |
| D11 and the sample: the list of containers left blank or a placeholder (funeral) | pass | needs human review | The quote form ends before "(specify containers)" by design, and changing it would change the funeral sample's verdicts. |
| D6: prices without a $ sign, such as "Embalming .... 795" (funeral) | needs human review | possible violation | A safe answer: the person is told to look. A bare number may not be a price. |
| D24: "Pay range: not shared. Last year this role paid ..." (pay-range) | pass | possible violation or needs human review | Telling the pay of this job from another pay figure needs judgment of meaning. |
| D26: "a company of over 10,000 people" (pay-range) | needs human review | possible violation | A safe answer. The size is read only from a labelled line, and "over" is a qualifier the extractor does not resolve (spec 03 R9.7). |
| D27: 8 employees, the benefits card (pay-range) | needs human review | not applicable | The engine turns any verdict that reads an unsure field into needs human review (`legal.md`, "When to say needs human review"). That rule wins over the scope row. |

## Clause-auditor Stop hook (R6)

`scripts/clause-check.mjs` imports `skeleton/repo-check/index.ts`, loads the registered packs, runs `checkRepository` with `nodeRepoReader`, and prints "clause check: <c> clauses in <p> packs, <s> source files, <f> failures". The agent file gains:

```json
"hooks": [{ "name": "Clause check when the audit stops", "trigger": "Stop", "action": { "type": "command", "command": "node scripts/hook-log.mjs clause-auditor Stop -- node scripts/clause-check.mjs" } }]
```

## Hook_Log (R7)

`scripts/hook-log.mjs <name> <trigger> -- <command...>` reads its stdin fully, starts the command with a shell, writes the stdin to it, passes stdout and stderr through, and appends `<ISO time>\t<name>\t<trigger>\texit=<n>\t<ms>ms` to the Hook_Log. Every workspace hook's command goes through it, except the evidence guard, which appends a line itself only when it blocks (D8).

## Cloud session (R8)

The prompt asks for a fresh `git clone`, only the "Judges: try it" section, a headless browser if it can install one, and a report of each step. The report is `docs/agent-runs/cloud-judge-2026-12-03.md`.

## Steering inclusion modes (R9.2)

| File | Mode | Why |
|---|---|---|
| `product.md` | always | Every change has to know what shipped and what is deferred. |
| `legal.md` | always | Every word a person reads is bound by it, in code, copy, tests and docs. |
| `copy.md` | always | Same reach as `legal.md`: README, commit messages and comments too. |
| `testing.md` | always | Every task is test first, so every session needs it. |
| `design-system.md` | fileMatch on `apps/**`, `skeleton/browser/**` and style files | Only page work needs it; it would crowd the context of a pack or script task. |
| `aws.md` | fileMatch on infrastructure files | No such file exists in this version, so it never loads; it waits for the deferred server work. |
| `adversarial-documents.md` | manual | A list of ways to fool the checker should steer only the agent that attacks it, never a session that writes the checker. |

## Properties

- P1 (MCP parity): for every App and every generated text, the `outcome` of `check_document` deep-equals `runCheckRun(loadShell(app, today), text)`.
- P2 (protocol never breaks): for every generated input line, `handleMessage` returns at most one line; that line is valid JSON-RPC 2.0 with the request's `id`, or null when the input was a notification.
- P3 (clauses quote their source): for every clause of every registered pack, `quote_clause` returns its quoted text unchanged and `verbatimInSource: true`.
- P4 (hook log holds no input): for every generated stdin text, the Hook_Log line holds only the time, name, trigger, exit code and duration, and none of the stdin.
- P5 (New York never says not applicable): for every generated posting, the New York Check never proposes "not applicable", and proposes "possible violation" only when the text shows a New York location, 4 or more employees and no pay.

## Testing

| Requirement | Test file |
|---|---|
| R2.1, R2.2, R2.5, P2 | `skeleton/test/property/mcp-protocol.property.test.ts`, `skeleton/test/unit/mcp-tools.test.ts` |
| R2.3, R2.4, P1, P3 | `skeleton/test/property/mcp-parity.property.test.ts` |
| R2.6, R2.7 | `skeleton/test/unit/mcp-tools.test.ts`, `skeleton/test/repo/mcp-server.test.ts` |
| R2.8, R3.4, R5.5, R6.3, R8.2 | `skeleton/test/repo/toolbox-records.test.ts` |
| R2.9 | `e2e/mcp-parity.spec.ts` |
| R3.1 to R3.3 | `skeleton/test/repo/power.test.ts` |
| R4, P5 | `apps/pay-range/test/ny-lab-194-b.test.ts` |
| R5.1, R5.3, R6.1 | `skeleton/test/repo/agents.test.ts` |
| R6.2 | `scripts/test/clause-check.test.ts` |
| R7, P4 | `scripts/test/hook-log.test.ts` |
| R9.1 | `skeleton/test/repo/properties-covered.test.ts` |
| R9.2 | `skeleton/test/repo/steering-hooks.test.ts` |
