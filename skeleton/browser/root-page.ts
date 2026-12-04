// The Root_Page (spec 03 revision 2, R29; revision 3, R38; revision 5, R54; spec 08 R4, R12, R14). Every word on it
// comes from this file's data, which the Site_Build reads from the App_Configs and the repository's files, or from
// shell-text.ts, so it holds no word about any one App.
import type { Fact, LeadFigure } from "./app-config.ts";
import { markObligations, renderFeatured, type FeaturedView } from "./featured.ts";
import {
  ADD_LAW_HEADING, ADD_LAW_STEPS, API_LINK, MEASURED_HEADING, CONTROL_HEADING, CONTROL_RERUN, CONTROL_TEXT, DIAGRAM_HEADING, DIAGRAM_SENTENCE, DISCLAIMER, FACT_SOURCE, FOOTER_TEXT, HERO_LINE, KIROWEEN_LINE, LEAD_SOURCE,
  PART_ENGINE, PART_EXTRACTOR, ROOT_GUIDE_STEPS, PART_PACKS, PART_SETTINGS, PART_SHELL, REQUIRED_PREFIX, ROOT_APPS_HEADING, ROOT_DOC_TITLE, ROOT_HEADLINE,
  ROOT_LEAD, SCALE_HEADING, SCOPE_HEADING, SCOPE_SENTENCES, SEQUENCE_HEADING, SEQUENCE_NOTE, SEQUENCE_STEPS, SHARED_LABEL, WORDMARK,
} from "./shell-text.ts";
import { renderGuide, themeToggle } from "./guide.ts";
import { rootInfoFor } from "./info.ts";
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
  /** Spec 08 R4.3: the App's own Lead_Figure, shown small on its Panel. */
  readonly lead?: LeadFigure;
  /** Spec 08 R4.1: the Root_Page's Lead_Figure, from the first App that sets one. */
  readonly figure?: LeadFigure;
  /** Spec 08 R4.2. */
  readonly scale?: Fact;
  /** Spec 09 R6.2. */
  readonly personal?: Fact;
  /** Relative to the Root_Page, such as "<app>/". */
  readonly href: string;
  readonly packs: readonly { readonly name: string; readonly citations: readonly string[] }[];
  readonly featured: readonly FeaturedView[];
  /** Lines of the App's own bundled files (R38.3). */
  readonly lines: { readonly packs: number; readonly settings: number };
}

/** Spec 08 R12: the 4 texts of the Root_Sequence, each read from its file by the Site_Build. */
export interface SequenceData {
  readonly clause: { readonly text: string; readonly citation: string; readonly retrieved: string; readonly path: string };
  readonly ears: { readonly text: string; readonly path: string };
  readonly code: { readonly lines: readonly string[]; readonly path: string };
  readonly card: { readonly reading: string; readonly verdict: string; readonly verdictLabel: string; readonly required: string; readonly reason: string };
  readonly example: string;
}

/** Spec 08 R14: the Negative_Control's counts. */
export interface ControlData {
  readonly documents: number;
  readonly packs: number;
  readonly unsupported: number;
  readonly forbidden: number;
  readonly reworded: number;
}

