// Spec 03 revision 2, the GitHub Pages workflow (Requirement 30).
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROOT } from "./shipped-packs.ts";

const PATH = ".github/workflows/pages.yml";
const Y = existsSync(ROOT + PATH) ? readFileSync(ROOT + PATH, "utf8") : "";

describe("R30: GitHub Pages", () => {
  it("R30.1: the workflow tests, builds the site and publishes dist on a push to main and on demand", () => {
    expect(Y).toMatch(/^on:\n  push:\n    branches: \[main\]\n  workflow_dispatch:/m);
    const steps = ["actions/checkout@v4", "actions/setup-node@v4", "npm ci", "npm run typecheck", "npx vitest --run", "npm run build:site", "actions/upload-pages-artifact@v3", "actions/deploy-pages@v4"];
    let at = -1;
    for (const s of steps) {
      const i = Y.indexOf(s);
      expect(i, s).toBeGreaterThan(at);
      at = i;
    }
    expect(Y).toMatch(/path: dist\n/);
    expect(Y).toMatch(/node-version: 24/);
  });
  it("R30.2: the workflow uses no secret and asks only for the 3 permissions", () => {
    expect(Y.length).toBeGreaterThan(0);
    expect(Y).not.toMatch(/secrets\./);
    const perms = /^permissions:\n((?: {2}\S.*\n)+)/m.exec(Y)![1]!.trim().split("\n").map((l) => l.trim()).sort();
    expect(perms).toEqual(["contents: read", "id-token: write", "pages: write"]);
    expect(Y.match(/^permissions:/gm)).toHaveLength(1);
  });
});