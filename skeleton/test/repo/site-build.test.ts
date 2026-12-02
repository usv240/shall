// Spec 03 revision 2, the root page and the site build (Requirement 29).
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildSite } from "../../../scripts/build-site.mjs";
import { toHtml } from "../../browser/view.ts";
import { apps } from "./shipped-packs.ts";

const tmp = mkdtempSync(join(tmpdir(), "shall-site-"));
const out = join(tmp, "dist");
const read = (rel: string) => readFileSync(join(out, rel), "utf8");

describe("R29: the site", () => {
  beforeAll(async () => {
    await buildSite({ outdir: out });
  }, 180_000);
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));

  it("R29.1: the root page shows one skeleton, two apps, with a card and a link per App", () => {
    const html = read("index.html");
    expect(html).toMatch(/<h1>One skeleton, two apps<\/h1>/);
    expect(html).toMatch(/<p class="skeleton">[^<]+\.<\/p>/);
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
  it("R29.3: the root page carries the CSP, loads no script and loads only files in dist", () => {
    const html = read("index.html");
    expect(html).toContain(`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'">`);
    expect(html).not.toMatch(/<script|\sstyle=|https?:|\/\//);
    for (const m of html.matchAll(/<link [^>]*href="([^"]+)"/g)) expect(existsSync(join(out, m[1]!)), m[1]).toBe(true);
    for (const m of html.matchAll(/<a [^>]*href="([^"]+)"/g)) expect(existsSync(join(out, m[1]!, "index.html")), m[1]).toBe(true);
  });
  it("R29.4: each App is written to dist/<app> with its three files", () => {
    expect(readdirSync(out).sort()).toEqual(["app.css", "funeral", "index.html", "pay-range"]);
    for (const app of ["funeral", "pay-range"]) expect(readdirSync(join(out, app)).sort()).toEqual(["app.css", "app.js", "index.html"]);
  });
});