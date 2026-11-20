import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HEADER, alreadyLogged, appendEntry, changedTasks, verifyText } from "../evidence.mjs";

const sha = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");
const tmpLog = () => join(mkdtempSync(join(tmpdir(), "shall-evidence-")), "EVIDENCE.md");
const fixed = { now: () => new Date("2026-11-15T12:00:00Z"), head: () => "abc1234" };

describe("evidence log: scripts/evidence.mjs", () => {
  it("creates the log with its header on first use", () => {
    const path = tmpLog();
    appendEntry(path, "task_completed", { via: "manual", task: "1", title: "Scaffold" }, fixed);
    const text = readFileSync(path, "utf8");
    expect(text.startsWith(HEADER)).toBe(true);
    expect(text).toContain("## 2026-11-15T12:00:00.000Z task_completed");
    expect(text).toContain("- head: abc1234");
    expect(text).toContain("- via: manual");
    expect(text).toContain("- task: 1");
    expect(text).toContain(`- prev: ${sha(HEADER)}`);
  });

  it("only appends: earlier bytes stay exactly as they were", () => {
    const path = tmpLog();
    appendEntry(path, "task_completed", { via: "manual", task: "1" }, fixed);
    const before = readFileSync(path, "utf8");
    appendEntry(path, "property_failure", { via: "hook", test: "P3: x", file: "a.test.ts", seed: "42" }, fixed);
    const after = readFileSync(path, "utf8");
    expect(after.startsWith(before)).toBe(true);
    expect(after.slice(before.length)).toContain(`- prev: ${sha(before)}`);
  });

  it("verify accepts an untouched chain", () => {
    const path = tmpLog();
    appendEntry(path, "task_completed", { via: "hook", task: "1" }, fixed);
    appendEntry(path, "note", { via: "manual", note: "a note" }, fixed);
    expect(verifyText(readFileSync(path, "utf8"))).toEqual({ ok: true, entries: 2, errors: [] });
  });

  it("verify catches an edit to an earlier entry", () => {
    const path = tmpLog();
    appendEntry(path, "task_completed", { via: "hook", task: "1" }, fixed);
    appendEntry(path, "task_completed", { via: "hook", task: "2" }, fixed);
    const result = verifyText(readFileSync(path, "utf8").replace("- task: 1", "- task: 9"));
    expect(result.ok).toBe(false);
    expect(result.errors.join(" ")).toMatch(/entry 2/);
  });

  it("verify catches a hand-written entry without a valid prev hash", () => {
    const path = tmpLog();
    appendEntry(path, "task_completed", { via: "hook", task: "1" }, fixed);
    appendFileSync(path, "\n## 2026-11-15T13:00:00.000Z task_completed\n\n- via: manual\n- task: 5\n- prev: 0000\n");
    expect(verifyText(readFileSync(path, "utf8")).ok).toBe(false);
  });

  it("verify rejects a log whose header was changed", () => {
    const path = tmpLog();
    appendEntry(path, "task_completed", { via: "hook", task: "1" }, fixed);
    writeFileSync(path, readFileSync(path, "utf8").replace("Append-only", "Editable"));
    expect(verifyText(readFileSync(path, "utf8")).ok).toBe(false);
  });

  it("every entry needs via: hook, via: manual or via: reporter", () => {
    const path = tmpLog();
    expect(() => appendEntry(path, "task_completed", { task: "1" }, fixed)).toThrow(/via/);
    expect(() => appendEntry(path, "task_completed", { via: "robot", task: "1" }, fixed)).toThrow(/via/);
    expect(existsSync(path)).toBe(false);
    appendEntry(path, "property_failure", { via: "reporter", test: "P3: x", file: "a.test.ts" }, fixed);
    expect(readFileSync(path, "utf8")).toContain("- via: reporter");
  });

  it("records only fixed fields for each kind", () => {
    const path = tmpLog();
    expect(() => appendEntry(path, "task_completed", { via: "hook", task: "1", note: "free text" }, fixed)).toThrow(/field/);
    expect(() => appendEntry(path, "property_failure", { via: "hook", task: "1" }, fixed)).toThrow(/field/);
    expect(() => appendEntry(path, "note", { via: "manual", task: "1" }, fixed)).toThrow(/field/);
    expect(() => appendEntry(path, "anything_else" as "task_completed", { via: "hook" }, fixed)).toThrow(/kind/);
    expect(existsSync(path)).toBe(false);
  });

  it("records a cause field on a property failure, after the other fields, and verify accepts it", () => {
    const path = tmpLog();
    appendEntry(path, "property_failure", { via: "reporter", test: "P12: x", file: "a.test.ts", cause: "timeout" }, fixed);
    const text = readFileSync(path, "utf8");
    expect(text).toContain("- file: a.test.ts\n- cause: timeout\n- prev: ");
    expect(verifyText(text)).toEqual({ ok: true, entries: 1, errors: [] });
  });

  it("keeps each value on one line, so a value cannot forge an entry", () => {
    const path = tmpLog();
    appendEntry(path, "note", { via: "manual", note: "x\n## 2026-01-01T00:00:00.000Z task_completed\n- prev: y" }, fixed);
    expect(verifyText(readFileSync(path, "utf8"))).toEqual({ ok: true, entries: 1, errors: [] });
  });
});

