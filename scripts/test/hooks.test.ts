// Checks the Kiro hooks in .kiro/hooks: their matchers hit the intended paths and tools, and their
// commands point at scripts that exist. Written after the hooks were created (task 2.3).
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
interface Hook { name: string; trigger: string; matcher?: string; action: { type: string; command?: string } }
const load = (id: string): Hook => {
  const file = JSON.parse(readFileSync(`${ROOT}.kiro/hooks/${id}.json`, "utf8")) as { hooks: Hook[] };
  expect(file.hooks).toHaveLength(1);
  return file.hooks[0]!;
};
const pkg = JSON.parse(readFileSync(`${ROOT}package.json`, "utf8")) as { scripts: Record<string, string> };
const re = (h: Hook) => new RegExp(h.matcher ?? "");

describe("Kiro hooks for spec 01 task 2", () => {
  it("repository check runs on save of docs/sources/** and docs/sources.md only", () => {
    const h = load("repo-check-on-source-save");
    expect(h.trigger).toBe("PostFileSave");
    expect(h.action.command).toBe("npm run check:repo");
    expect(pkg.scripts["check:repo"]).toBeDefined();
    for (const p of [
      "c:\\Hackathons\\Kiroween 2026\\projects\\shall\\docs\\sources\\ca-lab-432.3_2026-11-15.txt",
      "c:\\Hackathons\\Kiroween 2026\\projects\\shall\\docs\\sources.md",
      "/home/u/shall/docs/sources/x.pdf",
    ]) expect(re(h).test(p)).toBe(true);
    for (const p of ["c:\\shall\\docs\\brief.md", "/home/u/shall/docs/sources.md.bak", "/x/notdocs/sources.md"]) expect(re(h).test(p)).toBe(false);
  });

  it("pack-to-spec check runs on save of a pack module or a spec's requirements.md", () => {
    const h = load("pack-spec-check-on-save");
    expect(h.trigger).toBe("PostFileSave");
    expect(h.action.command).toBe("npm run check:pack-spec");
    expect(pkg.scripts["check:pack-spec"]).toContain("pack spec");
    for (const p of [
      "c:\\shall\\apps\\funeral\\packs\\ftc-453\\index.ts",
      "/home/u/shall/apps/pay-range/packs/index.ts",
      "c:\\shall\\.kiro\\specs\\04-funeral-pack\\requirements.md",
    ]) expect(re(h).test(p)).toBe(true);
    for (const p of ["c:\\shall\\apps\\funeral\\app\\page.tsx", "c:\\shall\\.kiro\\specs\\04-funeral-pack\\design.md", "c:\\shall\\skeleton\\src\\engine.ts"]) {
      expect(re(h).test(p)).toBe(false);
    }
  });

  it("finished tasks are recorded through the evidence script", () => {
    const h = load("evidence-task-completed");
    expect(h.trigger).toBe("PostTaskExec");
    expect(h.action.command).toBe("node scripts/evidence.mjs tasks --via hook");
    expect(existsSync(`${ROOT}scripts/evidence.mjs`)).toBe(true);
  });

  it("the guard runs before agent file and shell tools, and nothing else", () => {
    const h = load("evidence-guard");
    expect(h.trigger).toBe("PreToolUse");
    expect(h.action.command).toBe("node scripts/guard-evidence.mjs");
    for (const t of ["fs_write", "str_replace", "fs_append", "delete_file", "smart_relocate", "execute_pwsh"]) expect(re(h).test(t)).toBe(true);
    for (const t of ["read_file", "grep_search", "fs_write_extra"]) expect(re(h).test(t)).toBe(false);
  });
});
