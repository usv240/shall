// Spec 07 R6.1 and R6.2: the clause check the clause-auditor's Stop hook runs.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { report } from "../clause-check.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

describe("clause check", () => {
  it("R6.1: on this repository it checks every registered clause and source file and finds no failure", () => {
    const r = spawnSync(process.execPath, ["scripts/clause-check.mjs"], { cwd: ROOT, encoding: "utf8" });
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout.trim()).toMatch(/^clause check: \d+ clauses in \d+ packs, \d+ source files, 0 failures$/);
  });

  it("R6.2: a failure gives exit 1 and names its code, path and item, never clause text", () => {
    const failures = [{ code: "quote_not_in_source", path: "docs/sources/x.txt", item: "some-clause", message: "pack p: the quoted text is not in the source" }];
    const r = report({ clauses: 3, packs: 1, sources: 2 }, failures);
    expect(r.code).toBe(1);
    expect(r.lines).toEqual(["clause check: 3 clauses in 1 packs, 2 source files, 1 failures", "quote_not_in_source\tdocs/sources/x.txt\tsome-clause"]);
    expect(report({ clauses: 3, packs: 1, sources: 2 }, []).code).toBe(0);
  });
});
