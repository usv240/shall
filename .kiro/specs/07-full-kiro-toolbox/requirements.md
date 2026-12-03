# Requirements Document

Spec: 07-full-kiro-toolbox

Approved in advance Dec 3, 2026 by the user, on these conditions: no verdict, score, reason text or legal wording changes in the app; the existing byte budgets are kept; axe stays at zero violations; the live static pages make no new network request; synthetic data only in the repository. The project brief for this round adds: the "add-a-law" power, used once to add a third law as a new pack inside one of the 2 Apps; the skeleton's own stdio MCP server; an "opposing-counsel" agent; a Stop hook on clause-auditor; and no AWS call from the Apps.

How the conditions are read here (D1): the verdicts, reasons and wording of the 3 existing packs (16 CFR 453, Cal. Lab. Code 432.3, RCW 49.58.110) do not change, and both Sample_Documents give the same cards from those packs as before. The new pack adds its own card, with its own reason, on the pay-range page: on the pay-range Sample_Document (a job in Seattle) it is 1 needs human review card, so that page's line under the headline becomes "1 needs human review, 1 pass, 1 not applicable". A fix found by opposing-counsel may only move a wrong verdict toward "needs human review", never away from it, and is recorded under Requirement 5.

## Introduction

Kiroween 2026 asks entrants to use every Kiro feature for real work. This spec makes each feature do a job in this repository and leave a record a judge can open. Every record lives in `docs/agent-runs/` or `.kiro/EVIDENCE.md`. A feature that cannot run here is written down with the exact error and left out of every claim.

The rules in `.kiro/steering/legal.md`, `copy.md`, `testing.md` and `product.md` are binding here.

## Glossary

- **MCP_Server**: the skeleton's stdio Model Context Protocol server, `skeleton/mcp/server.ts`.
- **Browser_Result**: what `runCheckRun` in `skeleton/browser/check-run.ts` returns for an App and a text. The page renders exactly this.
- **Power**: the `add-a-law` Kiro power in `powers/add-a-law/`.
- **Run_Record**: a file in `docs/agent-runs/` that holds a transcript, a call log or a report of one run, with its date and the command that ran it.
- **Hook_Log**: `docs/agent-runs/hook-runs.tsv`, one line per hook run that the wrapper `scripts/hook-log.mjs` saw.
- **Adversarial_Document**: a synthetic document written to get a wrong verdict from the checker.
- **Scope_List**: the "It does not check" list of an App (`notChecked` in its App_Config).

## Requirements

### Requirement 1: Find out what this Kiro supports

**User Story:** As a judge, I want each claim about Kiro to rest on the version used and its docs, so that I can trust it.

#### Acceptance Criteria

1. THE design SHALL record the Kiro CLI version, the Node.js version, the output of `kiro-cli --help`, `chat --help`, `agent --help`, `mcp --help` and `powers --help` in summary, and the URL of each Kiro doc page read.
2. WHERE a doc page and this brief differ (for example the power manifest format), THE design SHALL follow the doc page and say so.

### Requirement 2: The skeleton's MCP server

**User Story:** As a person using Kiro or any MCP client, I want to check a pasted price list or job posting from chat, so that the same skeleton works a third way.

#### Acceptance Criteria

1. THE MCP_Server SHALL speak JSON-RPC 2.0 over stdio, one message per line, and answer `initialize`, `tools/list` and `tools/call`, and ignore notifications.
2. THE MCP_Server SHALL offer the tools `list_packs`, `check_document` and `quote_clause`.
3. WHEN `check_document` is called with an App name and a text, THE MCP_Server SHALL return the Browser_Result for that App and text as structured content, and a plain text rendering of it.
4. WHEN `quote_clause` is called with a clause id, THE MCP_Server SHALL return that clause's quoted text, citation, retrieval date, source file and source URL, and whether the quoted text appears word for word in the saved source file.
5. IF a tool is called with an unknown App, an unknown clause id, a text that is empty or too long, or arguments of the wrong type, THEN THE MCP_Server SHALL return a tool error that says what happened and what to do, and keep running.
6. THE MCP_Server SHALL find the Apps by reading `apps/*/src/config.ts` under the repository root, so the skeleton imports no App.
7. THE MCP_Server SHALL open no network connection, write no file and log no document text or field; it writes nothing to stderr but a startup line with counts.
8. THE MCP_Server SHALL be configured for this workspace in `.kiro/settings/mcp.json`, and Kiro SHALL call each of its tools in a real task, with `check_document` on both Sample_Documents; the call log SHALL be a Run_Record.
9. THE browser checks SHALL show that the page renders, for both Sample_Documents, the summary and the card verdicts the MCP_Server returns for the same text.

### Requirement 3: The add-a-law power

**User Story:** As another builder, I want to install this project's know-how as a Kiro power, so that my Kiro adds a law the way this repository does.

#### Acceptance Criteria

1. THE Power SHALL follow the format of the Kiro docs: `plugin.json` with name, version, description, author and keywords; `dev.kiro/INSTRUCTIONS.md`; steering in `dev.kiro/steering/`; a skill in `skills/add-a-law/SKILL.md` with its front matter; and `mcp.json` that starts the MCP_Server.
2. THE Power's steering and skill SHALL teach these steps in order: fetch the clause from its official source once; save it under `docs/sources/` with its header and list its SHA-256 in `docs/sources.md`; write the Pack_Spec, quoting each clause word for word with a `[clause:<id>]` tag on each acceptance criterion; write the pack module and its extraction plan; write its tests; register it; run the checks.
3. THE Power SHALL carry the legal honesty rules a pack needs: the 4 verdict names, the evidence rule, the guidance rule and the forbidden words, by pointing to `legal.md` and restating only what a pack author must check.
4. THE Power SHALL be installed in this workspace with `kiro-cli powers install`, and used once, from a Kiro CLI run, to add New York Labor Law 194-b as a new pack in `apps/pay-range`; the transcript SHALL be a Run_Record.
5. IF a step of the install or the run fails, THEN THE Run_Record SHALL give the exact command and error.

