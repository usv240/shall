// The Root_Page (spec 03 revision 2, R29; revision 3, R38). A plain page with no script. Every word on it
// comes from this file's data or from shell-text.ts, so it holds no word about any one App.
import { OBLIGATION_RE } from "./app-config.ts";
import {
  ADD_LAW_HEADING, ADD_LAW_STEPS, DIAGRAM_HEADING, DIAGRAM_SENTENCE, DISCLAIMER, EXCERPT_NOTE, FOOTER_TEXT, HERO_LINE, OPEN_LINK,
  PART_ENGINE, PART_EXTRACTOR, PART_PACKS, PART_SETTINGS, PART_SHELL, RETRIEVED_PREFIX, ROOT_APPS_HEADING, ROOT_TITLE,
  SCOPE_HEADING, SCOPE_SENTENCES, SHARED_LABEL,
} from "./shell-text.ts";
import { el, toHtml, type ViewChild, type ViewNode } from "./view.ts";

export interface RootFeatured {
  /** The clause text shown: the whole Quoted_Text or a verbatim excerpt of it. */
  readonly text: string;
  readonly citation: string;
  readonly retrievalDate: string;
  readonly excerpt: boolean;
}

export interface RootPageApp {
  readonly title: string;
  readonly forWhom: string;
  /** Relative to the Root_Page, such as "<app>/". */
  readonly href: string;
  readonly packs: readonly { readonly name: string; readonly citations: readonly string[] }[];
  readonly featured: readonly RootFeatured[];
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

const fmt = (n: number) => n.toLocaleString("en-US");

/** The clause text with each "shall" and "must" in a mark (D25). */
export function markObligations(text: string): ViewChild[] {
  const re = new RegExp(OBLIGATION_RE.source, "gi");
  const out: ViewChild[] = [];
  let at = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    out.push(el("mark", { class: "obligation" }, m[0]));
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

const part = (name: string, lines: number) => el("li", { class: "part" }, el("span", { class: "part-name" }, name), el("span", { class: "part-lines" }, `${fmt(lines)} lines`));

export function renderRootPage(data: RootPageData): ViewNode {
  const shared = data.shared.extractor + data.shared.engine + data.shared.shell;
  return el(
    "div",
    { class: "shell" },
    el("header", { class: "title-bar" }, el("div", { class: "frame" }, el("h1", {}, ROOT_TITLE))),
    el(
      "main",
      { class: "root" },
      el(
        "section",
        { class: "hero" },
        el(
          "div",
          { class: "hero-clauses" },
          ...data.apps.flatMap((a) =>
            a.featured.map((f) =>
              el(
                "div",
                { class: "hero-item" },
                el("blockquote", { class: "hero-clause", "data-quote": "law" }, ...markObligations(f.text)),
                el("p", { class: "citation" }, f.citation),
                el("p", { class: "meta" }, `${RETRIEVED_PREFIX}${f.retrievalDate}`),
                ...(f.excerpt ? [el("p", { class: "meta" }, EXCERPT_NOTE)] : []),
              ),
            ),
          ),
        ),
        el("p", { class: "hero-line" }, HERO_LINE),
      ),
      el(
        "section",
        { class: "apps" },
        el("h2", {}, ROOT_APPS_HEADING),
        el(
          "div",
          { class: "app-cards" },
          ...data.apps.map((a) =>
            el(
              "article",
              { class: "app-card" },
              el("h3", {}, a.title),
              el("p", {}, a.forWhom),
              ...a.packs.flatMap((p) => [el("p", { class: "pack-name" }, p.name), el("ul", {}, ...p.citations.map((c) => el("li", {}, c)))]),
              el("p", {}, el("a", { class: "open", href: a.href, "aria-label": `${OPEN_LINK} ${a.title}` }, OPEN_LINK)),
            ),
          ),
        ),
      ),
      el(
        "section",
        { class: "diagram-section" },
        el("h2", {}, DIAGRAM_HEADING),
        el("p", {}, DIAGRAM_SENTENCE),
        el(
          "div",
          { class: "diagram" },
          el("p", { class: "diagram-label" }, `${SHARED_LABEL}: ${fmt(shared)} lines`),
          el("ul", { class: "diagram-shared" }, part(PART_EXTRACTOR, data.shared.extractor), part(PART_ENGINE, data.shared.engine), part(PART_SHELL, data.shared.shell)),
          el(
            "div",
            { class: "diagram-apps" },
            ...data.apps.map((a) =>
              el(
                "div",
                { class: "part-app" },
                el("h3", {}, a.title),
                el("p", { class: "diagram-label" }, `${fmt(a.lines.packs + a.lines.settings)} lines of its own`),
                el("ul", {}, part(PART_PACKS, a.lines.packs), part(PART_SETTINGS, a.lines.settings)),
              ),
            ),
          ),
        ),
      ),
      el("section", { class: "add-law" }, el("h2", {}, ADD_LAW_HEADING), el("ol", {}, ...ADD_LAW_STEPS.map((s) => el("li", {}, s)))),
      el("section", { class: "scope" }, el("h2", {}, SCOPE_HEADING), el("ul", {}, ...SCOPE_SENTENCES.map((s) => el("li", {}, s)))),
      el("p", { class: "disclaimer" }, DISCLAIMER),
    ),
    el("footer", { class: "site-footer" }, el("div", { class: "frame" }, el("p", {}, FOOTER_TEXT))),
  );
}

/** The whole Root_Page document. */
export function rootPageHtml(data: RootPageData): string {
  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<meta http-equiv="Content-Security-Policy" content="${PAGE_CSP}">`,
    '<meta name="referrer" content="no-referrer">',
    `<title>${toHtml(ROOT_TITLE)}</title>`,
    '<link rel="stylesheet" href="app.css">',
    "</head>",
    `<body>${toHtml(renderRootPage(data))}</body>`,
    "</html>",
    "",
  ].join("\n");
}
