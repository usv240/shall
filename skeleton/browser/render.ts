// The page and the Results_Screen as ViewNodes (spec 03 design, "View and rendering").
import type { AppConfig } from "./app-config.ts";
import type { ClauseView, EvidenceView, VerdictCardView } from "./cards.ts";
import type { CheckOutcome, ShellState } from "./check-run.ts";
import {
  CHECK_BUTTON, FROM_DOCUMENT, GUIDANCE_LABEL, LOAD_FAILED, NOT_FOUND, PASTE_LABEL, RESULTS_HEADING,
  SAMPLE_BUTTON, SCOPE_HEADING, SCOPE_SENTENCES,
} from "./shell-text.ts";
import { el, type ViewChild, type ViewNode } from "./view.ts";

export function renderPage(config: AppConfig, state: ShellState): ViewNode {
  const failed = state.kind === "load_failed";
  const packList = el("ul", {}, ...config.packs.map(({ pack }) =>
    el("li", {}, pack.name, el("ul", {}, ...pack.clauses.filter((c) => c.kind === "law").map((c) => el("li", {}, c.citation)))),
  ));
  return el(
    "div",
    { class: "shell" },
    el("header", { class: "title-bar" }, el("h1", {}, config.title)),
    el(
      "main",
      {},
      el("p", { class: "for-whom" }, config.forWhom),
      el("label", { for: "paste" }, PASTE_LABEL),
      el("textarea", { id: "paste", rows: "14", spellcheck: "false", autocomplete: "off" }),
      el(
        "div",
        { class: "buttons" },
        el("button", failed ? { id: "check", type: "button", disabled: "" } : { id: "check", type: "button" }, CHECK_BUTTON),
        el("button", { id: "sample", type: "button" }, SAMPLE_BUTTON),
      ),
      el("p", { id: "status", role: "status", "aria-live": "polite" }, ...(failed ? [LOAD_FAILED] : [])),
      el("section", { id: "results" }),
      el(
        "section",
        { class: "scope" },
        el("h2", {}, SCOPE_HEADING),
        packList,
        el("ul", {}, ...config.notChecked.map((l) => el("li", {}, l))),
        el("ul", {}, ...SCOPE_SENTENCES.map((l) => el("li", {}, l))),
      ),
    ),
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

function evidenceBlock(e: EvidenceView): ViewChild[] {
  if (e.kind === "absent") return [el("p", { class: "absent" }, `${NOT_FOUND} ${e.description}`)];
  return [el("p", { class: "label" }, FROM_DOCUMENT), el("blockquote", { "data-quote": "document" }, e.text)];
}

function cardBody(c: VerdictCardView): ViewChild[] {
  return [
    el("p", { class: "reason" }, c.reason),
    ...c.evidence.flatMap(evidenceBlock),
    ...(c.reviewLines.length > 0 ? [el("ul", { class: "reasons" }, ...c.reviewLines.map((l) => el("li", {}, l)))] : []),
    ...c.clauses.map((x) => clauseBlock(x, "law")),
    ...(c.guidance.length > 0 ? [el("p", { class: "label" }, GUIDANCE_LABEL), ...c.guidance.map((x) => clauseBlock(x, "guidance"))] : []),
  ];
}

function renderCard(c: VerdictCardView): ViewNode {
  if (c.collapsed) {
    return el(
      "details",
      { class: "card", "data-verdict": c.verdict },
      el("summary", {}, el("span", { class: "reading" }, c.reading), " ", el("span", { class: "verdict" }, c.verdictLabel)),
      ...cardBody(c),
    );
  }
  return el("article", { class: "card", "data-verdict": c.verdict }, el("h4", {}, c.reading), el("p", { class: "verdict" }, c.verdictLabel), ...cardBody(c));
}

/** The content of section#results. */
export function renderResults(outcome: CheckOutcome): ViewNode {
  if (outcome.kind === "message") return el("div", {}, el("p", { class: "message" }, outcome.text));
  const s = outcome.screen;
  return el(
    "div",
    {},
    el("h2", {}, RESULTS_HEADING),
    el("p", { class: "disclaimer" }, s.disclaimer),
    ...s.sections.map((p) =>
      el("section", { class: "pack" }, el("h3", {}, p.heading), ...(p.error === null ? p.cards.map(renderCard) : [el("p", { class: "message" }, p.error)])),
    ),
  );
}