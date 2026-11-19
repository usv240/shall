import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["skeleton/test/**/*.test.ts", "scripts/test/**/*.test.ts"],
    // The network guard (spec 02, R14.2, R14.5): no test reaches the network unless it is a
    // "live:" test and SHALL_LIVE_TESTS is 1.
    setupFiles: ["./skeleton/test/setup/no-network.ts"],
    // The evidence reporter appends failed property tests ("P<n>: ...") to .kiro/EVIDENCE.md.
    reporters: ["default", "./scripts/evidence-reporter.ts"],
  },
});
