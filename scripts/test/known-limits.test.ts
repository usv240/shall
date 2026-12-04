// Spec 07 R5.3: what the opposing-counsel SessionStart hook prints.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { limitsRows } from "../known-limits.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

describe("known limits", () => {
  it("R5.3: the limits table rows are read from the spec 07 design, header and rule lines left out", () => {
    const design = ["## Limits found by opposing-counsel", "", "Intro.", "", "| Document | Checker says | A careful reader says | Why |", "|---|---|---|---|", "| a | pass | needs human review | x |", "", "## Next"].join("\n");
    expect(limitsRows(design)).toEqual(["| a | pass | needs human review | x |"]);
    expect(limitsRows("no table")).toEqual([]);
  });
  // Changed in spec 09 R6.3: each list is now "Outside this check", written as the items themselves.
  it("R5.3: the hook prints each App's Outside this check list and the limits", () => {
    const r = spawnSync(process.execPath, ["scripts/known-limits.mjs"], { cwd: ROOT, encoding: "utf8" });
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain("Known limits of the checker");
    expect(r.stdout).toContain("funeral: State funeral law.");
    expect(r.stdout).toContain("pay-range: Whether the pay range is a good faith estimate.");
    expect(r.stdout).toContain("Limits found by opposing-counsel so far:");
  });
});
