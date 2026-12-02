// Spec 03 revision 2, the setup of the browser checks (R31.1).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { resolveRequest } from "../../../scripts/serve.mjs";
import { ROOT } from "./shipped-packs.ts";

const pkg = JSON.parse(readFileSync(ROOT + "package.json", "utf8")) as { scripts: Record<string, string> };

describe("R31: browser checks setup", () => {
  it("R31.1: the browser checks run from e2e with Playwright, apart from Vitest, on a local server", () => {
    expect(pkg.scripts["test:browser"]).toBe("npm run build:site && playwright test");
    expect(pkg.scripts.serve).toBe("node scripts/serve.mjs dist 4173");
    const cfg = readFileSync(ROOT + "playwright.config.ts", "utf8");
    for (const s of ['testDir: "e2e"', "workers: 1", 'command: "node scripts/serve.mjs dist 4173"', "http://127.0.0.1:4173"]) expect(cfg, s).toContain(s);
    expect(existsSync(ROOT + "e2e/pages.spec.ts")).toBe(true);
    expect(readFileSync(ROOT + "vitest.config.ts", "utf8")).not.toContain("e2e");
  });
  it("R31.1: the local server serves only files inside its folder", () => {
    const root = join(ROOT, "dist");
    expect(resolveRequest(root, "/")).toBe(join(root, "index.html"));
    expect(resolveRequest(root, "/funeral/")).toBe(join(root, "funeral", "index.html"));
    expect(resolveRequest(root, "/funeral/app.js?x=1")).toBe(join(root, "funeral", "app.js"));
    for (const bad of ["/../package.json", "/%2e%2e/package.json", "/..%5cpackage.json", "/funeral/../../README.md", "/\u0000"]) expect(resolveRequest(root, bad), bad).toBeNull();
  });
});