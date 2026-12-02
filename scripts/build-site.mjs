// Builds the whole site into dist/ (spec 03 revision 2, R29): the Root_Page at dist/index.html and
// each App at dist/<app>/. GitHub Pages publishes this folder. Usage: node scripts/build-site.mjs
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildApp } from "./build-app.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const APPS = ["funeral", "pay-range"];

export async function buildSite(options = {}) {
  const outdir = options.outdir ?? join(ROOT, "dist");
  rmSync(outdir, { recursive: true, force: true });
  mkdirSync(outdir, { recursive: true });
  const cards = [];
  for (const app of APPS) {
    await buildApp(app, { outdir: join(outdir, app) });
    const { config } = await import(pathToFileURL(join(ROOT, "apps", app, "src", "config.ts")).href);
    cards.push({ title: config.title, forWhom: config.forWhom, href: `${app}/` });
  }
  const { rootPageHtml } = await import(pathToFileURL(join(ROOT, "skeleton", "browser", "root-page.ts")).href);
  copyFileSync(join(ROOT, "skeleton/browser/shell.css"), join(outdir, "app.css"));
  writeFileSync(join(outdir, "index.html"), rootPageHtml(cards));
  return { outdir };
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildSite().then(
    ({ outdir }) => process.stdout.write(`Built ${outdir}\n`),
    (e) => {
      process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
      process.exitCode = 1;
    },
  );
}