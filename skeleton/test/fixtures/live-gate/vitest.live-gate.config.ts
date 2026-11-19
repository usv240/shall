// Config for the child run of skeleton/test/repo/live-gate.test.ts (R14.5). It is the repo
// config, with the same root and setup files, but it collects only the live-gate fixture and
// reports only as JSON. Reporters and include are replaced, not merged, so the evidence reporter
// does not run in the child.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import base from "../../../../vitest.config.ts";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));

export default defineConfig({
  ...base,
  root: ROOT,
  test: {
    ...base.test,
    include: ["skeleton/test/fixtures/live-gate/live-gate.fixture.ts"],
    reporters: ["json"],
  },
});
