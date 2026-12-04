// Spec 03 revision 4, Requirement 46: the byte budgets of the built site (D32).
import { mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildSite } from "../../../scripts/build-site.mjs";

/** R46.1, in bytes. Spec 08 D14 raises the script, style and total budgets for the Care_Rules, the Word_Check, the
 * App_Modules and the App_Themes; the page, help and theme budgets stay. */
const BUDGET = {
  appHtml: 1_000,
  appJs: 115_000,
  css: 22_000,
  rootHtml: 20_000,
  helpJs: 8_000,
  /** Revision 5 (R46.1): each Theme_Script. */
  themeJs: 1_000,
  total: 310_000,
} as const;

let out = "";
beforeAll(async () => {
  out = mkdtempSync(join(tmpdir(), "shall-budget-"));
  await buildSite({ outdir: out });
}, 120_000);
afterAll(() => rmSync(out, { recursive: true, force: true }));

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
}

describe("R46: byte budgets", () => {
  it("R46.1: the built site keeps every byte budget", () => {
    const size = (rel: string) => statSync(join(out, rel)).size;
    for (const app of ["funeral", "pay-range"]) {
      expect(size(`${app}/index.html`), `${app}/index.html`).toBeLessThanOrEqual(BUDGET.appHtml);
      expect(size(`${app}/app.js`), `${app}/app.js`).toBeLessThanOrEqual(BUDGET.appJs);
      expect(size(`${app}/app.css`), `${app}/app.css`).toBeLessThanOrEqual(BUDGET.css);
      expect(size(`${app}/theme.js`), `${app}/theme.js`).toBeLessThanOrEqual(BUDGET.themeJs);
    }
    expect(size("app.css")).toBeLessThanOrEqual(BUDGET.css);
    expect(size("index.html")).toBeLessThanOrEqual(BUDGET.rootHtml);
    expect(size("help.js")).toBeLessThanOrEqual(BUDGET.helpJs);
    expect(size("theme.js")).toBeLessThanOrEqual(BUDGET.themeJs);
    const all = files(out);
    const total = all.reduce((s, f) => s + statSync(f).size, 0);
    expect(total, all.map((f) => relative(out, f)).join(", ")).toBeLessThanOrEqual(BUDGET.total);
  });
});
