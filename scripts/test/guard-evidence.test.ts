import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { targetsEvidence } from "../guard-evidence.mjs";

const GUARD = fileURLToPath(new URL("../guard-evidence.mjs", import.meta.url));
const run = (payload: unknown) => spawnSync(process.execPath, [GUARD], { input: JSON.stringify(payload), encoding: "utf8" });

describe("evidence guard: scripts/guard-evidence.mjs", () => {
  it("flags any agent file tool aimed at .kiro/EVIDENCE.md", () => {
    expect(targetsEvidence({ tool: "fs_write", input: { path: "c:\\repo\\.kiro\\EVIDENCE.md" } })).toBe(true);
    expect(targetsEvidence({ tool_input: { targetFile: ".kiro/evidence.md" } })).toBe(true);
    expect(targetsEvidence({ input: { command: "Add-Content .kiro/EVIDENCE.md 'x'" } })).toBe(true);
    expect(targetsEvidence({ nested: [{ a: { b: "/x/.kiro/EVIDENCE.md" } }] })).toBe(true);
  });

  it("lets other paths and the evidence script itself through", () => {
    expect(targetsEvidence({ tool: "fs_write", input: { path: ".kiro/steering/legal.md" } })).toBe(false);
    expect(targetsEvidence({ input: { command: "node scripts/evidence.mjs verify" } })).toBe(false);
    expect(targetsEvidence({ input: { path: "docs/EVIDENCE.md" } })).toBe(false);
  });

  it("exits with code 2 and a reason on stderr when blocking", () => {
    const r = run({ tool: "str_replace", input: { path: ".kiro/EVIDENCE.md" } });
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/scripts\/evidence\.mjs/);
  });

  it("exits with code 0 otherwise, including on empty or invalid input", () => {
    expect(run({ tool: "fs_write", input: { path: "README.md" } }).status).toBe(0);
    expect(spawnSync(process.execPath, [GUARD], { input: "", encoding: "utf8" }).status).toBe(0);
    expect(spawnSync(process.execPath, [GUARD], { input: "{oops", encoding: "utf8" }).status).toBe(0);
  });
});
