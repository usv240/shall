// Spec 07 R7 and P4: the hook wrapper runs the hook's command, passes its stdin and exit code
// through, and appends one line of names, times and an exit code to the Hook_Log.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { HOOK_LOG, formatLine, parseArgs, runHook } from "../hook-log.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const LINE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\t[a-z0-9-]+\t[A-Za-z]+\texit=-?\d+\t\d+ms$/;

describe("Hook_Log wrapper", () => {
  it("R7.1: the arguments are the hook name, the trigger, --, then the command", () => {
    expect(parseArgs(["clause-auditor", "Stop", "--", "node", "scripts/clause-check.mjs"])).toEqual({ name: "clause-auditor", trigger: "Stop", command: "node scripts/clause-check.mjs" });
    expect(() => parseArgs(["x", "Stop", "node"])).toThrow();
    expect(() => parseArgs(["Bad Name", "Stop", "--", "node"])).toThrow();
    expect(HOOK_LOG).toBe("docs/agent-runs/hook-runs.tsv");
  });

  it("R7.2: a line holds the time, the name, the trigger, the exit code and the time taken", () => {
    expect(formatLine({ time: new Date("2026-12-03T10:00:00.000Z"), name: "clause-auditor", trigger: "Stop", code: 0, ms: 812 })).toBe("2026-12-03T10:00:00.000Z\tclause-auditor\tStop\texit=0\t812ms");
  });

  it("P4 (toolbox): for every stdin text, the hook gets it in full and the Hook_Log line holds none of it", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 200 }), fc.integer({ min: 0, max: 3 }), (stdin, code) => {
        const appended: string[] = [];
        let given = "";
        const r = runHook(
          { name: "hook-name", trigger: "Stop", command: "cmd", stdin },
          { run: (_cmd, input) => ((given = input), code), append: (line) => appended.push(line), now: () => 1_000 },
        );
        expect(r).toBe(code);
        expect(given).toBe(stdin);
        expect(appended).toHaveLength(1);
        expect(appended[0]).toMatch(LINE);
        const fields = appended[0]!.split("\t");
        expect(fields.slice(1)).toEqual(["hook-name", "Stop", `exit=${code}`, "0ms"]);
      }),
    );
  });

  it("R7.1: as a process it passes stdin and the exit code through and appends to the file SHALL_HOOK_LOG names", () => {
    const dir = mkdtempSync(join(tmpdir(), "hook-log-"));
    try {
      const log = join(dir, "runs.tsv");
      const script = "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{process.stdout.write('got '+s.length);process.exit(3)})";
      const r = spawnSync(process.execPath, ["scripts/hook-log.mjs", "test-hook", "PostToolUse", "--", `node -e "${script}"`], { cwd: ROOT, input: "hello", encoding: "utf8", env: { ...process.env, SHALL_HOOK_LOG: log } });
      expect(r.status).toBe(3);
      expect(r.stdout).toBe("got 5");
      const lines = readFileSync(log, "utf8").trim().split("\n");
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatch(LINE);
      expect(lines[0]).toContain("\ttest-hook\tPostToolUse\texit=3\t");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
