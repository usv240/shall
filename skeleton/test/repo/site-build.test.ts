// Spec 03 revision 2, the root page and the site build (Requirement 29).
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ADD_LAW_STEPS, DISCLAIMER, HERO_LINE, SCOPE_SENTENCES } from "../../browser/shell-text.ts";
import { buildSite } from "../../../scripts/build-site.mjs";
import { toHtml } from "../../browser/view.ts";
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
    // Changed in revision 3: the level 1 heading is "Shall", and the cards sit under "One skeleton, two apps".
    expect(html).toMatch(/<h1>Shall<\/h1>/);
    expect(html).toMatch(/<h2>One skeleton, two apps<\/h2>/);
    expect(raw("index.html")).toMatch(/<h2>One skeleton, two apps<span class="info">/);
    expect(apps).toHaveLength(2);
    const cards = [...html.matchAll(/<article class="app-card">([\s\S]*?)<\/article>/g)].map((m) => m[1]!);
    expect(cards).toHaveLength(2);
    for (const [i, slug] of [[0, "funeral"], [1, "pay-range"]] as const) {
      const a = apps.find((x) => x.packs[0].pack.id === (slug === "funeral" ? "ftc-funeral-rule" : "ca-lab-432-3"))!;
      const card = cards[i]!;
      expect(card).toContain(toHtml(a.title));
      expect(card).toContain(toHtml(a.forWhom));
      expect(card).toContain(`href="${slug}/"`);
    }
  });
  it("R29.3: the root page carries the CSP, loads only the Help_Script and loads only files in dist", () => {
    const html = read("index.html");
    expect(html).toContain(`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'">`);
    // Changed in revision 4 (D28): one script, the Help_Script, from dist/, built from skeleton/browser/ only.
    // Changed in revision 5 (R47.3): the Theme_Script comes first.
    expect([...html.matchAll(/<script[^>]*>/g)].map((m) => m[0])).toEqual(['<script src="theme.js">', '<script src="help.js">']);
    expect(html.replace('<script src="theme.js"></script>', "").replace('<script src="help.js"></script>', "")).not.toMatch(/<script|\sstyle=|https?:|\/\//);
    expect(existsSync(join(out, "theme.js"))).toBe(true);
    for (const f of theme.inputs) expect(f.startsWith("skeleton/browser/"), f).toBe(true);
    expect(read("theme.js")).not.toMatch(/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|indexedDB|\.cookie\b/);
    expect(existsSync(join(out, "help.js"))).toBe(true);
    expect(help.inputs.length).toBeGreaterThan(0);
    for (const f of help.inputs) expect(f.startsWith("skeleton/browser/"), f).toBe(true);
    expect(read("help.js")).not.toMatch(/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|indexedDB|\.cookie\b/);
    for (const m of html.matchAll(/<link [^>]*href="([^"]+)"/g)) expect(existsSync(join(out, m[1]!)), m[1]).toBe(true);
    for (const m of html.matchAll(/<a [^>]*href="([^"]+)"/g)) expect(existsSync(join(out, m[1]!, "index.html")), m[1]).toBe(true);
  });
  it("R38.1: the root page shows its parts in order", () => {
    const html = read("index.html");
    const at = (s: string) => {
      const i = html.indexOf(s);
      expect(i, s).toBeGreaterThan(-1);
      return i;
    };
    const order = [at("<h1>Shall</h1>"), at('class="hero"'), at(toHtml(HERO_LINE)), at("<h2>One skeleton, two apps</h2>"), at("<h2>One skeleton</h2>"), at("<h2>Add a law in four steps</h2>"), at(toHtml(SCOPE_SENTENCES[0])), at(toHtml(DISCLAIMER))];
    expect([...order].sort((a, b) => a - b)).toEqual(order);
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
    const cards = [...html.matchAll(/<article class="app-card">([\s\S]*?)<\/article>/g)].map((m) => m[1]!);
    for (const card of cards) expect(card).toMatch(/<a class="open" href="[a-z-]+\/" aria-label="Open [^"]+">Open<\/a>/);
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
      const settings = [...files.filter((f) => f.startsWith(`apps/${app}/src/`)), `apps/${app}/index.html`];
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
  it("R38.5: the root page loads the shared styles with the colour sets and the type scale", () => {
    const html = read("index.html");
    expect(html).toContain('<link rel="stylesheet" href="app.css">');
    expect(read("app.css")).toBe(readFileSync(join(ROOT, "skeleton/browser/shell.css"), "utf8"));
    expect(read("app.css")).toMatch(/--size-display:/);
  });
  it("R29.4: each App is written to dist/<app> with its three files", () => {
    // Changed in revision 4 (D28): the Help_Script sits beside the Root_Page.
    // Changed in revision 5 (R47.3): the Theme_Script sits beside the Root_Page and in each App folder.
    expect(readdirSync(out).sort()).toEqual(["app.css", "funeral", "help.js", "index.html", "pay-range", "theme.js"]);
    for (const app of ["funeral", "pay-range"]) expect(readdirSync(join(out, app)).sort()).toEqual(["app.css", "app.js", "index.html", "theme.js"]);
  });
  it("R47.2: the root page header holds the Night reading toggle and loads the Theme_Script first", () => {
    const html = raw("index.html");
    const header = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
    expect(header).toContain('<button id="theme-toggle" class="theme-toggle" type="button" aria-pressed="false">Night reading</button>');
    expect(html.split('id="theme-toggle"').length - 1).toBe(1);
    const head = html.slice(0, html.indexOf("</head>"));
    expect(head.indexOf('<script src="theme.js"></script>')).toBeGreaterThan(-1);
    expect(head.indexOf('<script src="theme.js"></script>')).toBeLessThan(head.indexOf('<script src="help.js"></script>'));
    expect(head).not.toMatch(/theme\.js"[^>]*defer/);
    // The Theme_Script holds only the boot code and the flag reader.
    expect(theme.inputs.sort()).toEqual(["skeleton/browser/prefs.ts", "skeleton/browser/theme-boot.ts"]);
  });
});