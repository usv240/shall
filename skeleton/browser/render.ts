// The page and the Results_Screen as ViewNodes (spec 03 design, "View and rendering", and revision 2).
import type { AppConfig } from "./app-config.ts";
import type { ClauseView, EvidenceView, VerdictCardView } from "./cards.ts";
import type { CheckOutcome, ShellState } from "./check-run.ts";
import {
  CARD_LABEL, CHECK_BUTTON, FOOTER_TEXT, QUOTE_LINK, FROM_DOCUMENT, GUIDANCE_LABEL, LAW_LABEL, LOAD_FAILED, NOT_FOUND, PASTE_LABEL, REQUIRED_PREFIX,
  RESULTS_HEADING, SAMPLE_BUTTON, SAMPLE_PROMPT, SCOPE_CHECKS, SCOPE_HEADING, SCOPE_NOT_CHECKED, SCOPE_SENTENCES, SCOPE_YOUR_TEXT, SHOW_FULL_CLAUSE,
} from "./shell-text.ts";
import { el, type ViewChild, type ViewNode } from "./view.ts";

export function renderPage(config: AppConfig, state: ShellState): ViewNode {
  const failed = state.kind === "load_failed";
  const packList = config.packs.flatMap(({ pack }) => [
    el("p", { class: "pack-name" }, pack.name),
    el("ul", {}, ...pack.clauses.filter((c) => c.kind === "law").map((c) => el("li", {}, c.citation))),
  ]);
  return el(
    "div",
    { class: "shell" },
    el("header", { class: "title-bar" }, el("div", { class: "frame" }, el("h1", {}, config.title))),
    el(
      "main",
      { class: "layout" },
      el(
        "div",
        { class: "input-column" },
        el("p", { class: "for-whom" }, config.forWhom),
        // R36.1: this area is hidden while the Document_View is shown.
        el(
          "div",
          { id: "paste-area" },
          el("p", { class: "sample-prompt" }, `${SAMPLE_PROMPT} `, el("button", { id: "sample", type: "button" }, SAMPLE_BUTTON)),
          el("label", { for: "paste" }, PASTE_LABEL),
          el("textarea", { id: "paste", rows: "14", spellcheck: "false", autocomplete: "off" }),
          el("div", { class: "buttons" }, el("button", failed ? { id: "check", type: "button", disabled: "" } : { id: "check", type: "button" }, CHECK_BUTTON)),
        ),
        el("p", { id: "status", role: "status", "aria-live": "polite" }, ...(failed ? [LOAD_FAILED] : [])),
      ),
      el("section", { id: "results", class: "results-column" }),
      el("section", { id: "document", class: "document-column", hidden: "" }),
      el(
        "section",
        { class: "scope" },
        el("h2", {}, SCOPE_HEADING),
        // R39.2: one list level per idea.
        el("h3", {}, SCOPE_CHECKS),
        ...packList,
        el("h3", {}, SCOPE_NOT_CHECKED),
        el("ul", {}, ...config.notChecked.map((l) => el("li", {}, l))),
        el("h3", {}, SCOPE_YOUR_TEXT),
        el("ul", {}, ...SCOPE_SENTENCES.map((l) => el("li", {}, l))),
      ),
    ),
    el("footer", { class: "site-footer" }, el("div", { class: "frame" }, el("p", {}, FOOTER_TEXT), el("ul", {}, ...config.links.map((l) => el("li", {}, el("a", { href: l.href }, l.text)))))),
  );
}

function clauseBlock(c: ClauseView, kind: "law" | "guidance"): ViewNode {
  return el(
    "div",
    { class: "clause" },
    el("blockquote", { "data-quote": kind }, c.quotedText),
    el("p", { class: "citation" }, c.citation),
    el("p", { class: "meta" }, c.retrieved),
    el("p", { class: "meta" }, c.source),
  );
}

