import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
export default defineConfig({
  resolve: {
    // server/src/index.ts starts with import "server-only", whose default export throws outside a
    // React server bundle. Tests load an empty module in its place (spec 02 design, "Server package").
    // The path is absolute, so the alias does not depend on the importing file's folder.
    alias: { "server-only": fileURLToPath(new URL("./skeleton/test/setup/empty.ts", import.meta.url)) },
  },
  test: {
    include: ["skeleton/test/**/*.test.ts", "server/test/**/*.test.ts", "scripts/test/**/*.test.ts", "apps/*/test/**/*.test.ts", "api/test/**/*.test.ts"],
    // The network guard (spec 02, R14.2, R14.5): no test reaches the network unless it is a
    // "live:" test and SHALL_LIVE_TESTS is 1.
    setupFiles: ["./skeleton/test/setup/no-network.ts"],
    // Spec 07: hook scripts that tests start write their Hook_Log lines to a temporary file, not to
    // docs/agent-runs/hook-runs.tsv, so the committed log holds only real hook runs.
    env: { SHALL_HOOK_LOG: join(tmpdir(), "shall-test-hook-runs.tsv") },
    // The evidence reporter appends failed property tests ("P<n>: ...") to .kiro/EVIDENCE.md.
    reporters: ["default", "./scripts/evidence-reporter.ts"],
    // The 5 s default fails correct properties when workers are starved of CPU.
    testTimeout: 20_000,
    // 22 logical CPUs and low free memory made the default worker count fail to start workers.
    maxWorkers: 4,
  },
});
