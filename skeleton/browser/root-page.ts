// The Root_Page (spec 03 revision 2, R29; revision 3, R38; revision 5, R54). Every word on it comes from this
// file's data, which the Site_Build reads from the App_Configs, or from shell-text.ts, so it holds no word about any one App.
import type { Fact } from "./app-config.ts";
import { markObligations, renderFeatured, type FeaturedView } from "./featured.ts";
import {
  ADD_LAW_HEADING, ADD_LAW_STEPS, DIAGRAM_HEADING, DIAGRAM_SENTENCE, DISCLAIMER, FACT_SOURCE, FOOTER_TEXT, HERO_LINE, KIROWEEN_LINE,
  PART_ENGINE, PART_EXTRACTOR, ROOT_GUIDE_STEPS, PART_PACKS, PART_SETTINGS, PART_SHELL, ROOT_APPS_HEADING, ROOT_DOC_TITLE, ROOT_HEADLINE,
  ROOT_LEAD, SCOPE_HEADING, SCOPE_SENTENCES, SHARED_LABEL, WORDMARK,
} from "./shell-text.ts";
import { renderGuide, themeToggle } from "./guide.ts";
import { infoFor, rootInfoFor } from "./info.ts";
import { el, toHtml, type ViewChild, type ViewNode } from "./view.ts";

/** Revision 5: the marked Featured_Clauses live in featured.ts, which the App pages use too. */
export { markObligations };

/** The clause shown on the Root_Page (revision 3). */
export type RootFeatured = FeaturedView;

export interface RootPageApp {
  /** The App's folder name, such as "<app>"; the Panel's data-app (R54.3). */
  readonly slug: string;
  /** The App's document, for the lead sentence (R54.1). */
  readonly document: string;
  /** The App_Config's rootPanel (R54.1). */
  readonly heading: string;
  readonly moment: string;
  readonly action: string;
  readonly fact?: Fact;
  /** Relative to the Root_Page, such as "<app>/". */
  readonly href: string;
  readonly packs: readonly { readonly name: string; readonly citations: readonly string[] }[];
  readonly featured: readonly FeaturedView[];
  /** Lines of the App's own bundled files (R38.3). */
  readonly lines: { readonly packs: number; readonly settings: number };
}

export interface RootPageData {
  readonly apps: readonly RootPageApp[];
  /** Lines of the shared bundled files (R38.3). */
  readonly shared: { readonly extractor: number; readonly engine: number; readonly shell: number };
}

/** The Content-Security-Policy of R8.2, shared by the Apps and the Root_Page. */
export const PAGE_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'";

/**
 * The page icon: a small ghost in the shell accent, inline as a data: address, so the browser asks for no
 * /favicon.ico and no file outside the page. Each App's index.html has the same icon in its own accent.
 */
export const ROOT_ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='%233B4A5C' fill-rule='evenodd' d='M8 1a6 6 0 0 0-6 6v8l2-2 2 2 2-2 2 2 2-2 2 2V7a6 6 0 0 0-6-6zM5 6h2v2H5zm4 0h2v2H9z'/%3E%3C/svg%3E";

const fmt = (n: number) => n.toLocaleString("en-US");

type PartKey = "part_extractor" | "part_engine" | "part_shell" | "part_packs" | "part_settings";
const part = (name: string, key: PartKey, lines: number, cls = "part") =>
  el("li", { class: cls }, el("span", { class: "part-name" }, name, rootInfoFor(key)), el("span", { class: "part-lines" }, `${fmt(lines)} lines`, rootInfoFor("lines")));
/** R41.8: the Add-a-law step with an Info_Button after each term it names. */
const STEP_TERMS = [
  ["Pack_Spec", "pack_spec"],
  ["EARS requirement", "ears"],
  ["extraction plan", "extraction_plan"],
] as const;
function step(s: string): ViewNode {
  const out: ViewChild[] = [];
  let rest = s;
  for (const [term, key] of STEP_TERMS) {
    const at = rest.indexOf(term);
    if (at < 0) continue;
    out.push(rest.slice(0, at + term.length), rootInfoFor(key));
    rest = rest.slice(at + term.length);
  }
  if (rest !== "") out.push(rest);
  return el("li", {}, ...out);
}

/** R54.1: one Panel per App, in its accent (set by the generated block of R54.3). */
function panel(a: RootPageApp): ViewNode {
  return el(
    "article",
    { class: "panel", "data-app": a.slug },
    el("h3", {}, a.heading, rootInfoFor("app")),
    el("p", { class: "moment" }, a.moment),
    ...(a.fact === undefined ? [] : [el("p", { class: "fact" }, `${a.fact.text} ${FACT_SOURCE} `, el("a", { href: a.fact.sourceHref, rel: "noreferrer" }, a.fact.source))]),
    el("p", { class: "panel-action" }, el("a", { class: "action", href: a.href }, a.action), rootInfoFor("open")),
    ...a.featured.map(renderFeatured),
    ...a.packs.flatMap((p) => [el("p", { class: "pack-name" }, p.name, infoFor("pack")), el("ul", {}, ...p.citations.map((c) => el("li", {}, c)))]),
  );
}

