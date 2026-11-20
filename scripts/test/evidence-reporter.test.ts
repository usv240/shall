import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import EvidenceReporter from "../evidence-reporter.ts";

type FakeResult = { state: "passed" | "failed" | "skipped"; errors?: { message: string }[] };
const fakeCase = (name: string, result: FakeResult, moduleId = "/repo/skeleton/test/property/x.property.test.ts") => ({
  name,
  module: { moduleId },
  result: () => result,
});

function reporter() {
  const path = join(mkdtempSync(join(tmpdir(), "shall-reporter-")), "EVIDENCE.md");
  const r = new EvidenceReporter({ path, root: "/repo", now: () => new Date("2026-11-15T12:00:00Z"), head: () => "abc1234" });
  return { r, path };
}

describe("evidence reporter: scripts/evidence-reporter.ts", () => {
  it("records a failed property test with its file and fast-check seed", () => {
    const { r, path } = reporter();
    r.onTestCaseResult(
      fakeCase("P3: evidence is verbatim", { state: "failed", errors: [{ message: "Property failed after 4 tests\n{ seed: -12345, path: \"3:1\" }" }] }) as never,
    );
    const text = readFileSync(path, "utf8");
    expect(text).toContain("property_failure");
    // The reporter runs inside Vitest, not as a Kiro hook, so it says so.
    expect(text).toContain("- via: reporter");
    expect(text).not.toContain("- via: hook");
    expect(text).toContain("- test: P3: evidence is verbatim");
    expect(text).toContain("- file: skeleton/test/property/x.property.test.ts");
    expect(text).toContain("- seed: -12345");
  });

  it("ignores passing tests, skipped tests and tests that are not properties", () => {
    const { r, path } = reporter();
    r.onTestCaseResult(fakeCase("P3: passes", { state: "passed" }) as never);
    r.onTestCaseResult(fakeCase("P3: skipped", { state: "skipped" }) as never);
    r.onTestCaseResult(fakeCase("R2.5: an example test", { state: "failed", errors: [{ message: "boom" }] }) as never);
    r.onTestCaseResult(fakeCase("not P3: tagged later", { state: "failed", errors: [{ message: "boom" }] }) as never);
    expect(existsSync(path)).toBe(false);
  });

  it("records a failed property without a seed when none is in the error", () => {
    const { r, path } = reporter();
    r.onTestCaseResult(fakeCase("P13: idempotent", { state: "failed", errors: [{ message: "expected a to be b" }] }) as never);
    const text = readFileSync(path, "utf8");
    expect(text).toContain("- test: P13: idempotent");
    expect(text).not.toContain("- seed:");
  });

  // The entry fields in order, without the prev hash, which depends on the bytes before the entry.
  const entryFields = (text: string) =>
    text
      .slice(text.indexOf("\n## "))
      .split("\n")
      .filter((line) => line.startsWith("- ") && !line.startsWith("- prev: "));

  it("marks a failed property with no seed and a Vitest timeout message as cause: timeout", () => {
    const { r, path } = reporter();
    r.onTestCaseResult(fakeCase("P12: slow property", { state: "failed", errors: [{ message: "Test timed out in 5000ms.\nIf this is a long-running test, pass a timeout value." }] }) as never);
    expect(entryFields(readFileSync(path, "utf8"))).toEqual([
      "- head: abc1234",
      "- via: reporter",
      "- test: P12: slow property",
      "- file: skeleton/test/property/x.property.test.ts",
      "- cause: timeout",
    ]);
  });

  it("logs a failed property with a seed exactly as before, with no cause field", () => {
    const { r, path } = reporter();
    r.onTestCaseResult(
      fakeCase("P3: evidence is verbatim", { state: "failed", errors: [{ message: "Property failed after 4 tests\n{ seed: -12345, path: \"3:1\" }\nTest timed out" }] }) as never,
    );
    const text = readFileSync(path, "utf8");
    expect(text.slice(text.indexOf("\n## ")).split("\n").slice(0, 8)).toEqual([
      "",
      "## 2026-11-15T12:00:00.000Z property_failure",
      "",
      "- head: abc1234",
      "- via: reporter",
      "- test: P3: evidence is verbatim",
      "- file: skeleton/test/property/x.property.test.ts",
      "- seed: -12345",
    ]);
    expect(text.slice(text.indexOf("\n## ")).split("\n")[8]).toMatch(/^- prev: [0-9a-f]{64}$/);
    expect(text).not.toContain("- cause:");
  });

  it("logs a failed property titled \"P<n> (label): ...\" with the full title", () => {
    const { r, path } = reporter();
    r.onTestCaseResult(fakeCase("P5 (policy part): x", { state: "failed", errors: [{ message: "boom" }] }) as never);
    expect(entryFields(readFileSync(path, "utf8"))).toEqual([
      "- head: abc1234",
      "- via: reporter",
      "- test: P5 (policy part): x",
      "- file: skeleton/test/property/x.property.test.ts",
    ]);
  });

  it("logs a failed property whose label has a comma, with the full title", () => {
    const { r, path } = reporter();
    r.onTestCaseResult(fakeCase("P17 (server part, trim and no scheme): x", { state: "failed", errors: [{ message: "boom" }] }) as never);
    expect(entryFields(readFileSync(path, "utf8"))).toEqual([
      "- head: abc1234",
      "- via: reporter",
      "- test: P17 (server part, trim and no scheme): x",
      "- file: skeleton/test/property/x.property.test.ts",
    ]);
  });

  it.each(["P5x: y", "Prop 5: y", "P5 (policy part) x", "P5 (a)(b): y"])("ignores a failed test titled %j, which is not a property title", (name) => {
    const { r, path } = reporter();
    r.onTestCaseResult(fakeCase(name, { state: "failed", errors: [{ message: "boom" }] }) as never);
    expect(existsSync(path)).toBe(false);
  });

  it("gives no cause field to a failed property with no seed and no timeout message", () => {
    const { r, path } = reporter();
    r.onTestCaseResult(fakeCase("P13: idempotent", { state: "failed", errors: [{ message: "expected a to be b" }] }) as never);
    expect(entryFields(readFileSync(path, "utf8"))).toEqual([
      "- head: abc1234",
      "- via: reporter",
      "- test: P13: idempotent",
      "- file: skeleton/test/property/x.property.test.ts",
    ]);
  });
});
