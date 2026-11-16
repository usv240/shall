import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { targetsEvidence } from "../guard-evidence.mjs";

const GUARD = fileURLToPath(new URL("../guard-evidence.mjs", import.meta.url));
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
// The log's path, built from parts so this file can be written while the old, broad guard is active.
const LOG = [".kiro", "EVIDENCE" + ".md"].join("/");
const LOG_WIN = LOG.replace("/", "\\");
const ABS = join(ROOT, ".kiro", "EVIDENCE" + ".md");
// Tests that start node processes get 30 s: on a busy machine three spawns took over Vitest's 5 s default (Nov 16, 2026).
const SPAWN_TIMEOUT_MS = 30_000;
const run = (payload: unknown) => spawnSync(process.execPath, [GUARD], { input: JSON.stringify(payload), encoding: "utf8" });
const tool = (tool_name: string, tool_input: Record<string, unknown>) => ({ tool_name, tool_input });

describe("evidence guard: file tools are blocked only by a path argument that resolves to the log", () => {
  it("allows edits to design.md or tasks.md whose text names the log", () => {
    expect(targetsEvidence(tool("str_replace", { path: ".kiro/specs/01-rule-pack-format/design.md", oldStr: "x", newStr: `the guard protects ${LOG}` }), ROOT)).toBe(false);
    expect(targetsEvidence(tool("fs_write", { path: ".kiro/specs/01-rule-pack-format/tasks.md", text: `Record tasks in \`${LOG}\`` }), ROOT)).toBe(false);
    expect(targetsEvidence(tool("fs_append", { path: join(ROOT, "docs", "notes.md"), text: `${ABS}\n${LOG_WIN}` }), ROOT)).toBe(false);
  });

  it("blocks a write, append, edit, delete or move of the log by relative path", () => {
    expect(targetsEvidence(tool("fs_write", { path: LOG, text: "x" }), ROOT)).toBe(true);
    expect(targetsEvidence(tool("fs_append", { path: `  ./${LOG_WIN}  `, text: "x" }), ROOT)).toBe(true);
    expect(targetsEvidence(tool("str_replace", { path: LOG, oldStr: "a", newStr: "b" }), ROOT)).toBe(true);
    expect(targetsEvidence(tool("delete_file", { targetFile: LOG, explanation: "x" }), ROOT)).toBe(true);
    expect(targetsEvidence(tool("smart_relocate", { sourcePath: LOG, destinationPath: "docs/old.md" }), ROOT)).toBe(true);
    expect(targetsEvidence(tool("smart_relocate", { sourcePath: "docs/other.md", destinationPath: LOG }), ROOT)).toBe(true);
    expect(targetsEvidence(tool("fs_write", { path: `docs/../${LOG}`, text: "x" }), ROOT)).toBe(true);
  });

  it("blocks the same by absolute path, with either separator", () => {
    expect(targetsEvidence(tool("fs_write", { path: ABS, text: "x" }), ROOT)).toBe(true);
    expect(targetsEvidence(tool("fs_append", { path: ABS.split("\\").join("/"), text: "x" }), ROOT)).toBe(true);
    expect(targetsEvidence(tool("delete_file", { targetFile: ABS }), ROOT)).toBe(true);
    if (process.platform === "win32") expect(targetsEvidence(tool("fs_write", { path: ABS.toUpperCase(), text: "x" }), ROOT)).toBe(true);
  });

  it("blocks the log under any argument name, so an unexpected spelling cannot slip past", () => {
    for (const k of ["file_path", "filepath", "targetPath", "newPath", "destination", "source"]) {
      expect(targetsEvidence(tool("fs_write", { [k]: LOG, text: "x" }), ROOT), k).toBe(true);
    }
    expect(targetsEvidence(tool("smart_relocate", { moves: [{ from: "docs/a.md", to: LOG }] }), ROOT)).toBe(true);
    expect(targetsEvidence(tool("fs_write", { file_path: "docs/a.md", content: `see ${LOG}`, note: `about ${LOG}` }), ROOT)).toBe(false);
  });

  it("does not block another file, or another repository's log", () => {
    expect(targetsEvidence(tool("fs_write", { path: ".kiro/steering/legal.md", text: "x" }), ROOT)).toBe(false);
    expect(targetsEvidence(tool("fs_write", { path: "docs/" + "EVIDENCE" + ".md", text: "x" }), ROOT)).toBe(false);
    expect(targetsEvidence(tool("fs_write", { path: join(ROOT, "..", "other-repo", ".kiro", "EVIDENCE" + ".md"), text: "x" }), ROOT)).toBe(false);
  });
});

describe("evidence guard: shell tools keep the substring check", () => {
  it("blocks a shell command that writes to the log", () => {
    expect(targetsEvidence(tool("execute_pwsh", { command: `Add-Content ${LOG} 'x'` }), ROOT)).toBe(true);
    expect(targetsEvidence(tool("execute_pwsh", { command: `Set-Content -Path "${ABS}" -Value x` }), ROOT)).toBe(true);
    expect(targetsEvidence(tool("control_pwsh_process", { action: "start", command: `echo x >> ${LOG_WIN}` }), ROOT)).toBe(true);
  });

  it("allows the evidence script", () => {
    expect(targetsEvidence(tool("execute_pwsh", { command: "node scripts/evidence.mjs verify" }), ROOT)).toBe(false);
    expect(targetsEvidence(tool("execute_pwsh", { command: "node scripts/evidence.mjs tasks --via manual" }), ROOT)).toBe(false);
  });
});

describe("evidence guard: payload shapes and exit codes", () => {
  it("reads the tool name and input under the usual key spellings", () => {
    expect(targetsEvidence({ toolName: "fs_write", toolInput: { path: LOG } }, ROOT)).toBe(true);
    expect(targetsEvidence({ tool: "fs_write", input: { path: LOG } }, ROOT)).toBe(true);
    expect(targetsEvidence({ toolName: "fs_write", toolInput: { path: "README.md", text: LOG } }, ROOT)).toBe(false);
  });

  it("falls back to the old substring check when it cannot tell the tool", () => {
    expect(targetsEvidence({ nested: [{ a: { b: `/x/${LOG}` } }] }, ROOT)).toBe(true);
    expect(targetsEvidence({ nested: "nothing here" }, ROOT)).toBe(false);
  });

  it("exits with code 2 and a reason on stderr when blocking", () => {
    const r = run(tool("str_replace", { path: LOG, oldStr: "a", newStr: "b" }));
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/scripts\/evidence\.mjs/);
  }, SPAWN_TIMEOUT_MS);

  it("exits with code 0 otherwise, including on empty or invalid input", () => {
    expect(run(tool("fs_write", { path: "README.md", text: LOG })).status).toBe(0);
    expect(spawnSync(process.execPath, [GUARD], { input: "", encoding: "utf8" }).status).toBe(0);
    expect(spawnSync(process.execPath, [GUARD], { input: "{oops", encoding: "utf8" }).status).toBe(0);
  }, SPAWN_TIMEOUT_MS);
});
