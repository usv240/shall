// Builds the whole site into dist/ (spec 03 revision 2, R29; revision 3, R38): the Root_Page at dist/index.html
// and each App at dist/<app>/. GitHub Pages publishes this folder. Usage: node scripts/build-site.mjs
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
          // Spec 08 R9.1: the App_Theme is part of the App's page settings.
          settings: total([...files.filter((f) => f.startsWith(`apps/${app}/src/`)), `apps/${app}/index.html`, ...(existsSync(join(ROOT, "apps", app, "src", "theme.css")) ? [`apps/${app}/src/theme.css`] : [])]),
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
    // Spec 08 R4.5: so must every Lead_Figure's and scale line's.
    const c = configs[app];
    const docs = readFileSync(join(ROOT, "docs", "brief.md"), "utf8") + readFileSync(join(ROOT, "docs", "sources.md"), "utf8");
    for (const f of [c.fact, c.lead, c.rootPanel.figure, c.rootPanel.scale, c.rootPanel.personal]) {
      if (f !== undefined && !docs.includes(f.sourceHref)) throw new Error(`the ${app} App_Config has a figure whose source is not in docs/brief.md or docs/sources.md`);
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
        ...(c.lead === undefined ? {} : { lead: c.lead }),
        ...(c.rootPanel.figure === undefined ? {} : { figure: c.rootPanel.figure }),
        ...(c.rootPanel.scale === undefined ? {} : { scale: c.rootPanel.scale }),
        ...(c.rootPanel.personal === undefined ? {} : { personal: c.rootPanel.personal }),
        href: `${app}/`,
        packs: c.packs.map(({ pack }) => ({ name: pack.name, citations: pack.clauses.filter((x) => x.kind === "law").map((x) => x.citation) })),
        featured: c.featured.map((f, i) => {
          const clause = c.packs[i].pack.clauses.find((x) => x.id === f.clauseId);
          return { text: f.excerpt ?? clause.quotedText, citation: clause.citation, retrievalDate: clause.retrievalDate, excerpt: f.excerpt !== undefined };
        }),
        lines: parts.apps[app],
      };
    }),
    ...(await sequenceData(configs)),
    ...controlData(),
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
  // The Root_Page has no App_Theme of its own; each Panel takes its App's accent.
  writeFileSync(join(outdir, "app.css"), `${await shellCss()}/* Generated from the App_Configs */\n${accents}\n`);
  writeFileSync(join(outdir, "index.html"), rootPageHtml(data));
  // Spec 09 R4: the Key_Page, with the API address from api/endpoint.json.
  const endpoint = JSON.parse(readFileSync(join(ROOT, "api", "endpoint.json"), "utf8"));
  const { apiPageHtml, EXAMPLE_TEXT } = await import(pathToFileURL(join(ROOT, "api", "page", "api-page.ts")).href);
  // The sample answer on the Key_Page is the engine's own answer to the curl example, so it cannot drift.
  const { loadShell, runCheckRun } = await import(pathToFileURL(join(ROOT, "skeleton", "browser", "check-run.ts")).href);
  const answer = runCheckRun(loadShell(configs.funeral, new Date().toISOString().slice(0, 10)), EXAMPLE_TEXT);
  const firstCard = answer.screen.sections[0].cards[0];
  const sampleAnswer = JSON.stringify({ app: "funeral", outcome: { screen: { summary: answer.screen.summary, sections: [{ cards: [{ number: firstCard.number, verdict: firstCard.verdict, required: firstCard.required, reason: firstCard.reason, clauses: [{ citation: firstCard.clauses[0].citation, retrieved: firstCard.clauses[0].retrieved }] }] }] } } }, null, 2);
  mkdirSync(join(outdir, "api"), { recursive: true });
  const keyBuild = await build(browserBuild("api/page/api-main.ts", join(outdir, "api", "key.js")));
  const keyOutside = Object.keys(keyBuild.metafile.inputs).map((k) => k.replaceAll("\\", "/")).filter((k) => !k.startsWith("skeleton/browser/") && !k.startsWith("api/page/"));
  if (keyOutside.length > 0) throw new Error(`the Key_Page script reads files outside skeleton/browser/ and api/page/: ${keyOutside.join(", ")}`);
  writeFileSync(join(outdir, "api", "index.html"), apiPageHtml({ baseUrl: endpoint.baseUrl, apps: APPS, repo: "https://github.com/usv240/shall", sampleAnswer }));
  return { outdir, apps: built, help: { inputs: helpInputs }, theme: { inputs: themeInputs } };
}

