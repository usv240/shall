// Spec 03 revision 3, the clause-auditor custom agent (Requirement 40).
// `kiro-cli agent validate` is run by hand (tasks.md, task 16.1), because CI has no Kiro CLI.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROOT } from "./shipped-packs.ts";

const AGENT = ".kiro/agents/clause-auditor.json";
const REPORT = "docs/agent-runs/clause-auditor-2026-12-02.md";
const agent = existsSync(ROOT + AGENT) ? (JSON.parse(readFileSync(ROOT + AGENT, "utf8")) as Record<string, unknown>) : {};
const promptText = (): string => {
  const p = String(agent.prompt ?? "");
  return p.startsWith("file://") ? readFileSync(new URL(p.slice("file://".length), new URL(`file:///${ROOT.replaceAll("\\", "/")}.kiro/agents/`)), "utf8") : p;
};

describe("R40: clause auditor", () => {
  it("R40.1: the agent is a Kiro CLI JSON agent with a name, a description, a prompt and read-only tools", () => {
    expect(agent.name).toBe("clause-auditor");
    expect(typeof agent.description).toBe("string");
    expect(promptText().length).toBeGreaterThan(200);
    expect(agent.tools).toEqual(["read"]);
    const rules = (agent.permissions as { rules: { capability: string; effect: string }[] }).rules;
    expect(rules).toContainEqual(expect.objectContaining({ capability: "fs_read", effect: "allow" }));
    for (const cap of ["fs_write", "shell", "web_fetch", "web_search"]) expect(rules, cap).toContainEqual(expect.objectContaining({ capability: cap, effect: "deny" }));
    expect(agent).not.toHaveProperty("allowedTools");
  });
  it("R40.2: the prompt asks for the 3 checks and a report", () => {
    const p = promptText();
    for (const s of ["docs/sources/", "word for word", "legal.md", "possible violation", "needs human review", "not applicable", "citation", "Report", "Finding"]) expect(p, s).toContain(s);
    for (const s of [".kiro/specs/04-funeral-pack/requirements.md", ".kiro/specs/05-pay-range-ca-pack/requirements.md", ".kiro/specs/05-pay-range-wa-pack/requirements.md", "skeleton/browser/", "apps/"]) expect(p, s).toContain(s);
  });
  it("R40.3: one run's report is saved and logged in the evidence log", () => {
    expect(existsSync(ROOT + REPORT)).toBe(true);
    const report = readFileSync(ROOT + REPORT, "utf8");
    expect(report).toMatch(/kiro-cli chat --agent clause-auditor --no-interactive/);
    expect(report).toMatch(/## Findings/);
    expect(readFileSync(ROOT + ".kiro/EVIDENCE.md", "utf8")).toContain(REPORT);
  });
});
