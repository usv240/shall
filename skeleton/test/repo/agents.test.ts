// Spec 07: the custom agents and their hooks (R5.1, R5.3, R6.1). `kiro-cli agent validate` is run by
// hand (tasks.md), because CI has no Kiro CLI.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROOT } from "./shipped-packs.ts";

interface Hook { name: string; trigger: string; matcher?: string; action: { type: string; command?: string } }
interface Agent { name: string; tools: string[]; hooks?: Hook[]; mcpServers?: Record<string, { command: string; args: string[] }>; resources?: string[]; permissions: { rules: { capability: string; effect: string; match?: string[] }[] } }
const agent = (n: string): Agent => JSON.parse(readFileSync(`${ROOT}.kiro/agents/${n}.json`, "utf8")) as Agent;

describe("Agent hooks", () => {
  it("R5.1: opposing-counsel is read only: file reads and the shall MCP tools, no write, shell or web", () => {
    const a = agent("opposing-counsel");
    expect(a.name).toBe("opposing-counsel");
    expect(a.tools).toEqual(["read", "@shall"]);
    expect(a.mcpServers?.shall).toEqual({ command: "node", args: ["skeleton/mcp/server.ts"] });
    const rules = a.permissions.rules;
    expect(rules).toContainEqual({ capability: "fs_read", effect: "allow" });
    expect(rules).toContainEqual({ capability: "mcp", match: ["shall/*"], effect: "allow" });
    for (const cap of ["fs_write", "shell", "web_fetch", "web_search"]) expect(rules, cap).toContainEqual({ capability: cap, effect: "deny" });
    expect(rules.filter((r) => r.effect === "allow").map((r) => r.capability).sort()).toEqual(["fs_read", "mcp"]);
  });
  it("R5.2: its prompt asks for adversarial documents, check_document, the expected and actual verdicts and a report", () => {
    const p = readFileSync(ROOT + ".kiro/agents/prompts/opposing-counsel.md", "utf8");
    for (const s of ["check_document", "quote_clause", "A careful reader says", "The checker says", "## Wrong verdicts", "known limit", "synthetic"]) expect(p, s).toContain(s);
  });
  it("R5.3: a SessionStart hook gives it the known limits, through the Hook_Log wrapper", () => {
    expect(agent("opposing-counsel").hooks).toEqual([{ name: "Known limits at session start", trigger: "SessionStart", action: { type: "command", command: "node scripts/hook-log.mjs opposing-counsel SessionStart -- node scripts/known-limits.mjs" } }]);
  });
  it("R9.3: the manual steering file is one of its resources", () => {
    expect(agent("opposing-counsel").resources).toContain("file://.kiro/steering/adversarial-documents.md");
  });
  it("R6.1: clause-auditor has a Stop hook that runs the clause check through the Hook_Log wrapper", () => {
    const a = agent("clause-auditor");
    expect(a.hooks).toEqual([{ name: "Clause check when the audit stops", trigger: "Stop", action: { type: "command", command: "node scripts/hook-log.mjs clause-auditor Stop -- node scripts/clause-check.mjs" } }]);
    expect(existsSync(ROOT + "scripts/clause-check.mjs")).toBe(true);
  });
});
