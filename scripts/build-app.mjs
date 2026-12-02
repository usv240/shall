// Builds one App into a static folder with esbuild (spec 03 design, "Static build"; Requirement 20).
// Usage: node scripts/build-app.mjs funeral|pay-range
import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const APPS = new Set(["funeral", "pay-range"]);

/** R20.4: what a bundle may read. */
function allowed(app, key) {
  return key.startsWith("skeleton/src/") || key.startsWith("skeleton/browser/") || key.startsWith(`apps/${app}/`);
}

export async function buildApp(app, options = {}) {
  if (!APPS.has(app)) throw new Error(`unknown app "${app}"; use funeral or pay-range`);
  const outdir = options.outdir ?? join(ROOT, "apps", app, "dist");
  rmSync(outdir, { recursive: true, force: true });
  mkdirSync(outdir, { recursive: true });
  const result = await build({
    absWorkingDir: ROOT,
    entryPoints: [options.entry ?? `apps/${app}/src/main.ts`],
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "es2022",
    outfile: join(outdir, "app.js"),
    metafile: true,
    charset: "ascii",
    legalComments: "none",
    sourcemap: false,
    minify: false,
    logLevel: "silent",
  });
  const inputs = Object.keys(result.metafile.inputs).map((k) => k.replaceAll("\\", "/"));
  const bad = inputs.filter((k) => !allowed(app, k));
  if (bad.length > 0) throw new Error(`the ${app} bundle reads files outside its allowed folders: ${bad.join(", ")}`);
  copyFileSync(join(ROOT, "skeleton/browser/shell.css"), join(outdir, "app.css"));
  copyFileSync(join(ROOT, "apps", app, "index.html"), join(outdir, "index.html"));
  return { files: ["index.html", "app.js", "app.css"], inputs };
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const app = process.argv[2];
  buildApp(app).then(
    () => process.stdout.write(`Built apps/${app}/dist\n`),
    (e) => {
      process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
      process.exitCode = 1;
    },
  );
}