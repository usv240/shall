// Spec 03 revision 2, the root page and the site build (Requirement 29).
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ADD_LAW_STEPS, DIAGRAM_HEADING, DISCLAIMER, HERO_LINE, KIROWEEN_LINE, ROOT_DOC_TITLE, ROOT_HEADLINE, ROOT_LEAD, SCOPE_SENTENCES } from "../../browser/shell-text.ts";
import { buildSite } from "../../../scripts/build-site.mjs";
import { shellCss } from "../../../scripts/build-app.mjs";
import { toHtml } from "../../browser/view.ts";
import { withoutIcon } from "./page-icon.ts";
import { apps, ROOT } from "./shipped-packs.ts";

const tmp = mkdtempSync(join(tmpdir(), "shall-site-"));
const out = join(tmp, "dist");
const raw = (rel: string) => readFileSync(join(out, rel), "utf8");
/** Revision 4: the HTML without its Info_Buttons, which hold no text (D27), so the earlier checks read the same words. */
const INFO_HTML = /<span class="info"><button type="button" class="info-button" aria-label="About [^"]+" data-info="[^"]+"><\/button><span class="info-tip" role="status"><\/span><\/span>/g;
const read = (rel: string) => raw(rel).replace(INFO_HTML, "");

describe("R29: the site", () => {
  let metas: Record<string, { inputs: string[] }> = {};
  let help: { inputs: string[] } = { inputs: [] };
  let theme: { inputs: string[] } = { inputs: [] };
  beforeAll(async () => {
    const built = await buildSite({ outdir: out });
    metas = built.apps;
    help = built.help;
    theme = built.theme;
  }, 180_000);
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));

  it("R29.1: the root page shows one skeleton, two apps, with a card and a link per App", () => {
    const html = read("index.html");
    // Changed in revision 3: the cards sit under "One skeleton, two apps". Changed in revision 5 (R54.1): the level 1
    // heading is "Hold a document up to the law", and each App has a Panel with its own heading, moment and action link.
    expect(html).toMatch(/<h1>Hold a document up to the law<\/h1>/);
    expect(html).toMatch(/<h2>One skeleton, two apps<\/h2>/);
    expect(raw("index.html")).toMatch(/<h2>One skeleton, two apps<span class="info">/);
    expect(apps).toHaveLength(2);
    const panels = [...html.matchAll(/<article class="panel" data-app="([a-z-]+)">([\s\S]*?)<\/article>/g)].map((m) => [m[1]!, m[2]!] as const);
    expect(panels.map((p) => p[0])).toEqual(["funeral", "pay-range"]);
    for (const [slug, panel] of panels) {
      const a = apps.find((x) => x.packs[0].pack.id === (slug === "funeral" ? "ftc-funeral-rule" : "ca-lab-432-3"))!;
      expect(panel).toContain(`<h3>${toHtml(a.rootPanel.heading)}</h3>`);
      expect(panel).toContain(`<p class="moment">${toHtml(a.rootPanel.moment)}</p>`);
      expect(panel).toContain(`<a class="action" href="${slug}/">${toHtml(a.rootPanel.action)}</a>`);
    }
  });
  it("R29.3: the root page carries the CSP, loads only the Help_Script and loads only files in dist", () => {
    // The page icon is inline, before the CSP, so it loads nothing and the browser asks for no /favicon.ico.
    const page = read("index.html");
    expect(page.indexOf('<link rel="icon" href="data:image/svg+xml,')).toBeGreaterThan(-1);
    expect(page.indexOf('<link rel="icon"')).toBeLessThan(page.indexOf("Content-Security-Policy"));
    const html = withoutIcon(page);
    expect(html).toContain(`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'">`);
    // Changed in revision 4 (D28): one script, the Help_Script, from dist/, built from skeleton/browser/ only.
    // Changed in revision 5 (R47.3): the Theme_Script comes first.
    expect([...html.matchAll(/<script[^>]*>/g)].map((m) => m[0])).toEqual(['<script src="theme.js">', '<script src="help.js">']);
    // Changed in revision 5 (R48.1): the only address to another site is the Fact's source, a plain link that makes no request.
    // Spec 08 R4: and the sources of the opening figure and the scale lines.
    // Spec 09 R6.2: and the owner's line and the field study lines.
    const facts = apps.flatMap((a) => [a.fact, a.rootPanel.figure, a.rootPanel.scale, a.rootPanel.personal, a.lead].flatMap((f) => (f === undefined ? [] : [f.sourceHref])));
    const withoutFacts = facts.reduce((h, f) => h.replaceAll(`<a href="${toHtml(f)}" rel="noreferrer">`, "<a>"), html);
    expect(withoutFacts.replace('<script src="theme.js"></script>', "").replace('<script src="help.js"></script>', "")).not.toMatch(/<script|\sstyle=|https?:|\/\//);
    expect(existsSync(join(out, "theme.js"))).toBe(true);
    for (const f of theme.inputs) expect(f.startsWith("skeleton/browser/"), f).toBe(true);
    expect(read("theme.js")).not.toMatch(/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|indexedDB|\.cookie\b/);
    expect(existsSync(join(out, "help.js"))).toBe(true);
    expect(help.inputs.length).toBeGreaterThan(0);
    for (const f of help.inputs) expect(f.startsWith("skeleton/browser/"), f).toBe(true);
    expect(read("help.js")).not.toMatch(/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|indexedDB|\.cookie\b/);
    for (const m of html.matchAll(/<link [^>]*href="([^"]+)"/g)) expect(existsSync(join(out, m[1]!)), m[1]).toBe(true);
    for (const m of html.matchAll(/<a [^>]*href="([^"]+)"/g)) if (!m[1]!.startsWith("https://")) expect(existsSync(join(out, m[1]!, "index.html")), m[1]).toBe(true);
  });
  it("R38.1: the root page shows its parts in order", () => {
    // Changed in revision 5: the order is that of R54.1, which "R54.1: ..." checks; here the clauses and packs of each App.
    const html = read("index.html");
    expect(html.split(toHtml(DISCLAIMER)).length - 1).toBe(1);
    expect(HERO_LINE).toBe("Each clause says what a business shall do. Shall checks whether the document does.");
    // Each App's Featured_Clauses, with shall and must marked, the citation and the retrieval date.
    for (const a of apps) {
      a.featured.forEach((f, i) => {
        const clause = a.packs[i]!.pack.clauses.find((c) => c.id === f.clauseId)!;
        const shown = f.excerpt ?? clause.quotedText;
        const marked = toHtml(shown).replace(/\b(shall|must)\b/gi, '<mark class="obligation">$1</mark>');
        expect(html, clause.citation).toContain(marked);
        expect(html).toContain(`<p class="citation">${toHtml(clause.citation)}</p>`);
      });
      for (const { pack } of a.packs) {
        expect(html).toContain(toHtml(pack.name));
        for (const c of pack.clauses.filter((x) => x.kind === "law")) expect(html).toContain(`<li>${toHtml(c.citation)}</li>`);
      }
    }
    expect(html).toContain("Text retrieved 2026-11-15");
    // Changed in revision 5 (R54.2): no "Open" link.
    expect(html).not.toMatch(/>Open</);
  });
  it("R38.3: the diagram shows each Skeleton_Part with its line count from the bundled files", () => {
    const html = read("index.html");
    expect(html).not.toMatch(/<img|<svg|<canvas/);
    const lines = (rel: string) => readFileSync(join(ROOT, rel), "utf8").replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n").length;
    const fmt = (n: number) => n.toLocaleString("en-US");
    const count = (files: Iterable<string>) => [...files].reduce((s, f) => s + lines(f), 0);
    const inputs = new Map(Object.entries(metas).map(([app, m]) => [app, m.inputs]));
    const shared = new Set([...inputs.values()].flat());
    const extractor = [...shared].filter((f) => f.startsWith("skeleton/src/extract/"));
    const engine = [...shared].filter((f) => f.startsWith("skeleton/src/") && !f.startsWith("skeleton/src/extract/"));
    const shell = [...[...shared].filter((f) => f.startsWith("skeleton/browser/")), "skeleton/browser/shell.css"];
    expect(extractor.length).toBeGreaterThan(0);
    expect(engine.length).toBeGreaterThan(0);
    for (const [name, files] of [["Extractor", extractor], ["Check engine", engine], ["Browser shell", shell]] as const) {
      expect(html, name).toContain(`<span class="part-name">${name}</span><span class="part-lines">${fmt(count(files))} lines</span>`);
    }
    for (const [app, files] of inputs) {
      const packs = files.filter((f) => f.startsWith(`apps/${app}/packs/`));
      // Spec 08 R9.1: the App_Theme counts as page settings.
      const settings = [...files.filter((f) => f.startsWith(`apps/${app}/src/`)), `apps/${app}/index.html`, `apps/${app}/src/theme.css`];
      expect(packs.length, app).toBeGreaterThan(0);
      expect(html, app).toContain(`<span class="part-name">Rule packs</span><span class="part-lines">${fmt(count(packs))} lines</span>`);
      expect(html, app).toContain(`<span class="part-name">Page settings</span><span class="part-lines">${fmt(count(settings))} lines</span>`);
    }
  });
  it("R38.4: the four steps equal the README's Add a law section", () => {
    const readme = readFileSync(join(ROOT, "README.md"), "utf8").replace(/\r\n/g, "\n");
    const sec = readme.slice(readme.indexOf("## Add a law\n"), readme.indexOf("\n## ", readme.indexOf("## Add a law\n") + 1));
    const steps = [...sec.matchAll(/^\d\. (.+)$/gm)].map((m) => m[1]!.replace(/`/g, ""));
    expect(steps).toHaveLength(4);
    expect([...ADD_LAW_STEPS]).toEqual(steps);
    const html = read("index.html");
    for (const s of ADD_LAW_STEPS) expect(html).toContain(`<li>${toHtml(s)}</li>`);
  });
  it("R38.5: the root page loads the shared styles with the colour sets and the type scale", async () => {
    const html = read("index.html");
    expect(html).toContain('<link rel="stylesheet" href="app.css">');
    // Changed in revision 5 (R54.3): the Root_Page's own copy ends with the block generated from the App_Configs.
    // Revision 5 (task 18.8): every page loads the shared styles with white space and comments removed.
    const css = await shellCss();
    expect(read("app.css").startsWith(css)).toBe(true);
    // Spec 08 R9.1: each App's copy is the shared styles with its App_Theme after them.
    for (const app of ["funeral", "pay-range"]) {
      expect(read(`${app}/app.css`)).toBe(await shellCss(app));
      expect(read(`${app}/app.css`).startsWith(css.slice(0, -1))).toBe(true);
    }
    expect(css).toContain("--size-display:");
    expect(read("app.css")).toMatch(/--size-display:/);
  });
  const LEAD = "Paste a funeral home's price list or a job posting. Shall reads it against named clauses of the law, quotes the words each result rests on, and keeps your text in this page.";
  it("R54.1: the root page shows its parts in order", () => {
    const html = read("index.html");
    const at = (s: string, from = 0) => {
      const i = html.indexOf(s, from);
      expect(i, s).toBeGreaterThan(-1);
      return i;
    };
    const header = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
    expect(header).toMatch(/^<header class="band" data-voice="ui"><div class="frame"><div class="band-top"><span class="wordmark">Shall<\/span><button id="theme-toggle"/);
    // Spec 08 R4.1, R12, R14: the figure opens the page; the sequence and the refusal counts follow the Panels.
    // Changed in spec 09 R6.2: the owner's line, the figure, the field study, the scale, then the title and the actions.
    // Changed in the design sprint (taste: a clear title and one dominant image on the first screen): the owner's line,
    // the title, the moment, the lead and the actions, then the field study drawing and the scale, then the FTC figure.
    const fig = apps.find((a) => a.rootPanel.figure !== undefined)!;
    const order = [
      at('<span class="wordmark">Shall</span>'), at('id="theme-toggle"'), at(`<p class="personal-line">${toHtml(fig.rootPanel.personal!.text)}</p>`), at(`<h1>${ROOT_HEADLINE}</h1>`), at(`<p class="moment">${toHtml(fig.rootPanel.moment)}</p>`), at(`<p class="root-lead">${toHtml(LEAD)}</p>`), at('<p class="root-actions">'), at('<a class="api-link" href="api/">'), at('<section class="measured"'), at('<div class="unit-chart" role="img"'), at('<section class="scale"'), at(`<p class="figure">${toHtml(fig.rootPanel.figure!.figure)}</p>`),
      at('<main class="root">'), at('id="guide"'), at("<h2>One skeleton, two apps</h2>"), at('<article class="panel" data-app="funeral">'), at('<article class="panel" data-app="pay-range">'),
      at('<h2 id="sequence-heading">'), at(toHtml(HERO_LINE)), at('<section class="control">'), at(`<h2>${DIAGRAM_HEADING}</h2>`), at("<h2>Add a law in four steps</h2>"), at(toHtml(SCOPE_SENTENCES[0])), at(toHtml(DISCLAIMER)), at("<footer"),
    ];    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(ROOT_HEADLINE).toBe("Hold a document up to the law");
    // The lead sentence as approved, built from ROOT_LEAD and each App's rootPanel.document (R1.6 keeps App words out of the skeleton).
    expect(ROOT_LEAD.replace("<documents>", apps.map((a) => a.rootPanel.document).join(" or "))).toBe(LEAD);
    // Inside each Panel: heading, moment, fact (funeral), action link, clauses, packs.
    for (const m of html.matchAll(/<article class="panel" data-app="([a-z-]+)">([\s\S]*?)<\/article>/g)) {
      const a = apps.find((x) => x.packs[0].pack.id === (m[1] === "funeral" ? "ftc-funeral-rule" : "ca-lab-432-3"))!;
      const p = m[2]!;
      const pos = [p.indexOf("<h3>"), ...(a.lead === undefined ? [] : [p.indexOf('<p class="panel-figure">')]), p.indexOf('<p class="moment">'), p.indexOf('<a class="action"'), p.indexOf("<blockquote"), p.indexOf('<p class="pack-name">')];
      for (const x of pos) expect(x, m[1]).toBeGreaterThan(-1);
      expect([...pos].sort((x, y) => x - y)).toEqual(pos);
      // Spec 08 R4.3: the Panel shows its App's own figure; the App's fact stays on the App page.
      if (a.lead !== undefined) expect(p).toContain(`<p class="panel-figure"><span class="panel-figure-number">${toHtml(a.lead.figure)}</span> ${toHtml(a.lead.text)}</p>`);
      expect(p).not.toContain('class="fact"');
    }
  });
  it("R54.2: the root page title and the panel action links", () => {
    expect(raw("index.html")).toContain(`<title>${toHtml(ROOT_DOC_TITLE)}</title>`);
    expect(ROOT_DOC_TITLE).toBe("Shall: hold a document up to the law");
    // Each action link is followed by its Info_Button (R41.8).
    // Spec 08 R4.1, R7.2: one action link per App in the opening and one on each Panel, with no Info_Button.
    expect([...raw("index.html").matchAll(/<p class="panel-action"><a class="action" href="[a-z-]+\/">[^<]+<\/a><\/p>/g)]).toHaveLength(2);
    expect([...raw("index.html").matchAll(/<a class="action" href="[a-z-]+\/" data-app="[a-z-]+">[^<]+<\/a>/g)]).toHaveLength(2);
  });
  it("R54.3: the panel accents are generated from the App_Configs", () => {
    const css = read("app.css");
    const block = css.slice(css.indexOf("/* Generated from the App_Configs */"));
    expect(css.indexOf("/* Generated from the App_Configs */")).toBeGreaterThan(0);
    const accent = (id: string) => apps.find((x) => x.packs[0].pack.id === id)!.accentColour;
    expect(block).toContain(`.panel[data-app="funeral"] { --panel: ${accent("ftc-funeral-rule")}; }`);
    expect(block).toContain(`.panel[data-app="pay-range"] { --panel: ${accent("ca-lab-432-3")}; }`);
    expect(accent("ftc-funeral-rule")).toBe("#3B5B7A");
    expect(accent("ca-lab-432-3")).toBe("#2F5D50");
    // No skeleton code names an App: the block exists only in the built copy.
    expect(readFileSync(join(ROOT, "skeleton/browser/shell.css"), "utf8")).not.toMatch(/data-app="/);
  });
  it("R54.4: the skeleton plate has a spine of 3 parts and 2 limbs with the line counts", () => {
    const html = read("index.html");
    const plate = html.slice(html.indexOf('<div class="diagram">'), html.indexOf('<section class="add-law">'));
    const parts = [...plate.matchAll(/<(div) class="(limb|spine)"( data-side="(left|right)")?>/g)].map((m) => `${m[2]}${m[4] ? `:${m[4]}` : ""}`);
    expect(parts).toEqual(["limb:left", "spine", "limb:right"]);
    const spine = plate.slice(plate.indexOf('<div class="spine">'), plate.indexOf('<div class="limb" data-side="right">'));
    expect([...spine.matchAll(/<li class="part vertebra">/g)]).toHaveLength(3);
    for (const n of ["Extractor", "Check engine", "Browser shell"]) expect(spine).toContain(`<span class="part-name">${n}</span>`);
    for (const side of ["left", "right"]) {
      const limb = plate.slice(plate.indexOf(`<div class="limb" data-side="${side}">`));
      expect(limb).toMatch(/^<div class="limb" data-side="(left|right)"><h3>[^<]+<\/h3><p class="diagram-label">[\d,]+ lines of its own<\/p><ul><li class="part"><span class="part-name">Rule packs<\/span>/);
    }
  });
  it("R54.5: the footer names Kiroween", () => {
    const html = read("index.html");
    const footer = html.slice(html.indexOf("<footer"));
    expect(footer).toContain(`<p>${toHtml(KIROWEEN_LINE)}</p>`);
    expect(KIROWEEN_LINE).toBe("Made for Kiroween 2026, in the Skeleton Crew category.");
  });
  it("R29.4: each App is written to dist/<app> with its three files", () => {
    // Changed in revision 4 (D28): the Help_Script sits beside the Root_Page.
    // Changed in revision 5 (R47.3): the Theme_Script sits beside the Root_Page and in each App folder.
    // Spec 09 R4: and the Key_Page in api/.
    expect(readdirSync(out).sort()).toEqual(["api", "app.css", "funeral", "help.js", "index.html", "pay-range", "theme.js"]);
    expect(readdirSync(join(out, "api")).sort()).toEqual(["index.html", "key.js"]);
    for (const app of ["funeral", "pay-range"]) expect(readdirSync(join(out, app)).sort()).toEqual(["app.css", "app.js", "index.html", "pdf", "theme.js"]);
  });
  it("R47.2: the root page header holds the Night reading toggle and loads the Theme_Script first", () => {
    const html = raw("index.html");
    const header = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
    expect(header).toContain('<button id="theme-toggle" class="theme-toggle" type="button" data-night="false" data-label-night="Night reading" data-label-day="Day reading">Night reading</button>');
    expect(html.split('id="theme-toggle"').length - 1).toBe(1);
    const head = html.slice(0, html.indexOf("</head>"));
    expect(head.indexOf('<script src="theme.js"></script>')).toBeGreaterThan(-1);
    expect(head.indexOf('<script src="theme.js"></script>')).toBeLessThan(head.indexOf('<script src="help.js"></script>'));
    expect(head).not.toMatch(/theme\.js"[^>]*defer/);
    // The Theme_Script holds only the boot code and the flag reader.
    expect(theme.inputs.sort()).toEqual(["skeleton/browser/prefs.ts", "skeleton/browser/theme-boot.ts"]);
  });
});