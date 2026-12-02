// The Root_Page (spec 03 revision 2, R29.1, R29.3). A plain page with no script that links to each App.
import { DISCLAIMER, ROOT_LINK_TEXT, ROOT_SENTENCE, ROOT_TITLE } from "./shell-text.ts";
import { el, toHtml, type ViewNode } from "./view.ts";

export interface RootPageApp {
  readonly title: string;
  readonly forWhom: string;
  /** Relative to the Root_Page, such as "<app>/". */
  readonly href: string;
}

/** The Content-Security-Policy of R8.2, shared by the Apps and the Root_Page. */
export const PAGE_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'";

export function renderRootPage(apps: readonly RootPageApp[]): ViewNode {
  return el(
    "div",
    { class: "shell" },
    el("header", { class: "title-bar" }, el("h1", {}, ROOT_TITLE)),
    el(
      "main",
      { class: "root" },
      el("p", { class: "skeleton" }, ROOT_SENTENCE),
      ...apps.map((a) =>
        el("article", { class: "app-card" }, el("h2", {}, a.title), el("p", {}, a.forWhom), el("p", {}, el("a", { href: a.href }, `${ROOT_LINK_TEXT}: ${a.title}`))),
      ),
      el("p", { class: "disclaimer" }, DISCLAIMER),
    ),
  );
}

/** The whole Root_Page document. */
export function rootPageHtml(apps: readonly RootPageApp[]): string {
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
    `<body>${toHtml(renderRootPage(apps))}</body>`,
    "</html>",
    "",
  ].join("\n");
}