// Spec 07 R2.8, R3.4, R5.5, R6.3, R7, R8.2: each Kiro feature run leaves a Run_Record, and every hook
// has a line in the Hook_Log.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROOT } from "./shipped-packs.ts";

const RUNS = "docs/agent-runs/";
const read = (rel: string) => readFileSync(ROOT + rel, "utf8");
const RECORDS: Record<string, { file: string; has: string[] }> = {
  "R2.8": { file: "mcp-calls-2026-12-03.md", has: ["@shall/list_packs", "@shall/check_document", "@shall/quote_clause", "1 possible violation, 3 pass"] },
  "R3.4": { file: "add-a-law-power-2026-12-03.md", has: ["plugin::add-a-law::skill::add-a-law", "kiro-cli powers install ./powers/add-a-law", "ny-lab-194-b"] },
  "R5.5": { file: "opposing-counsel-2026-12-03.md", has: ["kiro-cli chat --agent opposing-counsel", "@shall/check_document", "## Wrong verdicts"] },
  "R6.3": { file: "clause-auditor-2026-12-03-toolbox.md", has: ["kiro-cli chat --agent clause-auditor", "# Clause audit report", "## Findings"] },
  "R8.2": { file: "cloud-judge-2026-12-03.md", has: ["kiro-cli chat --cloud", "requires a connected source provider", "Judges: try it"] },
  "R7.3": { file: "spec-task-runner-2026-12-03.md", has: ["--mode spec", "PostTaskExec"] },
};

describe("Spec 07 run records", () => {
  for (const [id, r] of Object.entries(RECORDS)) {
    it(`${id}: ${r.file} exists and shows the run`, () => {
      expect(existsSync(ROOT + RUNS + r.file)).toBe(true);
      const t = read(RUNS + r.file);
      for (const s of r.has) expect(t, s).toContain(s);
      expect(t).not.toMatch(/[\u2013\u2014]|\p{Extended_Pictographic}/u);
    });
  }

  it("R7.2, R7.3: the Hook_Log holds only names, times and exit codes, and every hook has a line", () => {
    const lines = read(RUNS + "hook-runs.tsv").split(/\r?\n/).filter((l) => l !== "");
    for (const l of lines) expect(l).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\t[a-z0-9-]+\t[A-Za-z]+\texit=-?\d+\t\d+ms$/);
    const seen = new Set(lines.map((l) => l.split("\t").slice(1, 3).join(" ")));
    for (const h of ["evidence-guard PreToolUse", "evidence-task-completed PostTaskExec", "pack-spec-check-on-save PostFileSave", "repo-check-on-source-save PostFileSave", "opposing-counsel SessionStart", "clause-auditor Stop"]) expect(seen, h).toContain(h);
  });
});