export interface RootPageData {
  readonly apps: readonly RootPageApp[];
  /** Lines of the shared bundled files (R38.3). */
  readonly shared: { readonly extractor: number; readonly engine: number; readonly shell: number };
  readonly sequence?: SequenceData;
  readonly control?: ControlData;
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
const part = (name: string, _key: PartKey, lines: number, cls = "part") =>
  el("li", { class: cls }, el("span", { class: "part-name" }, name), el("span", { class: "part-lines" }, `${fmt(lines)} lines`));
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

const factLine = (f: Fact, cls: string) => el("p", { class: cls }, `${f.text} ${FACT_SOURCE} `, el("a", { href: f.sourceHref, rel: "noreferrer" }, f.source));

/** R54.1: one Panel per App, in its accent (set by the generated block of R54.3). */
function panel(a: RootPageApp): ViewNode {
  return el(
    "article",
    { class: "panel", "data-app": a.slug },
    el("h3", {}, a.heading),
    ...(a.lead === undefined ? [] : [el("p", { class: "panel-figure" }, el("span", { class: "panel-figure-number" }, a.lead.figure), ` ${a.lead.text}`)]),
    el("p", { class: "moment" }, a.moment),
    el("p", { class: "panel-action" }, el("a", { class: "action", href: a.href }, a.action)),
    ...a.featured.map((f) => renderFeatured(f)),
    ...a.packs.flatMap((p) => [el("p", { class: "pack-name" }, p.name), el("ul", {}, ...p.citations.map((c) => el("li", {}, c)))]),
  );
}

/** R54.4, D40: the shared parts as a spine, the 2 Apps as limbs. */
function limb(a: RootPageApp, side: "left" | "right"): ViewNode {
  return el(
    "div",
    { class: "limb", "data-side": side },
    el("h3", {}, a.heading),
    el("p", { class: "diagram-label" }, `${fmt(a.lines.packs + a.lines.settings)} lines of its own`, rootInfoFor("own_lines")),
    el("ul", {}, part(PART_PACKS, "part_packs", a.lines.packs), part(PART_SETTINGS, "part_settings", a.lines.settings)),
  );
}

/**
 * Spec 09 R6.2 (replaces the order of spec 08 R4.1): the owner's line first, then the strongest figure at display
 * size, then what Shall measured on real documents, then how many people this reaches, then the main action.
 */
function opening(data: RootPageData): ViewNode {
  const source = data.apps.find((a) => a.figure !== undefined);
  const f = source?.figure;
  const personal = data.apps.find((a) => a.personal !== undefined)?.personal;
  const leads = data.apps.flatMap((a) => (a.lead === undefined ? [] : [a.lead]));
  const scale = data.apps.flatMap((a) => (a.scale === undefined ? [] : [a.scale]));
  const lead = ROOT_LEAD.replace("<documents>", data.apps.map((a) => a.document).join(" or "));
  // Design sprint (taste: one dominant image covering at least half the first screen; a clear title on the first
  // screen): the owner's line, the title, the moment, the lead and the actions on one side, and on the other the
  // field study drawn as one filled square per price list it read. The FTC figure and its source follow both.
  const leadPart: ViewChild[] = [
    ...(personal === undefined
      ? []
      : [el("div", { class: "personal" }, el("p", { class: "personal-line" }, personal.text), el("p", { class: "figure-source" }, `${LEAD_SOURCE}\u00A0`, el("a", { href: personal.sourceHref, rel: "noreferrer" }, personal.source)))]),
    el("h1", {}, ROOT_HEADLINE),
    ...(source === undefined ? [] : [el("p", { class: "moment" }, source.moment)]),
    el("p", { class: "root-lead" }, lead),
    el("p", { class: "root-actions" }, ...data.apps.map((a) => el("a", { class: "action", href: a.href, "data-app": a.slug }, a.action)), el("a", { class: "api-link", href: "api/" }, API_LINK), rootInfoFor("api")),
  ];
  const [chartLead, ...otherLeads] = leads;
  const restPart: ViewChild[] = [
    ...(chartLead === undefined
      ? []
      : [
          el(
            "section",
            { class: "measured", "aria-labelledby": "measured-heading" },
            el("h2", { id: "measured-heading" }, MEASURED_HEADING),
            el("p", { class: "measured-figure" }, chartLead.figure),
            unitChart(chartLead),
            ...[chartLead, ...otherLeads].map((l, i) => el("p", { class: "measured-line" }, ...(i === 0 ? [] : [el("span", { class: "measured-number" }, l.figure), " "]), `${i === 0 ? capital(l.text) : l.text} `, el("a", { href: l.sourceHref, rel: "noreferrer" }, `${l.source}, ${l.date}`))),
          ),
        ]),
    ...(scale.length === 0 ? [] : [el("section", { class: "scale", "aria-labelledby": "scale-heading" }, el("h2", { id: "scale-heading" }, SCALE_HEADING), ...scale.map((s) => factLine(s, "scale-line")))]),
  ];
  const figurePart: ViewChild[] =
    f === undefined
      ? []
      : [
          el(
            "div",
            { class: "lead-figure root-figure" },
            el("p", { class: "figure" }, f.figure),
            el("p", { class: "figure-text" }, f.text),
            el("p", { class: "figure-source" }, `${LEAD_SOURCE}\u00A0`, el("a", { href: f.sourceHref, rel: "noreferrer" }, `${f.source}, ${f.date}`)),
            el("p", { class: "figure-beside" }, f.beside),
          ),
        ];
  // At 1024 px and wider the 2 parts sit side by side, so the title, the actions and the drawing are in the first screen.
  return el("div", { class: "band-words opening" }, el("div", { class: "opening-lead" }, ...leadPart), el("div", { class: "opening-rest" }, ...restPart), ...(figurePart.length === 0 ? [] : [el("div", { class: "opening-figure" }, ...figurePart)]));
}
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** One filled square per document in the field study, the found ones in full ink. Drawn from the "<n> of <total>" figure. */
function unitChart(l: { figure: string; text: string }): ViewNode {
  const m = /^(\d+) of (\d+)$/.exec(l.figure);
  const n = m === null ? 0 : Number(m[1]);
  const total = m === null ? 0 : Number(m[2]);
  const units = Array.from({ length: total }, (_, i) => el("span", { class: i < n ? "unit unit-on" : "unit" }));
  return el("div", { class: "unit-chart", role: "img", "aria-label": `${l.figure} ${l.text}` }, ...units);
}/** Spec 08 R12: the word "shall" in a real clause, its EARS line, its pack line and its card, read from the files. */
function sequence(s: SequenceData): ViewNode {
  const [lawLabel, earsLabel, codeLabel, cardLabel] = SEQUENCE_STEPS;
  return el(
    "section",
    { class: "sequence-section", "aria-labelledby": "sequence-heading" },
    el("h2", { id: "sequence-heading" }, SEQUENCE_HEADING),
    el("p", { class: "hero-line" }, HERO_LINE, rootInfoFor("obligation")),
    el(
      "ol",
      { class: "sequence" },
      el("li", { class: "seq-step", "data-step": "1" }, el("p", { class: "seq-label" }, lawLabel), el("blockquote", { class: "hero-clause", "data-quote": "law" }, ...markObligations(s.clause.text)), el("p", { class: "citation" }, s.clause.citation), el("p", { class: "meta" }, `${s.clause.retrieved}. ${s.clause.path}`)),
      el("li", { class: "seq-step", "data-step": "2" }, el("p", { class: "seq-label" }, earsLabel, rootInfoFor("ears")), el("blockquote", { class: "seq-code" }, ...markObligations(s.ears.text)), el("p", { class: "meta" }, s.ears.path)),
      el("li", { class: "seq-step", "data-step": "3" }, el("p", { class: "seq-label" }, codeLabel), el("blockquote", { class: "seq-code" }, ...s.code.lines.flatMap((l) => [el("span", { class: "code-line" }, l)])), el("p", { class: "meta" }, s.code.path)),
      el(
        "li",
        { class: "seq-step", "data-step": "4" },
        el("p", { class: "seq-label" }, cardLabel),
        el(
          "div",
          { class: "card seq-card", "data-verdict": s.card.verdict },
          el("div", { class: "card-head" }, el("p", { class: "seq-reading" }, el("span", { class: "card-number" }, "1."), " ", s.card.reading), el("span", { class: "verdict verdict-tag" }, s.card.verdictLabel)),
          el("p", { class: "required" }, REQUIRED_PREFIX, el("span", { class: "law-words" }, s.card.required)),
          el("p", { class: "reason" }, s.card.reason),
        ),
      ),
    ),
    el("p", { class: "seq-note" }, SEQUENCE_NOTE),
    el("blockquote", { class: "seq-example", "data-quote": "document" }, ...s.example.split("\n").map((l): ViewChild => el("span", { class: "code-line" }, l))),
  );
}

/** Spec 08 R14.3. */
function control(c: ControlData): ViewNode {
  const text = CONTROL_TEXT.replace("<documents>", fmt(c.documents)).replace("<packs>", String(c.packs)).replace("<unsupported>", String(c.unsupported)).replace("<forbidden>", String(c.forbidden)).replace("<reworded>", String(c.reworded));
  return el("section", { class: "control" }, el("h2", {}, CONTROL_HEADING), el("p", {}, text), el("p", { class: "meta" }, CONTROL_RERUN));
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
        el("div", { class: "band-body" }, opening(data)),
      ),
    ),
    el(
      "main",
      { class: "root" },
      // R42.1: first in the main content. The Help_Script hides it before the first paint once closed (R42.3).
      renderGuide(ROOT_GUIDE_STEPS),
      el("section", { class: "apps" }, el("h2", {}, ROOT_APPS_HEADING, rootInfoFor("apps")), el("div", { class: "panels" }, ...data.apps.map(panel))),
      ...(data.sequence === undefined ? [el("p", { class: "hero-line" }, HERO_LINE, rootInfoFor("obligation"))] : [sequence(data.sequence)]),
      ...(data.control === undefined ? [] : [control(data.control)]),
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
      el("section", { class: "add-law" }, el("h2", {}, ADD_LAW_HEADING), el("ol", {}, ...ADD_LAW_STEPS.map(step))),
      el("section", { class: "scope" }, el("h2", {}, SCOPE_HEADING), el("ul", {}, ...SCOPE_SENTENCES.map((s) => el("li", {}, s)))),
      el("p", { class: "disclaimer" }, DISCLAIMER),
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
