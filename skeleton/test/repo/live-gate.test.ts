// R14.5: a test whose title starts with "live:" is skipped unless SHALL_LIVE_TESTS is exactly "1".
// While a live: test runs, the network guard is lifted for that test only, and the next test has
// the guard back (design.md, "Testing Strategy", "Network guard").
//
// This test runs skeleton/test/fixtures/live-gate/live-gate.fixture.ts in a child
// `npx vitest --run` process, once per value of SHALL_LIVE_TESTS, with the repo config and setup
// files (through vitest.live-gate.config.ts) and the JSON reporter, and reads the JSON report.
// The fixture never reaches the network: see the comment at its top.
import { exec } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const CHILD_CONFIG = "skeleton/test/fixtures/live-gate/vitest.live-gate.config.ts";
const LIVE_TITLE = "live: R14.5 fixture: the guard is lifted while this test runs";
const NEXT_TITLE = "R14.5 fixture: the guard is back in the test after a live: test";

// Each child run starts Node, npx and Vitest, which takes a few seconds on Windows. The 5 runs go
// in parallel, so 120 s leaves a wide margin on a slow machine while still ending a hung child.
const CHILD_RUNS_TIMEOUT_MS = 120_000;

/** undefined means the variable is unset in the child. */
const VALUES: readonly (string | undefined)[] = [undefined, "0", "true", " 1", "1"];

type Status = string;
interface ChildReport { readonly live: Status; readonly next: Status }

function label(value: string | undefined): string {
  return value === undefined ? "unset" : JSON.stringify(value);
}

function childEnv(value: string | undefined): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.SHALL_LIVE_TESTS;
  // Variables the parent Vitest sets for its own workers are not passed on.
  for (const key of Object.keys(env)) if (key.startsWith("VITEST")) delete env[key];
  if (value !== undefined) env.SHALL_LIVE_TESTS = value;
  return env;
}

function runChild(value: string | undefined, outFile: string): Promise<void> {
  const command = `npx vitest --run --config "${CHILD_CONFIG}" --reporter=json --outputFile="${outFile}"`;
  return new Promise((resolve) => {
    // The child exits with a non-zero code when a fixture test fails. That is a result to read
    // from the report, not an error of the run.
    exec(command, { cwd: ROOT, env: childEnv(value), timeout: CHILD_RUNS_TIMEOUT_MS }, () => resolve());
  });
}

interface JsonReport {
  readonly testResults: readonly { readonly assertionResults: readonly { readonly title: string; readonly status: string }[] }[];
}

async function readReport(outFile: string): Promise<ChildReport> {
  const report = JSON.parse(await readFile(outFile, "utf8")) as JsonReport;
  const results = report.testResults.flatMap((r) => r.assertionResults);
  const status = (title: string) => results.find((r) => r.title === title)?.status ?? "missing";
  return { live: status(LIVE_TITLE), next: status(NEXT_TITLE) };
}

const reports = new Map<string | undefined, ChildReport | Error>();
let workDir = "";

beforeAll(async () => {
  workDir = await mkdtemp(join(tmpdir(), "shall-live-gate-"));
  await Promise.all(
    VALUES.map(async (value, i) => {
      const outFile = join(workDir, `report-${i}.json`);
      await runChild(value, outFile);
      try {
        reports.set(value, await readReport(outFile));
      } catch (e) {
        reports.set(value, new Error(`no JSON report from the child run with SHALL_LIVE_TESTS ${label(value)}: ${(e as Error).message}`));
      }
    }),
  );
}, CHILD_RUNS_TIMEOUT_MS);

afterAll(async () => {
  if (workDir !== "") await rm(workDir, { recursive: true, force: true });
});

function reportFor(value: string | undefined): ChildReport {
  const r = reports.get(value);
  if (r === undefined) throw new Error(`no child run for SHALL_LIVE_TESTS ${label(value)}`);
  if (r instanceof Error) throw r;
  return r;
}

const SKIPPED = ["skipped", "pending"];

describe("R14.5: live: tests run only when SHALL_LIVE_TESTS is exactly 1", () => {
  for (const value of VALUES.filter((v) => v !== "1")) {
    it(`R14.5: with SHALL_LIVE_TESTS ${label(value)}, the live: test is skipped and the next test has the guard`, () => {
      const r = reportFor(value);
      expect(SKIPPED, `live: test status was ${r.live}`).toContain(r.live);
      expect(r.next).toBe("passed");
    });
  }

  it("R14.5: with SHALL_LIVE_TESTS \"1\", the live: test runs with the guard lifted and the next test has the guard back", () => {
    const r = reportFor("1");
    expect(r.live).toBe("passed");
    expect(r.next).toBe("passed");
  });
});
