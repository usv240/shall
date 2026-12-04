// Static build of the two Apps (spec 03, Requirement 20, and R8.2, R8.3).
// Task 1 adds R20.1. Task 10 adds the build tests.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const json = (rel: string) => JSON.parse(readFileSync(ROOT + rel, "utf8")) as Record<string, Record<string, string> | undefined>;

/** The dependency lists before spec 03, held here so an addition shows up. */
const BEFORE: Record<string, { dependencies: string[]; devDependencies: string[] }> = {
  "package.json": { dependencies: [], devDependencies: ["@types/node", "fast-check", "typescript", "vitest"] },
  "skeleton/package.json": { dependencies: ["parse5"], devDependencies: [] },
  "server/package.json": {
    dependencies: ["@aws-sdk/client-bedrock-runtime", "@aws-sdk/client-textract", "@shall/skeleton", "pdf-lib", "pdfjs-dist", "server-only"],
    devDependencies: [],
  },
};

describe("R20: static build", () => {
  it("R20.1: esbuild is the only new dev dependency, pinned exactly", () => {
    for (const [file, before] of Object.entries(BEFORE)) {
      const pkg = json(file);
      const deps = Object.keys(pkg.dependencies ?? {}).sort();
      const dev = Object.keys(pkg.devDependencies ?? {}).sort();
      expect(deps, `${file} dependencies`).toEqual([...before.dependencies].sort());
      // Spec 09: the 2 AWS SDK clients the Key_API bundles.
      const added = ["esbuild", "@playwright/test", "@axe-core/playwright", "@aws-sdk/client-api-gateway", "@aws-sdk/client-dynamodb"];
      const expectedDev = file === "package.json" ? [...before.devDependencies, ...added].sort() : [...before.devDependencies].sort();
      expect(dev, `${file} devDependencies`).toEqual(expectedDev);
    }
    expect(json("package.json").devDependencies?.esbuild).toBe("0.28.2");
    // Revision 2 adds the browser checks (R31.1), each pinned exactly.
    for (const p of ["@playwright/test", "@axe-core/playwright"]) expect(json("package.json").devDependencies?.[p], p).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
// Task 10: the builds.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll } from "vitest";
import { buildApp } from "../../../scripts/build-app.mjs";
import { loadApps } from "../apps.ts";
import { withoutIcon } from "./page-icon.ts";

const APPS = ["funeral", "pay-range"] as const;
const out: Record<string, { dir: string; inputs: string[] }> = {};
const tmp = mkdtempSync(join(tmpdir(), "shall-build-"));
const file = (app: string, name: string) => readFileSync(join(out[app]!.dir, name), "utf8");

describe("R20: the builds", () => {
  beforeAll(async () => {
    for (const app of APPS) {
      const dir = join(tmp, app);
      const r = await buildApp(app, { outdir: dir });
      out[app] = { dir, inputs: r.inputs };
    }
  }, 120_000);
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));

  it("R20.2: build:funeral, build:pay-range and build exist", () => {
    const s = (json("package.json") as unknown as { scripts: Record<string, string> }).scripts;
    expect(s["build:funeral"]).toBe("node scripts/build-app.mjs funeral");
    expect(s["build:pay-range"]).toBe("node scripts/build-app.mjs pay-range");
    expect(s.build).toBe("npm run build:funeral && npm run build:pay-range && npm run build:site");
    expect(s["build:site"]).toBe("node scripts/build-site.mjs");
  });
  it("R20.3: a build writes index.html, app.js and app.css", () => {
    // Changed in revision 5 (R47.3): and the Theme_Script.
    // Changed in spec 09 R7.2: and the pdf/ folder with pdf.js and its licence.
    for (const app of APPS) expect(readdirSync(out[app]!.dir).sort(), app).toEqual(["app.css", "app.js", "index.html", "pdf", "theme.js"]);
    for (const app of APPS) expect(readdirSync(join(out[app]!.dir, "pdf")).sort(), app).toEqual(["LICENSE.txt", "pdf.min.mjs", "pdf.worker.min.mjs"]);
  });
  it("R20.4: the bundle reads only skeleton/src, skeleton/browser and its App", async () => {
    for (const app of APPS) {
      expect(out[app]!.inputs.length).toBeGreaterThan(10);
      for (const k of out[app]!.inputs) expect(k.startsWith("skeleton/src/") || k.startsWith("skeleton/browser/") || k.startsWith(`apps/${app}/`), k).toBe(true);
      expect(out[app]!.inputs).toContain("skeleton/src/engine.ts");
    }
    const stub = join(ROOT, "apps/funeral/src/__build-stub.ts");
    writeFileSync(stub, 'import { readFileSync } from "node:fs";\nexport const x = readFileSync;\n');
    try {
      await expect(buildApp("funeral", { outdir: join(tmp, "stub"), entry: "apps/funeral/src/__build-stub.ts" })).rejects.toThrow(/node:fs/);
    } finally {
      rmSync(stub, { force: true });
    }
  });
  it("R20.5: no UI framework, runtime dependency or server", () => {
    expect(json("package.json").dependencies ?? {}).toEqual({});
    for (const app of APPS) {
      expect(existsSync(join(ROOT, `apps/${app}/package.json`))).toBe(false);
      for (const k of out[app]!.inputs) expect(k).not.toMatch(/node_modules|^server\/|react|next|vue|svelte|preact/);
      expect(file(app, "app.js")).not.toMatch(/\brequire\(|createRoot|__NEXT|React\./);
    }
  });
  it("R20.6: index.html loads a classic same-folder script", () => {
    for (const app of APPS) {
      const html = file(app, "index.html");
      const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
      // Changed in revision 5 (R47.3): the Theme_Script runs first, without defer, so the night set is there before the first paint.
      expect(scripts).toHaveLength(2);
      expect(scripts[0]![1]).toBe(' src="theme.js"');
      expect(scripts[1]![1]).toMatch(/\bsrc="app\.js"/);
      expect(scripts[1]![1]).toMatch(/\bdefer\b/);
      for (const s of scripts) expect(s[1]).not.toMatch(/type=/);
      for (const s of scripts) expect(s[2]).toBe("");
      expect(html).not.toMatch(/<style\b|\sstyle=|\son[a-z]+=/i);
      expect(html).toMatch(/<link rel="stylesheet" href="app\.css">/);
      expect(file(app, "app.js")).not.toMatch(/^\s*(import|export)\s/m);
    }
  });
  it("R20.7: apps/*/dist is ignored by Git", () => {
    for (const app of APPS) execFileSync("git", ["check-ignore", "-q", `apps/${app}/dist/index.html`], { cwd: ROOT });
  });
  it("R8.2: index.html carries the CSP", () => {
    for (const app of APPS) {
      const m = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(file(app, "index.html"));
      expect(m, app).not.toBeNull();
      const d = Object.fromEntries(m![1]!.split(";").map((x) => x.trim().split(/\s+/)).map(([k, ...v]) => [k, v.join(" ")]));
      expect(d).toEqual({
        "default-src": "'none'", "script-src": "'self'", "style-src": "'self'", "img-src": "'self'", "font-src": "'self'",
        "connect-src": "'none'", "form-action": "'none'", "base-uri": "'none'", "object-src": "'none'",
      });
    }
  });
  it("R8.3: the built files load nothing from outside dist", () => {
    for (const app of APPS) {
      // The page icon is inline, so it loads nothing; its SVG names only the SVG namespace.
      const html = withoutIcon(file(app, "index.html"));
      expect(html).not.toMatch(/https?:|\/\//);
      for (const m of html.matchAll(/\s(?:src|href)="([^"]*)"/g)) expect(existsSync(join(out[app]!.dir, m[1]!)), m[1]).toBe(true);
      expect(file(app, "app.css")).not.toMatch(/url\(|@import|https?:|\/\//);
      // Clause records hold their source URL as text, which the page never loads or shows.
      // What the script must not do is load anything.
      // Changed in spec 09 R7.2: the one import() loads pdf.js from ./pdf/ beside app.js, and only when a PDF is opened.
      const js = file(app, "app.js");
      expect(js.match(/\bimport\(/gu)).toHaveLength(1);
      expect(js).toContain('PDF_MODULE=["./pdf/","pdf.min.mjs"].join("")');
      expect(js.replace("import(new URL(PDF_MODULE,APP_SCRIPT).href)", "")).not.toMatch(/\bimport\(|importScripts|\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|createElement\("(script|link|img|iframe)"|\.src\s*=/);
    }
  });
  it("R8.3: each index.html has an inline icon before the CSP, so no /favicon.ico is asked for", () => {
    for (const app of APPS) {
      const html = file(app, "index.html");
      const icons = [...html.matchAll(/<link rel="icon" href="([^"]*)">/g)];
      expect(icons, app).toHaveLength(1);
      expect(icons[0]![1]).toMatch(/^data:image\/svg\+xml,/);
      expect(html.indexOf('<link rel="icon"')).toBeLessThan(html.indexOf("Content-Security-Policy"));
    }
  });
  it("R20.3: the title of each built index.html is its App_Config title", async () => {
    const apps = await loadApps(ROOT);
    const first = (app: string) => (app === "funeral" ? "ftc-funeral-rule" : "ca-lab-432-3");
    for (const app of APPS) {
      const cfg = apps.find((a) => a.packs[0].pack.id === first(app))!;
      expect(/<title>([^<]*)<\/title>/.exec(file(app, "index.html"))![1]).toBe(cfg.title);
    }
  });
});