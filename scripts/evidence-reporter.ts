// Vitest reporter: appends each failed property test to .kiro/EVIDENCE.md through scripts/evidence.mjs.
// It logs titles that start "P<n>:" or "P<n> (label):". See spec 01 design.md, "Developer tooling".
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Reporter, TestCase } from "vitest/node";
import { EVIDENCE_PATH, appendEntry } from "./evidence.mjs";

export interface EvidenceReporterOptions {
  path?: string;
  root?: string;
  now?: () => Date;
  head?: () => string;
}

const PROPERTY_TITLE = /^P\d+(?: \([^)]*\))?:/;
const SEED = /seed: (-?\d+)/;
const TIMED_OUT = /Test timed out/;
const DEFAULT_ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)), "..");

export default class EvidenceReporter implements Reporter {
  private readonly options: EvidenceReporterOptions;

  constructor(options: EvidenceReporterOptions = {}) {
    this.options = options;
  }

  onTestCaseResult(testCase: TestCase): void {
    const result = testCase.result();
    if (result.state !== "failed" || !PROPERTY_TITLE.test(testCase.name)) return;
    const seed = (result.errors ?? []).map((e) => SEED.exec(e.message ?? "")?.[1]).find((s) => s !== undefined);
    const root = this.options.root ?? DEFAULT_ROOT;
    const file = relative(root, testCase.module.moduleId).split("\\").join("/");
    const fields: Record<string, string> = { via: "reporter", test: testCase.name, file };
    if (seed !== undefined) fields["seed"] = seed;
    // A failure with no seed and a Vitest timeout message is a timeout, not a counterexample.
    else if ((result.errors ?? []).some((e) => TIMED_OUT.test(e.message ?? ""))) fields["cause"] = "timeout";
    const deps: { now?: () => Date; head?: () => string } = {};
    if (this.options.now) deps.now = this.options.now;
    if (this.options.head) deps.head = this.options.head;
    appendEntry(this.options.path ?? EVIDENCE_PATH, "property_failure", fields, deps);
  }
}
