import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync, appendFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HEADER, appendEntry, parseHookPayload, verifyText } from "../evidence.mjs";

const sha = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");
const tmpLog = () => join(mkdtempSync(join(tmpdir(), "shall-evidence-")), "EVIDENCE.md");
const fixed = { now: () => new Date("2026-11-15T12:00:00Z"), head: () => "abc1234" };

describe("evidence log: scripts/evidence.mjs", () => {
  it("creates the log with its header on first use", () => {
    const path = tmpLog();
    appendEntry(path, "task_completed", { task: "1", title: "Scaffold" }, fixed);
    const text = readFileSync(path, "utf8");
    expect(text.startsWith(HEADER)).toBe(true);
    expect(text).toContain("## 2026-11-15T12:00:00.000Z task_completed");
    expect(text).toContain("- head: abc1234");
    expect(text).toContain("- task: 1");
    expect(text).toContain(`- prev: ${sha(HEADER)}`);
  });

  it("only appends: earlier bytes stay exactly as they were", () => {
    const path = tmpLog();
    appendEntry(path, "task_completed", { task: "1" }, fixed);
    const before = readFileSync(path, "utf8");
    appendEntry(path, "property_failure", { test: "P3: x", file: "a.test.ts", seed: "42" }, fixed);
    const after = readFileSync(path, "utf8");
    expect(after.startsWith(before)).toBe(true);
    expect(after.length).toBeGreaterThan(before.length);
    expect(after.slice(before.length)).toContain(`- prev: ${sha(before)}`);
  });

  it("verify accepts an untouched chain", () => {
    const path = tmpLog();
    appendEntry(path, "task_completed", { task: "1" }, fixed);
    appendEntry(path, "task_completed", { task: "2" }, fixed);
    expect(verifyText(readFileSync(path, "utf8"))).toEqual({ ok: true, entries: 2, errors: [] });
  });

  it("verify catches an edit to an earlier entry", () => {
    const path = tmpLog();
    appendEntry(path, "task_completed", { task: "1" }, fixed);
    appendEntry(path, "task_completed", { task: "2" }, fixed);
    const edited = readFileSync(path, "utf8").replace("- task: 1", "- task: 9");
    const result = verifyText(edited);
    expect(result.ok).toBe(false);
    expect(result.errors.join(" ")).toMatch(/entry 2/);
  });

  it("verify catches a hand-written entry without a valid prev hash", () => {
    const path = tmpLog();
    appendEntry(path, "task_completed", { task: "1" }, fixed);
    appendFileSync(path, "\n## 2026-11-15T13:00:00.000Z task_completed\n\n- task: 5\n- prev: 0000\n");
    expect(verifyText(readFileSync(path, "utf8")).ok).toBe(false);
  });

  it("verify rejects a log whose header was changed", () => {
    const path = tmpLog();
    appendEntry(path, "task_completed", { task: "1" }, fixed);
    writeFileSync(path, readFileSync(path, "utf8").replace("Append-only", "Editable"));
    expect(verifyText(readFileSync(path, "utf8")).ok).toBe(false);
  });

  it("records only fixed fields for each kind", () => {
    const path = tmpLog();
    expect(() => appendEntry(path, "task_completed", { task: "1", note: "free text" }, fixed)).toThrow(/field/);
    expect(() => appendEntry(path, "property_failure", { task: "1" }, fixed)).toThrow(/field/);
    expect(() => appendEntry(path, "anything_else" as "task_completed", { task: "1" }, fixed)).toThrow(/kind/);
    expect(existsSync(path)).toBe(false);
  });

  it("keeps each value on one line, so a value cannot forge an entry", () => {
    const path = tmpLog();
    appendEntry(path, "task_completed", { task: "1\n## 2026-01-01T00:00:00.000Z task_completed\n- prev: x" }, fixed);
    const result = verifyText(readFileSync(path, "utf8"));
    expect(result).toEqual({ ok: true, entries: 1, errors: [] });
  });

  it("reads task fields from a hook payload and ignores everything else", () => {
    expect(parseHookPayload(JSON.stringify({ taskId: "3", taskTitle: "Evidence checking", tasksFilePath: ".kiro/specs/01-rule-pack-format/tasks.md", prompt: "secret" }))).toEqual({
      task: "3",
      title: "Evidence checking",
      spec: ".kiro/specs/01-rule-pack-format/tasks.md",
    });
    expect(parseHookPayload("not json")).toEqual({});
    expect(parseHookPayload("")).toEqual({});
  });
});