/** R54.4, D40: the shared parts as a spine, the 2 Apps as limbs. */
function limb(a: RootPageApp, side: "left" | "right"): ViewNode {
  return el(
    "div",
    { class: "limb", "data-side": side },
    el("h3", {}, a.heading, rootInfoFor("app_parts")),
    el("p", { class: "diagram-label" }, `${fmt(a.lines.packs + a.lines.settings)} lines of its own`, rootInfoFor("own_lines")),
    el("ul", {}, part(PART_PACKS, "part_packs", a.lines.packs), part(PART_SETTINGS, "part_settings", a.lines.settings)),
  );
}

export function renderRootPage(data: RootPageData): ViewNode {
  const shared = data.shared.extractor + data.shared.engine + data.shared.shell;
  const [first, ...rest] = data.apps;
  return el(
    "div",
    { class: "shell" },
    el(
      "header",
      { class: "band", "data-voice": "ui" },
      el(
        "div",
        { class: "frame" },
        el("div", { class: "band-top" }, el("span", { class: "wordmark" }, WORDMARK), themeToggle()),
        el("div", { class: "band-body" }, el("div", { class: "band-words" }, el("h1", {}, ROOT_HEADLINE), el("p", { class: "moment" }, ROOT_LEAD.replace("<documents>", data.apps.map((a) => a.document).join(" or "))))),
      ),
    ),
    el(
      "main",
      { class: "root" },
      // R42.1: first in the main content. The Help_Script hides it before the first paint once closed (R42.3).
      renderGuide(ROOT_GUIDE_STEPS),
      el("section", { class: "apps" }, el("h2", {}, ROOT_APPS_HEADING, rootInfoFor("apps")), el("div", { class: "panels" }, ...data.apps.map(panel))),
      el("p", { class: "hero-line" }, HERO_LINE, rootInfoFor("obligation")),
      el(
        "section",
        { class: "diagram-section" },
        el("h2", {}, DIAGRAM_HEADING, rootInfoFor("diagram")),
        el("p", {}, DIAGRAM_SENTENCE),
        el(
          "div",
          { class: "diagram" },
          ...(first === undefined ? [] : [limb(first, "left")]),
          el(
            "div",
            { class: "spine" },
            el("p", { class: "diagram-label" }, `${SHARED_LABEL}: ${fmt(shared)} lines`, rootInfoFor("shared_lines")),
            el(
              "ul",
              { class: "vertebrae" },
              part(PART_EXTRACTOR, "part_extractor", data.shared.extractor, "part vertebra"),
              part(PART_ENGINE, "part_engine", data.shared.engine, "part vertebra"),
              part(PART_SHELL, "part_shell", data.shared.shell, "part vertebra"),
            ),
          ),
          ...rest.map((a) => limb(a, "right")),
        ),
      ),
      el("section", { class: "add-law" }, el("h2", {}, ADD_LAW_HEADING, rootInfoFor("add_law")), el("ol", {}, ...ADD_LAW_STEPS.map(step))),
      el("section", { class: "scope" }, el("h2", {}, SCOPE_HEADING, infoFor("scope")), el("ul", {}, ...SCOPE_SENTENCES.map((s) => el("li", {}, s)))),
      el("p", { class: "disclaimer" }, DISCLAIMER, infoFor("disclaimer")),
    ),
    el("footer", { class: "site-footer" }, el("div", { class: "frame" }, el("p", {}, FOOTER_TEXT), el("p", {}, KIROWEEN_LINE))),
  );
}

/** The whole Root_Page document. */
export function rootPageHtml(data: RootPageData): string {
  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    // The icon comes before the CSP, which allows images from 'self' only, so the data: address is not refused.
    `<link rel="icon" href="${ROOT_ICON}">`,
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<meta http-equiv="Content-Security-Policy" content="${PAGE_CSP}">`,
    '<meta name="referrer" content="no-referrer">',
    `<title>${toHtml(ROOT_DOC_TITLE)}</title>`,
    '<link rel="stylesheet" href="app.css">',
    // R47.3: the Theme_Script first, so the Night_Set is in place before the first paint.
    '<script src="theme.js"></script>',
    // D28: the Help_Script, without defer, so a closed Guide is hidden before the first paint.
    '<script src="help.js"></script>',
    "</head>",
    `<body>${toHtml(renderRootPage(data))}</body>`,
    "</html>",
    "",
  ].join("\n");
}
