// Spec 07: the custom agents and their hooks (R5.1, R5.3, R6.1). `kiro-cli agent validate` is run by
// hand (tasks.md), because CI has no Kiro CLI.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROOT } from "./shipped-packs.ts";

interface Hook { name: string; trigger: string; matcher?: string; action: { type: string; command?: string } }
interface Agent { name: string; tools: string[]; hooks?: Hook[]; mcpServers?: Record<string, { command: string; args: string[] }>; resources?: string[]; permissions: { rules: { capability: string; effect: string; match?: string[] }[] } }
const agent = (n: string): Agent => JSON.parse(readFileSync(`${ROOT}.kiro/agents/${n}.json`, "utf8")) as Agent;

describe("Agent hooks", () => {
  it("R6.1: clause-auditor has a Stop hook that runs the clause check through the Hook_Log wrapper", () => {
    const a = agent("clause-auditor");
    expect(a.hooks).toEqual([{ name: "Clause check when the audit stops", trigger: "Stop", action: { type: "command", command: "node scripts/hook-log.mjs clause-auditor Stop -- node scripts/clause-check.mjs" } }]);
    expect(existsSync(ROOT + "scripts/clause-check.mjs")).toBe(true);
  });
});