function cardBody(c: VerdictCardView): ViewChild[] {
  const passages = c.evidence.filter((e): e is Extract<EvidenceView, { kind: "passage" }> => e.kind === "passage");
  const absences = c.evidence.filter((e): e is Extract<EvidenceView, { kind: "absent" }> => e.kind === "absent");
  return [
    el("p", { class: "required" }, REQUIRED_PREFIX, el("span", { class: "law-words" }, c.required)),
    el("p", { class: "reason" }, c.reason),
    // R35.4: an absence that repeats the Required_Item is stated by the reading and the line above.
    ...absences.filter((e) => e.description !== c.required).map((e) => el("p", { class: "absent" }, `${NOT_FOUND} ${e.description}`)),
    ...(passages.length > 0 ? [el("div", { class: "from-document" }, el("p", { class: "label" }, FROM_DOCUMENT), ...passages.flatMap((e, i) => [el("blockquote", { "data-quote": "document" }, e.text), quoteLink(c.number, i + 1)]))] : []),
    ...(c.reviewLines.length > 0 ? [el("ul", { class: "reasons" }, ...c.reviewLines.map((l) => el("li", {}, l)))] : []),
    el(
      "details",
      { class: "full-clause" },
      el("summary", {}, SHOW_FULL_CLAUSE),
      el("div", { class: "law-says" }, el("p", { class: "label" }, LAW_LABEL), ...c.clauses.map((x) => clauseBlock(x, "law"))),
      ...(c.guidance.length > 0 ? [el("div", { class: "guidance" }, el("p", { class: "label" }, GUIDANCE_LABEL), ...c.guidance.map((x) => clauseBlock(x, "guidance")))] : []),
    ),
  ];
}

/** R36.4: from a passage on card n to its Highlight in the Document_View. */
function quoteLink(n: number, k: number): ViewNode {
  return el("p", { class: "quote-link" }, el("a", { id: `quote-${n}-${k}`, href: `#doc-${n}-${k}`, "data-jump": "" }, QUOTE_LINK));
}

function renderCard(c: VerdictCardView): ViewNode {
  const id = `card-${c.number}`;
  const number = `${CARD_LABEL} ${c.number}`;
  if (c.collapsed) {
    return el(
      "details",
      { class: "card", id, "data-verdict": c.verdict },
      el("summary", {}, el("span", { class: "card-number" }, number), " ", el("span", { class: "reading" }, c.reading), " ", el("span", { class: "verdict" }, c.verdictLabel)),
      ...cardBody(c),
    );
  }
  return el(
    "article",
    { class: "card", id, tabindex: "-1", "data-verdict": c.verdict },
    el("p", { class: "card-number" }, number),
    el("h4", {}, c.reading),
    el("p", { class: "verdict" }, c.verdictLabel),
    ...cardBody(c),
  );
}

/** The content of section#results. */
export function renderResults(outcome: CheckOutcome): ViewNode {
  if (outcome.kind === "message") return el("div", {}, el("p", { class: "message" }, outcome.text));
  const s = outcome.screen;
  return el(
    "div",
    {},
    el(
      "div",
      { id: "summary", class: "summary", tabindex: "-1" },
      el(
        "p",
        { class: "headline", "data-tone": s.headline.tone },
        ...(s.headline.count === null
          ? [s.headline.text]
          : [el("span", { class: "headline-count" }, String(s.headline.count)), el("span", { class: "headline-words" }, s.headline.text.slice(String(s.headline.count).length))]),
      ),
      ...(s.rest === null ? [] : [el("p", { class: "summary-rest" }, s.rest)]),
    ),
    el("h2", {}, RESULTS_HEADING),
    el("p", { class: "disclaimer" }, s.disclaimer),
    ...s.sections.map((p) =>
      el("section", { class: "pack" }, el("h3", {}, p.heading), ...(p.error === null ? p.cards.map(renderCard) : [el("p", { class: "message" }, p.error)])),
    ),
  );
}