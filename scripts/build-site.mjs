// Builds the whole site into dist/ (spec 03 revision 2, R29; revision 3, R38): the Root_Page at dist/index.html
// and each App at dist/<app>/. GitHub Pages publishes this folder. Usage: node scripts/build-site.mjs
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { browserBuild, buildApp, buildTheme, shellCss } from "./build-app.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const APPS = ["funeral", "pay-range"];
const SHELL_CSS = "skeleton/browser/shell.css";

/** Lines of one file, with LF or CRLF, not counting a last empty line. */
export function lineCount(rel) {
  const text = readFileSync(join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
  if (text === "") return 0;
  return (text.endsWith("\n") ? text.slice(0, -1) : text).split("\n").length;
}
const total = (files) => files.reduce((s, f) => s + lineCount(f), 0);

/** R38.3: the Skeleton_Parts, counted from the esbuild metafile inputs of each App. */
export function skeletonParts(inputsByApp) {
  const shared = [...new Set(Object.values(inputsByApp).flat())];
  return {
    shared: {
      extractor: total(shared.filter((f) => f.startsWith("skeleton/src/extract/"))),
      engine: total(shared.filter((f) => f.startsWith("skeleton/src/") && !f.startsWith("skeleton/src/extract/"))),
      shell: total([...shared.filter((f) => f.startsWith("skeleton/browser/")), SHELL_CSS]),
    },
    apps: Object.fromEntries(
      Object.entries(inputsByApp).map(([app, files]) => [
        app,
        {
          packs: total(files.filter((f) => f.startsWith(`apps/${app}/packs/`))),
          settings: total([...files.filter((f) => f.startsWith(`apps/${app}/src/`)), `apps/${app}/index.html`]),
        },
      ]),
    ),
  };
}

export async function buildSite(options = {}) {
  const outdir = options.outdir ?? join(ROOT, "dist");
  rmSync(outdir, { recursive: true, force: true });
  mkdirSync(outdir, { recursive: true });
  const built = {};
  const configs = {};
  for (const app of APPS) {
    built[app] = { inputs: (await buildApp(app, { outdir: join(outdir, app) })).inputs };
    configs[app] = (await import(pathToFileURL(join(ROOT, "apps", app, "src", "config.ts")).href)).config;
  }
  const { checkAppConfig } = await import(pathToFileURL(join(ROOT, "skeleton", "browser", "app-config.ts")).href);
  for (const app of APPS) {
    const problems = checkAppConfig(configs[app]);
    if (problems.length > 0) throw new Error(`the ${app} App_Config has problems: ${problems.map((p) => p.code).join(", ")}`);
    // Revision 5 (R48.4): a Fact's source address must be one that docs/brief.md or docs/sources.md records.
    const fact = configs[app].fact;
    if (fact !== undefined) {
      const docs = readFileSync(join(ROOT, "docs", "brief.md"), "utf8") + readFileSync(join(ROOT, "docs", "sources.md"), "utf8");
      if (!docs.includes(fact.sourceHref)) throw new Error(`the ${app} App_Config has a fact whose source is not in docs/brief.md or docs/sources.md`);
    }
  }
  const parts = skeletonParts(Object.fromEntries(APPS.map((a) => [a, built[a].inputs])));
  const data = {
    shared: parts.shared,
    apps: APPS.map((app) => {
      const c = configs[app];
      // Revision 5 (R54.1): the Panel comes from the App_Config.
      return {
        slug: app,
        document: c.rootPanel.document,
        heading: c.rootPanel.heading,
        moment: c.rootPanel.moment,
        action: c.rootPanel.action,
        ...(c.fact === undefined ? {} : { fact: c.fact }),
        href: `${app}/`,
        packs: c.packs.map(({ pack }) => ({ name: pack.name, citations: pack.clauses.filter((x) => x.kind === "law").map((x) => x.citation) })),
        featured: c.featured.map((f, i) => {
          const clause = c.packs[i].pack.clauses.find((x) => x.id === f.clauseId);
          return { text: f.excerpt ?? clause.quotedText, citation: clause.citation, retrievalDate: clause.retrievalDate, excerpt: f.excerpt !== undefined };
        }),
        lines: parts.apps[app],
      };
    }),
  };
  // D28: the Help_Script of the Root_Page, bundled from skeleton/browser/ only.
  const helpBuild = await build(browserBuild("skeleton/browser/root-main.ts", join(outdir, "help.js")));

  const helpInputs = Object.keys(helpBuild.metafile.inputs).map((k) => k.replaceAll("\\", "/"));
  const outside = helpInputs.filter((k) => !k.startsWith("skeleton/browser/"));
  if (outside.length > 0) throw new Error(`the Help_Script reads files outside skeleton/browser/: ${outside.join(", ")}`);
  // R47.3: the Theme_Script of the Root_Page.
  const themeInputs = await buildTheme(join(outdir, "theme.js"));
  const { rootPageHtml } = await import(pathToFileURL(join(ROOT, "skeleton", "browser", "root-page.ts")).href);
  // R54.3: the Root_Page's own styles end with the Panel accents, read from each App_Config, so no skeleton code names an App.
  const accents = APPS.map((app) => `.panel[data-app="${app}"] { --panel: ${configs[app].accentColour}; }`).join("\n");
  writeFileSync(join(outdir, "app.css"), `${await shellCss()}/* Generated from the App_Configs */\n${accents}\n`);
  writeFileSync(join(outdir, "index.html"), rootPageHtml(data));
  return { outdir, apps: built, help: { inputs: helpInputs }, theme: { inputs: themeInputs } };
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
