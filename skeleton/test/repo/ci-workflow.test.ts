// Spec 03 revision 3, the CI workflow (Requirement 33).
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROOT } from "./shipped-packs.ts";

const read = (p: string) => (existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8").replace(/\r\n/g, "\n") : "");
const CI = read(".github/workflows/ci.yml");

describe("R33: CI workflow", () => {
  it("R33.1: on every push, Node 24 on ubuntu-latest runs the type check, every test, the browser checks and the build", () => {
    expect(CI).toMatch(/^on:\n  push:\n  workflow_dispatch:/m);
    expect(CI).toMatch(/runs-on: ubuntu-latest/);
    expect(CI).toMatch(/node-version: 24/);
    const steps = ["actions/checkout@v4", "actions/setup-node@v4", "npm ci", "npm run typecheck", "npx vitest --run", "npx playwright install --with-deps chromium", "npm run test:browser", "npm run build"];
    let at = -1;
    for (const s of steps) {
      const i = CI.indexOf(s);
      expect(i, s).toBeGreaterThan(at);
      at = i;
    }
  });
  it("R33.2: the workflow uses no secret and asks only for contents: read", () => {
    expect(CI).not.toMatch(/secrets\./);
    expect(/^permissions:\n((?: {2}\S.*\n)+)/m.exec(CI)?.[1]?.trim()).toBe("contents: read");
    expect(CI.match(/^\s*permissions:/gm)).toHaveLength(1);
  });
  it("R33.3: the screenshots are kept as an artifact, also when a step fails", () => {
    const i = CI.indexOf("actions/upload-artifact@v4");
    expect(i).toBeGreaterThan(CI.indexOf("npm run test:browser"));
    const step = CI.slice(CI.lastIndexOf("- name:", i), CI.indexOf("\n      - ", i + 1) > 0 ? CI.indexOf("\n      - ", i + 1) : undefined);
    expect(step).toMatch(/if: always\(\)/);
    expect(step).toMatch(/path: test-results/);
  });
  it("R33.4: pages.yml is unchanged from revision 2", () => {
    // SHA-256 of pages.yml with LF line endings, recorded Dec 2, 2026 before revision 3 started.
    expect(createHash("sha256").update(read(".github/workflows/pages.yml")).digest("hex")).toBe("710bea61d63db45a7d7b372d27fecf0cb36234ee3161bfb821e90a74cef6a3ff");
  });
});
