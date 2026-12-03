// Spec 07 R3.1 to R3.3: the add-a-law power is in the Agent Plugins format the Kiro docs give, and
// teaches the repository's 7 steps and legal rules.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { headerProblems, sumLine } from "../../../powers/add-a-law/skills/add-a-law/scripts/source-hash.mjs";
import { ROOT } from "./shipped-packs.ts";

const P = "powers/add-a-law/";
const read = (rel: string) => readFileSync(ROOT + P + rel, "utf8");

describe("R3: the add-a-law power", () => {
  it("R3.1: plugin.json has the schema, name, version, description, author and keywords", () => {
    const m = JSON.parse(read("plugin.json")) as Record<string, unknown>;
    expect(m.$schema).toBe("https://agent-plugins.org/schemas/1.0.0/plugin.schema.json");
    expect(m.name).toBe("add-a-law");
    expect(m.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(typeof m.description).toBe("string");
    expect((m.author as { name: string }).name).toBeTruthy();
    expect(m.keywords).toEqual(expect.arrayContaining(["add a law", "rule pack", "Pack_Spec", "clause"]));
  });
  it("R3.1: it has the overview, steering, a skill with front matter and an MCP config that starts the server", () => {
    for (const f of ["dev.kiro/INSTRUCTIONS.md", "dev.kiro/steering/legal-honesty-for-packs.md", "skills/add-a-law/SKILL.md", "skills/add-a-law/references/pack-template.md", "skills/add-a-law/scripts/source-hash.mjs"]) expect(existsSync(ROOT + P + f), f).toBe(true);
    expect(read("skills/add-a-law/SKILL.md")).toMatch(/^---\r?\nname: add-a-law\r?\ndescription: .+\r?\n---/);
    const mcp = JSON.parse(read("mcp.json")) as { mcpServers: Record<string, { command: string; args: string[] }> };
    expect(mcp.mcpServers.shall).toMatchObject({ command: "node", args: ["skeleton/mcp/server.ts"] });
  });
  it("R3.2: the skill teaches the 7 steps in order", () => {
    const s = read("skills/add-a-law/SKILL.md");
    const steps = ["## Step 1: Get the clause text once", "## Step 2: List it in docs/sources.md", "## Step 3: Write the Pack_Spec", "## Step 4: Write the pack module", "## Step 5: Write the pack's tests", "## Step 6: Register the pack", "## Step 7: Run the shared checks"];
    const at = steps.map((x) => s.indexOf(x));
    for (const [i, x] of steps.entries()) expect(at[i], x).toBeGreaterThan(-1);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    for (const x of ["[clause:<id>]", "sha256", "npm run check:repo", "npm run check:pack-spec", "verbatimInSource: true"]) expect(s, x).toContain(x);
  });
  it("R3.3: the steering names the 4 verdicts, the evidence rule, the guidance rule and the forbidden words, and defers to legal.md", () => {
    const s = read("dev.kiro/steering/legal-honesty-for-packs.md");
    for (const x of ["pass, possible violation, needs human review, not applicable", "word for word", "guidance", "never possible violation", '"illegal"', '"non-compliant"', "`legal.md` wins"]) expect(s, x).toContain(x);
  });
  it("R3.1: the hash script prints a sha256sum line and checks the header", () => {
    expect(sumLine("docs\\sources\\x.txt", new TextEncoder().encode("abc"))).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  docs/sources/x.txt");
    expect(headerProblems(readFileSync(ROOT + "docs/sources/ny-lab-194-b_2026-11-15.txt", "utf8"))).toEqual([]);
    expect(headerProblems("Title: x\nRetrieved: Nov 15\n")).toEqual(["Source URL:", "Method:", "Retrieved: YYYY-MM-DD"]);
  });
});
