# Kiro friction log

Every Kiro bug or rough edge met while building Shall, with the steps, the exact message, the version and a suggested fix. Kiro CLI 3.8.1 on Windows 11 (PowerShell 5.1), and the Kiro IDE from Nov 15 to Dec 2, 2026. Nothing here was filed with Kiro; the owner decides whether to send it. Each entry links the record that shows it.

Severity: high stops the work, medium needs a workaround, low costs minutes.

| # | Area | Severity | Summary |
|---|---|---|---|
| 1 | CLI install | high | `kiro-cli.exe` vanished from its folder between 2 runs in one session |
| 2 | Cloud sessions | high | The sandbox says "network mode: allow all", then every outbound request gets 403 |
| 3 | Cloud sessions | medium | `--repo` needs a connected source provider, and the message comes only after the session starts |
| 4 | Hooks | medium | PostTaskExec fires only from `kiro-cli chat --mode spec`, which the docs did not make clear |
| 5 | Custom agents | low | A sub-agent run leaves no stream-json record |
| 6 | MCP | low | A pack added while the MCP server runs is not seen until a restart |
| 7 | CLI on Windows | low | A prompt with spaces passed from PowerShell through `Start-Job` must be quoted twice |
| 8 | Custom agents | medium | A headless run without `--v3` does not find a V3 agent |

## 1. `kiro-cli.exe` vanished between 2 runs

- Steps: on Dec 4, 2026 at about 04:07 EST, run `& "$env:LOCALAPPDATA\Kiro-Cli\kiro-cli.exe" chat --agent family-advocate --v3 --no-interactive --trust-workspace --output-format stream-json "<prompt>"` and the same for `provider-counsel`, in 2 PowerShell jobs. Both finish with `"status":"success"`. About 2 minutes later, run the same command with `--agent arbiter`.
- Message: `& : The term 'C:\Users\ujwal\AppData\Local\Kiro-Cli\kiro-cli.exe' is not recognized as the name of a cmdlet, function, script file, or operable program.` The folder still held `bun.exe`, `node.exe`, `tui.js` and `kas\3.8.1-...`, and `data.sqlite3` and `run-receipts` had changed at 04:07. No `kiro-cli*.exe` was left under the user folder.
- Version: 3.8.1 (`kiro-cli --version` printed `kiro-cli 3.8.1` at 03:58 the same night).
- Effect: the third agent of the hearing had to run as a sub-agent, with no stream-json record (`docs/agent-runs/hearing-arbiter-2026-12-04.md`).
- Suggested fix: if a background update replaces the launcher, write the new file next to the old one and swap it in one rename, and never leave the folder without a launcher. Log the update in `run-receipts`.

## 2. The cloud sandbox reports "allow all", then answers 403

- Steps: `kiro-cli chat --cloud --no-interactive "<prompt that clones https://github.com/usv240/shall and opens https://usv240.github.io/shall/>"`, Dec 3, 2026.
- Message: the session prints `[sandbox] Sandbox is on. Current network mode: allow all. Outbound network access is open. Network deny rules are not guaranteed. MCP isolation is unconfirmed.` Then `git clone` gives `fatal: repository 'https://us-east-1.gateway.connections.autonomous-agents.kiro.dev/github/usv240/shall/' not found`, `curl` gives `curl: (7) CONNECT tunnel failed, response 403`, `npm` gives `npm error 403 403 Forbidden - GET https://registry.npmjs.org/playwright`, and `web_fetch` gives `Error: Failed to fetch URL: HTTP 403: Forbidden`.
- Records: `docs/agent-runs/cloud-judge-2026-12-03.md`, `submission/cloud-shall.log` (outside this repository).
- Suggested fix: print the network mode the proxy enforces, not the configured one; and when public GitHub goes through the Kiro gateway, let a public repository through, or say "connect GitHub to clone" in the first line.

## 3. `--repo` needs a connected source provider

- Steps: `kiro-cli chat --cloud --repo usv240/shall --no-interactive "Reply with one word: ready"`.
- Message: `error: Attaching a repository (--repo) requires a connected source provider. Connect one at https://app.kiro.dev/settings/general, then re-run.`
- Suggested fix: list this need in `kiro-cli chat --help` next to `--repo`, and allow a public repository by URL with no provider.

## 4. PostTaskExec fires only in spec mode

- Steps: run the spec tasks from `kiro-cli chat --v3 --no-interactive` and tick a box in `tasks.md`.
- What happens: the `evidence-task-completed` hook (PostTaskExec) does not fire. It fires when the task is run with the spec task tools of `kiro-cli chat --mode spec` (`docs/agent-runs/spec-task-runner-2026-12-03.md`). Earlier task notes in this repository say "the CLI has no spec task runner", which was wrong; they now say "run by hand".
- Suggested fix: name the triggers each CLI mode can fire in the hooks doc page, and print a warning when a workspace hook has a trigger the current mode never fires.

## 5. A sub-agent run leaves no record

- Steps: from a Kiro CLI session, run the `arbiter` custom agent as a sub-agent.
- What happens: the answer comes back as text, with no session id, no tool call list and no credit count, so it cannot be turned into a run record the way `--output-format stream-json` can.
- Suggested fix: return the sub-agent's session id and let `kiro-cli` export a finished session as stream-json.

## 6. The MCP server reads packs once

- Steps: with `.kiro/settings/mcp.json` running `node skeleton/mcp/server.ts`, add the New York pack with the `add-a-law` power, then call `quote_clause` with its clause id.
- Message: `MCP tool error: There is no clause with the id "ny-lab-194-b-1-a-i". Call list_packs to see the clause ids.` (`docs/agent-runs/add-a-law-power-2026-12-03.md`). A new session sees it.
- This is how a stdio server works, so the fix is on the Kiro side only as a convenience: a `/mcp restart <name>` command in the CLI.

## 7. Quoting a prompt through PowerShell jobs

- Steps: `Start-Job { & $k chat ... $p }` with `$p` a prompt with spaces, then record the command line in a run record.
- What happens: the run works, but the command line saved by `scripts/acp-log.mjs` held only the first word of the prompt; the 2 hearing records were corrected by hand.
- This one is a PowerShell detail, not a Kiro bug. A `--prompt-file` flag on `kiro-cli chat` would avoid it.

## 8. A headless run without `--v3` does not find a V3 agent

- Steps: `kiro-cli chat --agent clause-auditor --no-interactive --trust-workspace "<prompt>"`, Dec 2, 2026.
- Message: `Mode 'clause-auditor' not found`, exit code 4. With `--v3` the same command ran (`docs/agent-runs/clause-auditor-2026-12-02.md`).
- Version: 3.8.1.
- Suggested fix: when `--agent` names an agent that only the v3 engine loads, start v3, or say "this agent needs --v3".

## What worked well

- Custom agents with deny rules held: `opposing-counsel` and the 3 hearing agents changed no file, and the hearing advocates could call `quote_clause` but not `check_document`.
- PostFileSave hooks fired on their own in this Dec 4 session when Kiro saved spec 09's `requirements.md`, `docs/sources.md` and the funeral pack's `layout.ts` (`docs/agent-runs/hook-runs.tsv`, 08:44:16Z, 08:55:39Z and 09:13:57Z), and the PreToolUse `evidence-guard` fired at 08:31:42Z.
- The `add-a-law` power installed from a local folder with `kiro-cli powers install ./powers/add-a-law` and added a law in one run.