/**
 * Spec 08 R12.2: the 4 texts of the Root_Sequence, each read from its file. Throws when one is not found, so the
 * page cannot show a line that its file does not hold.
 */
export async function sequenceData(configs) {
  const app = APPS.find((a) => configs[a].sequence !== undefined);
  if (app === undefined) return {};
  const c = configs[app];
  const { clauseId, checkId, example } = c.sequence;
  const shipped = c.packs.find(({ pack }) => pack.clauses.some((x) => x.id === clauseId) && (pack.checks ?? []).some((k) => k.id === checkId));
  if (shipped === undefined) throw new Error(`the Root_Sequence names clause ${clauseId} and check ${checkId}, which no pack of ${app} has together`);
  const { pack } = shipped;
  const clause = pack.clauses.find((x) => x.id === clauseId);
  const source = readFileSync(join(ROOT, ...clause.sourcePath.split("/")), "utf8");
  const sentence = clause.quotedText.split(/(?<=\.)\s+/u).find((s) => /\bshall\b/u.test(s));
  if (sentence === undefined || !source.includes(sentence)) throw new Error(`the Root_Sequence clause sentence is not in ${clause.sourcePath}`);
  const specPath = `${pack.specPath}/requirements.md`;
  const tag = `[clause:${clauseId}]`;
  const ears = readFileSync(join(ROOT, ...specPath.split("/")), "utf8").split(/\r?\n/u).map((l) => l.trim()).find((l) => l.includes(tag) && l.includes("Possible_Violation"));
  if (ears === undefined) throw new Error(`no criterion in ${specPath} is tagged ${tag} and says Possible_Violation`);
  const codePath = `apps/${app}/packs/${pack.id}/index.ts`;
  const code = readFileSync(join(ROOT, ...codePath.split("/")), "utf8").split(/\r?\n/u).map((l) => l.trim());
  const idLine = code.find((l) => l.startsWith(`id: "${checkId}"`));
  const implLine = code[code.indexOf(idLine) + 1];
  const constLine = code.find((l) => l.startsWith("export const ") && l.includes(`"${clauseId}"`));
  if (idLine === undefined || implLine === undefined || !implLine.startsWith("implements:") || constLine === undefined) throw new Error(`the Root_Sequence pack lines are not in ${codePath}`);
  const imp = (p) => import(pathToFileURL(join(ROOT, ...p.split("/"))).href);
  const { loadShell, runCheckRun } = await imp("skeleton/browser/check-run.ts");
  const outcome = runCheckRun(loadShell(c, new Date().toISOString().slice(0, 10)), example);
  const card = outcome.kind === "results" ? outcome.screen.sections.flatMap((s) => s.cards).find((k) => k.checkId === checkId) : undefined;
  if (card === undefined) throw new Error("the Root_Sequence example gives no card for its check");
  return {
    sequence: {
      clause: { text: sentence, citation: clause.citation, retrieved: `Text retrieved ${clause.retrievalDate}`, path: clause.sourcePath },
      ears: { text: ears.replace(/^\d+\.\s+/u, ""), path: `.kiro/specs/${pack.specPath.split("/").pop()}/requirements.md` },
      code: { lines: [constLine, idLine, implLine], path: codePath },
      card: { reading: card.reading, verdict: card.verdict, verdictLabel: card.verdictLabel, required: card.required, reason: card.reason },
      example,
    },
  };
}

/** Spec 08 R14.3: the Negative_Control's counts, when its file exists. */
export function controlData() {
  const path = join(ROOT, "docs", "negative-control.json");
  if (!existsSync(path)) return {};
  const j = JSON.parse(readFileSync(path, "utf8"));
  return { control: { documents: j.documents, packs: j.packs, unsupported: j.unsupported_possible_violations, forbidden: j.forbidden_words, reworded: j.reworded_possible_violations } };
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