### Requirement 4: The New York pack

**User Story:** As a job seeker, I want a posting checked against New York State's pay law too, so that I know whether a New York posting states its pay.

#### Acceptance Criteria

1. THE pay-range App SHALL register a third pack, its Pack_Spec under `.kiro/specs/05-pay-range-ny-pack/`, with clause text only from `docs/sources/ny-lab-194-b_2026-11-15.txt`.
2. THE New York pack SHALL propose "not applicable" from no document, because the law also covers a job done outside New York that reports to a supervisor, office or other work site in New York, and an employment agent of any size; it SHALL propose "needs human review" in those cases.
3. THE 3 existing packs SHALL give the same results as before on every existing test, and the funeral Sample_Document the same cards.
4. THE pay-range App's text that names the laws it checks and its Scope_List SHALL name New York State, and the browser checks, byte budgets and axe checks SHALL still pass.

### Requirement 5: The opposing-counsel agent

**User Story:** As the builder, I want an agent that tries to fool the checker, so that I find wrong verdicts before a person does.

#### Acceptance Criteria

1. THE agent `.kiro/agents/opposing-counsel.json` SHALL be read only: it may read files and call the MCP_Server's tools, and may not write files, run shell commands or use the web.
2. THE agent SHALL write Adversarial_Documents, such as a price list that puts the embalming statement in a footnote away from the embalming price, or a pay range written in words, run each through `check_document`, and report each with the verdict a careful reader of the law would give and the verdict the checker gave.
3. THE agent SHALL have a SessionStart hook that gives it each App's Scope_List and the limits already recorded, so it does not report a known limit as new.
4. WHEN the agent reports a wrong verdict, THE builder SHALL turn it into a failing test and then a fix that only moves the verdict toward "needs human review", or record it as a limit in the Scope_List and in this spec's limits table, with the reason.
5. THE agent SHALL run with `kiro-cli chat --agent opposing-counsel --no-interactive`, and its report SHALL be a Run_Record.

### Requirement 6: The clause-auditor Stop hook

**User Story:** As a judge, I want the clause audit to end with a machine check, so that the agent's reading is backed by code.

#### Acceptance Criteria

1. THE clause-auditor agent SHALL have a Stop hook that runs `scripts/clause-check.mjs`, which runs the Repository_Check of spec 01 over every registered pack and prints a count of checked clauses, source files and failures.
2. WHEN the Repository_Check finds a failure, THE script SHALL exit 1 and print each failure's code, path and item, never clause or document text.
3. THE clause-auditor SHALL run once with the hook, and the Hook_Log SHALL show the hook's run.

### Requirement 7: Hook runs are logged

**User Story:** As a judge, I want to see that each hook ran, so that no hook is only configured.

#### Acceptance Criteria

1. THE wrapper `scripts/hook-log.mjs` SHALL run a hook's command, pass its stdin and exit code through, and append one line to the Hook_Log: the time, the hook name, the trigger, the exit code and the time taken.
2. THE Hook_Log SHALL hold counts, times, names and exit codes only.
3. WHEN a hook in `.kiro/hooks/` or in an agent has no line in the Hook_Log and no entry in `.kiro/EVIDENCE.md` after this spec's tasks, THE builder SHALL remove it, or say in the README exactly why it cannot fire here and how its command was run by hand.

### Requirement 8: A second Kiro surface

**User Story:** As a judge, I want to know whether the README's "Judges: try it" section works from a fresh clone, so that my first minutes go well.

#### Acceptance Criteria

1. THE builder SHALL try `kiro-cli chat --cloud --repo` and record the exact message.
2. WHERE a cloud session runs, THE cloud session SHALL start from a fresh clone of the public repository, follow only "Judges: try it", and report every step that failed or was unclear; the report SHALL be a Run_Record.
3. WHEN the report names a failed or unclear step, THE builder SHALL fix the README or record why not.
4. IF Kiro Web or Kiro Crew is not available to this account or not used, THEN THE write-up SHALL not claim it.

### Requirement 9: Specs, steering and properties used in full

**User Story:** As a judge, I want each Kiro feature used to the full, so that none is only present.

#### Acceptance Criteria

1. THE test suite SHALL check that every property P<n> declared in every spec's `design.md` has a test whose title starts with "P<n>:" or "P<n> (".
2. THE steering SHALL use the always, fileMatch and manual inclusion modes where each helps, and the design SHALL say why for each file.
3. THE manual steering file SHALL be used by an agent run for real work.

### Requirement 10: The write-up

**User Story:** As a judge, I want one honest paragraph per Kiro feature, so that I can open each record.

#### Acceptance Criteria

1. THE README's "How Kiro built this" and the submission write-up's "How Kiro was used" SHALL have one paragraph per feature, with the file path and the Run_Record path.
2. THE write-up SHALL have one "Unexpected uses" paragraph naming the most inventive use in plain words.
3. THE write-up SHALL say that the Apps make no network request by design, the CSP blocks all, and so no AWS service is called; this is a deliberate choice.
4. THE write-up's "Needs confirmation" list SHALL name anything only the user can confirm.
