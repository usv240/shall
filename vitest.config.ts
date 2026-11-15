import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["skeleton/test/**/*.test.ts", "scripts/test/**/*.test.ts"],
    // The evidence reporter appends failed property tests ("P<n>: ...") to .kiro/EVIDENCE.md.
    reporters: ["default", "./scripts/evidence-reporter.ts"],
  },
});
