// Builds one App into a static folder with esbuild (spec 03 design, "Static build"; Requirement 20).
// Usage: node scripts/build-app.mjs funeral|pay-range
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build, transform } from "esbuild";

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
  const result = await build(browserBuild(options.entry ?? `apps/${app}/src/main.ts`, join(outdir, "app.js")));
  const inputs = Object.keys(result.metafile.inputs).map((k) => k.replaceAll("\\", "/"));
  const bad = inputs.filter((k) => !allowed(app, k));
  if (bad.length > 0) throw new Error(`the ${app} bundle reads files outside its allowed folders: ${bad.join(", ")}`);
  await buildTheme(join(outdir, "theme.js"));
  // Spec 08 R9.1: the App_Theme comes after the shared styles.
  writeFileSync(join(outdir, "app.css"), await shellCss(app));
  copyFileSync(join(ROOT, "apps", app, "index.html"), join(outdir, "index.html"));
  // Spec 09 R7.2: pdf.js, copied as published (not bundled into app.js), loaded only when the person opens a PDF.
  mkdirSync(join(outdir, "pdf"), { recursive: true });
  for (const [from, to] of PDF_FILES) copyFileSync(join(ROOT, "node_modules", "pdfjs-dist", ...from.split("/")), join(outdir, "pdf", to));
  return { files: ["index.html", "app.js", "app.css", "theme.js", "pdf"], inputs };
}

/** Spec 09 R7.2: the pdf.js files each App folder holds, with the licence they come under. */
export const PDF_FILES = [
  ["build/pdf.min.mjs", "pdf.min.mjs"],
  ["build/pdf.worker.min.mjs", "pdf.worker.min.mjs"],
  ["LICENSE", "LICENSE.txt"],
];

/** The esbuild options every browser bundle of the site uses. */
export function browserBuild(entry, outfile) {
  return {
    absWorkingDir: ROOT,
    entryPoints: [entry],
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "es2022",
    outfile,
    metafile: true,
    charset: "ascii",
    legalComments: "none",
    sourcemap: false,
    minify: false,
    // Spec 03 revision 5, decision recorded in tasks.md (task 18.2): whitespace only, so names and strings stay as written.
    minifyWhitespace: true,
    logLevel: "silent",
  };
}

/** Spec 03 revision 5 (R47.3): the Theme_Script, bundled from skeleton/browser/ only. Returns its inputs. */
export async function buildTheme(outfile) {
  const result = await build(browserBuild("skeleton/browser/theme-boot.ts", outfile));
  const inputs = Object.keys(result.metafile.inputs).map((k) => k.replaceAll("\\", "/"));
  const outside = inputs.filter((k) => !k.startsWith("skeleton/browser/"));
  if (outside.length > 0) throw new Error(`the Theme_Script reads files outside skeleton/browser/: ${outside.join(", ")}`);
  return inputs;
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

/** Spec 03 revision 5, decision recorded in tasks.md (task 18.8): the shared styles with their white space and
 * comments removed, as the scripts are. Selectors, properties and values stay as written. */
export async function shellCss(app) {
  const theme = app === undefined ? "" : `\n${readFileSync(join(ROOT, "apps", app, "src", "theme.css"), "utf8")}`;
  const source = readFileSync(join(ROOT, "skeleton/browser/shell.css"), "utf8") + theme;
  return (await transform(source, { loader: "css", minifyWhitespace: true, charset: "ascii", legalComments: "none", logLevel: "silent" })).code;
}