describe("tasks logged by comparing tasks.md with HEAD (third review, item 6)", () => {
  const head = ["# Tasks", "- [x] 1. Done before", "- [ ] 2. Hooks", "  - [x] 2.4 Earlier", "  - [ ] 2.5 Revision three", "- [ ] 3. Evidence checking", "  - [ ] 3.1 Tests"].join("\n");

  it("lists each task whose box changed from [ ] to [x], with its title", () => {
    const work = head.replace("- [ ] 2. Hooks", "- [x] 2. Hooks").replace("- [ ] 2.5", "- [x] 2.5").replace("  - [ ] 3.1", "  - [x] 3.1");
    expect(changedTasks(head, work)).toEqual([
      { task: "2", title: "Hooks" },
      { task: "2.5", title: "Revision three" },
      { task: "3.1", title: "Tests" },
    ]);
  });

  it("ignores boxes that were already ticked, unticked again, or unchanged", () => {
    const work = head.replace("- [x] 1. Done before", "- [ ] 1. Done before");
    expect(changedTasks(head, work)).toEqual([]);
    expect(changedTasks(head, head)).toEqual([]);
  });

  it("works with CRLF line endings on either side", () => {
    const work = head.replace("- [ ] 3. Evidence", "- [x] 3. Evidence").replace(/\n/g, "\r\n");
    expect(changedTasks(head, work)).toEqual([{ task: "3", title: "Evidence checking" }]);
  });

  it("treats a tasks.md that is not in HEAD as having every box unticked", () => {
    expect(changedTasks(null, "- [x] 1. New\n- [ ] 2. Open")).toEqual([{ task: "1", title: "New" }]);
  });

  it("knows when a task is already logged for the same spec and HEAD", () => {
    const path = tmpLog();
    appendEntry(path, "task_completed", { via: "hook", task: "3", spec: ".kiro/specs/01-x/tasks.md" }, fixed);
    const log = readFileSync(path, "utf8");
    expect(alreadyLogged(log, ".kiro/specs/01-x/tasks.md", "3", "abc1234")).toBe(true);
    expect(alreadyLogged(log, ".kiro/specs/01-x/tasks.md", "3", "def5678")).toBe(false);
    expect(alreadyLogged(log, ".kiro/specs/01-x/tasks.md", "3.1", "abc1234")).toBe(false);
    expect(alreadyLogged(log, ".kiro/specs/02-y/tasks.md", "3", "abc1234")).toBe(false);
  });
});
