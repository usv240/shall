// Opt-in live check of the published site (spec 03 task 14). It reads the public GitHub Pages site and
// sends nothing. Run with: npm run test:live
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e-live",
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  timeout: 60_000,
  use: { baseURL: "https://usv240.github.io/shall/", browserName: "chromium" },
});