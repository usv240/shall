// The page and the Results_Screen as ViewNodes (spec 03 design, "View and rendering", and revision 2).
import type { AppConfig } from "./app-config.ts";
import { requiredItem, type ClauseView, type EvidenceView, type FeatureView, type NextStepView, type VerdictCardView } from "./cards.ts";
import type { CheckOutcome, ShellState } from "./check-run.ts";
import {
  CARD_LABEL, CARD_MORE, EXCERPT_NOTE, KIROWEEN_LINE, NEXT_STEP_LABEL, CHECKLIST_HEADING, CHECKLIST_NOTE, CHECKLIST_PENDING, PACK_SCOPE, PACK_SCOPE_LINK, PACK_SCOPE_ONE, FACT_SOURCE, FOOTER_TEXT, HOME_LABEL, INFO, QUOTE_LINK, FROM_DOCUMENT, GUIDANCE_LABEL, GUIDE_STEPS, LAW_LABEL, LOAD_FAILED, NOT_FOUND, REQUIRED_PREFIX,
  REASONS_LABEL, RESULTS_HEADING, SAMPLE_BUTTON, SCOPE_CHECKS, WORDMARK, SCOPE_HEADING, SCOPE_NOT_CHECKED, SCOPE_SENTENCES, SCOPE_YOUR_TEXT, SHOW_FULL_CLAUSE,
} from "./shell-text.ts";
import { featuredOf, renderFeatured } from "./featured.ts";
import { renderGuide, themeToggle } from "./guide.ts";
import { info, infoFor, readingInfo, verdictInfo, withTerms } from "./info.ts";
import { el, type ViewChild, type ViewNode } from "./view.ts";

/** R49.5: the Guide's steps, with the Check_Button named by the App's label. */
export function guideSteps(checkLabel: string): string[] {
  return GUIDE_STEPS.map((s) => s.replace("<checkLabel>", checkLabel));
}

/** R48.1, R49.2: the Header_Band. The App's words come from its App_Config only. */
function renderBand(config: AppConfig): ViewNode {
  const fact = config.fact;
  return el(
    "header",
    { class: "band", "data-voice": config.voice },
    el(
      "div",
      { class: "frame" },
      el("div", { class: "band-top" }, el("a", { class: "home", href: "../", "aria-label": HOME_LABEL }, WORDMARK), themeToggle()),
      el(
        "div",
        { class: "band-body" },
        el(
          "div",
          { class: "band-words" },
          el("h1", {}, config.title),
          el("p", { class: "moment" }, config.moment.join(" ")),
          ...(fact === undefined ? [] : [el("p", { class: "fact" }, `${fact.text} ${FACT_SOURCE} `, el("a", { href: fact.sourceHref, rel: "noreferrer" }, fact.source))]),
        ),
        el("div", { class: "band-clauses" }, ...featuredOf(config).map(renderFeatured)),
      ),
    ),
  );
}

/** `guide` is false once the Guide was closed in this tab (R42.3). */
export function renderPage(config: AppConfig, state: ShellState, options: { readonly guide: boolean } = { guide: true }): ViewNode {
  const failed = state.kind === "load_failed";
  const packList = config.packs.flatMap(({ pack }) => [
    el("p", { class: "pack-name" }, pack.name, infoFor("pack")),
    el("ul", {}, ...pack.clauses.filter((c) => c.kind === "law").map((c) => el("li", {}, c.citation))),
  ]);
  return el(
    "div",
    { class: "shell" },
    renderBand(config),
    el(
      "main",
      { class: "layout" },
      el(
        "div",
        { class: "input-column" },
        // R41.7: the App's own terms carry their Info_Buttons.
        el("p", { class: "for-whom" }, ...withTerms(config.forWhom, config.infoTerms)),
        // R42.1: the Guide sits above the main action.
        ...(options.guide ? [renderGuide(guideSteps(config.checkLabel))] : []),
        // R36.1: this area is hidden while the Document_View is shown.
        el(
          "div",
          { id: "paste-area" },
          // R49.5: the App's own words for the prompt, the label, the hint and the Check_Button.
          el("p", { class: "sample-prompt" }, `${config.samplePrompt} `, el("button", { id: "sample", type: "button" }, SAMPLE_BUTTON), infoFor("sample")),
          // R41.7: the Info_Button sits beside the label, not in it, so the box keeps its name.
          el("div", { class: "label-row" }, el("label", { for: "paste" }, config.pasteLabel), infoFor("paste")),
          el("p", { id: "paste-hint" }, config.pasteHint),
          el("textarea", { id: "paste", rows: "10", spellcheck: "false", autocomplete: "off", "aria-describedby": "paste-hint" }),
          el("div", { class: "buttons" }, el("button", failed ? { id: "check", type: "button", disabled: "" } : { id: "check", type: "button" }, config.checkLabel), info(config.checkLabel, INFO.check.text)),
        ),
        el("p", { id: "status", role: "status", "aria-live": "polite" }, ...(failed ? [LOAD_FAILED] : [])),
      ),
      // R50.1: before a Check_Run the results column shows the law's own list.
      el("section", { id: "results", class: "results-column" }, renderChecklist(config)),
      el("section", { id: "document", class: "document-column", hidden: "" }),
      el(
        "section",
        // R50.2: the target of each "What is not checked" link.
        { class: "scope", id: "scope", tabindex: "-1" },
        el("h2", {}, SCOPE_HEADING, infoFor("scope")),
        // R39.2: one list level per idea.
        el("h3", {}, SCOPE_CHECKS, infoFor("scope_checks")),
        ...packList,
        el("h3", {}, SCOPE_NOT_CHECKED, infoFor("scope_not_checked")),
        el("ul", {}, ...config.notChecked.map((l) => el("li", {}, l))),
        el("h3", {}, SCOPE_YOUR_TEXT, infoFor("scope_your_text")),
        el("ul", {}, ...SCOPE_SENTENCES.map((l) => el("li", {}, l))),
      ),
    ),
    el("footer", { class: "site-footer" }, el("div", { class: "frame" }, el("p", {}, FOOTER_TEXT), el("ul", {}, ...config.links.map((l) => el("li", {}, el("a", { href: l.href }, l.text)))), el("p", {}, KIROWEEN_LINE))),
  );
}

function clauseBlock(c: ClauseView, kind: "law" | "guidance"): ViewNode {
  return el(
    "div",
    { class: "clause" },
    el("blockquote", { "data-quote": kind }, c.quotedText),
    el("p", { class: "citation" }, c.citation, infoFor("citation")),
    el("p", { class: "meta" }, c.retrieved, infoFor("retrieved")),
    el("p", { class: "meta" }, c.source, infoFor("source")),
  );
}

function cardBody(c: VerdictCardView): ViewChild[] {
  const passages = c.evidence.filter((e): e is Extract<EvidenceView, { kind: "passage" }> => e.kind === "passage");
  const absences = c.evidence.filter((e): e is Extract<EvidenceView, { kind: "absent" }> => e.kind === "absent");
  return [
    el("p", { class: "required" }, REQUIRED_PREFIX, el("span", { class: "law-words" }, c.required), infoFor("required")),
    el("p", { class: "reason" }, c.reason),
    // R35.4: an absence that repeats the Required_Item is stated by the reading and the line above.
    ...absences.filter((e) => e.description !== c.required).map((e) => el("p", { class: "absent" }, `${NOT_FOUND} ${e.description}`, infoFor("not_found"))),
    ...(passages.length > 0 ? [el("div", { class: "from-document" }, el("p", { class: "label" }, FROM_DOCUMENT, infoFor("from_document")), ...passages.flatMap((e, i) => [el("blockquote", { "data-quote": "document" }, e.text), quoteLink(c.number, i + 1)]))] : []),
    ...(c.reviewLines.length > 0 ? [el("p", { class: "label" }, REASONS_LABEL, infoFor("reasons")), el("ul", { class: "reasons" }, ...c.reviewLines.map((l) => el("li", {}, l)))] : []),
    // R51.1: after the evidence, before the full clause.
    ...(c.nextStep === null ? [] : [nextStep(c.nextStep)]),
    el(
      "details",
      { class: "full-clause" },
      el("summary", {}, SHOW_FULL_CLAUSE),
      el("div", { class: "law-says" }, el("p", { class: "label" }, LAW_LABEL, infoFor("law_says")), ...c.clauses.map((x) => clauseBlock(x, "law"))),
      ...(c.guidance.length > 0 ? [el("div", { class: "guidance" }, el("p", { class: "label" }, GUIDANCE_LABEL, infoFor("guidance")), ...c.guidance.map((x) => clauseBlock(x, "guidance")))] : []),
    ),
  ];
}

/** R51.1, D39: a step the person takes, with the clause's own words. */
function nextStep(s: NextStepView): ViewNode {
  return el(
    "div",
    { class: "next-step" },
    el("p", { class: "label" }, NEXT_STEP_LABEL, infoFor("next_step")),
    el("p", {}, s.text),
    el("blockquote", { "data-quote": "law-excerpt" }, s.quote),
    el("p", { class: "citation" }, s.citation, infoFor("citation")),
    el("p", { class: "meta" }, EXCERPT_NOTE, infoFor("excerpt")),
  );
}

/** R36.4: from a passage on card n to its Highlight in the Document_View. */
function quoteLink(n: number, k: number): ViewNode {
  return el("p", { class: "quote-link" }, el("a", { id: `quote-${n}-${k}`, href: `#doc-${n}-${k}`, "data-jump": "" }, QUOTE_LINK));
}

function renderCard(c: VerdictCardView): ViewNode {
  const id = `card-${c.number}`;
  const number = `${CARD_LABEL} ${c.number}`;
  // R52.3: the number above, then the reading as the heading with the verdict as a tag on the same line.
  const lead = [
    el("p", { class: "card-number" }, number, infoFor("card_number")),
    el("div", { class: "card-head" }, el("h4", {}, c.reading, readingInfo(c.reading)), el("span", { class: "verdict verdict-tag" }, c.verdictLabel, verdictInfo(c.verdict, c.verdictLabel))),
  ];
  // R4.8, D31: a collapsed card shows its number, reading and label, each with its Info_Button, and keeps the
  // rest in a closed disclosure. A button inside a summary would be nested interactive content.
  if (c.collapsed) {
    return el("article", { class: "card", id, tabindex: "-1", "data-verdict": c.verdict }, ...lead, el("details", { class: "card-more" }, el("summary", {}, CARD_MORE), ...cardBody(c)));
  }
  return el("article", { class: "card", id, tabindex: "-1", "data-verdict": c.verdict }, ...lead, ...cardBody(c));
}

/** R50.2: how much of the law a Pack_Section checks, with a link to the Scope_Section. */
function packScope(n: number): ViewNode {
  return el("p", { class: "pack-scope" }, `${n === 1 ? PACK_SCOPE_ONE : PACK_SCOPE.replace("<n>", String(n))} `, el("a", { href: "#scope", "data-jump": "" }, PACK_SCOPE_LINK));
}

/** R50.1, D38: what the law asks the document to show, one item per Check, before any Check_Run. */
export function renderChecklist(config: AppConfig): ViewNode {
  return el(
    "section",
    { class: "checklist", "aria-labelledby": "checklist-heading" },
    el("h2", { id: "checklist-heading" }, CHECKLIST_HEADING, infoFor("checklist")),
    ...config.packs.flatMap(({ pack }) => [
      el("p", { class: "pack-name" }, pack.name, infoFor("pack")),
      el(
        "ol",
        { class: "checklist-items", "data-pack": pack.id },
        ...(pack.checks ?? []).map((check) => {
          const cites = pack.clauses.filter((c) => c.kind === "law" && check.implements.includes(c.id)).map((c) => c.citation);
          return el("li", { "data-check": check.id }, el("span", { class: "law-words" }, requiredItem(check, pack)), " ", el("span", { class: "checklist-cites" }, `(${cites.join(", ")})`), " ", el("span", { class: "pending" }, CHECKLIST_PENDING));
        }),
      ),
    ]),
    el("p", { class: "checklist-note" }, CHECKLIST_NOTE.replace("<checkLabel>", config.checkLabel)),
  );
}

/** R49.3, R49.4: the App_Feature after the Summary_Line. */
function renderFeature(f: FeatureView): ViewNode {
  if (f.kind === "print") return el("div", { class: "feature" }, el("button", { id: "print", class: "secondary", type: "button" }, f.label));
  const words =
    f.lead.kind === "quote"
      ? [el("blockquote", { "data-quote": "document" }, f.lead.text), el("p", { class: "lead-link" }, el("a", { id: "lead-quote", href: `#doc-${f.lead.card}-1`, "data-jump": "" }, QUOTE_LINK))]
      : [el("p", { class: "lead-line" }, f.lead.text)];
  return el("div", { class: "feature" }, el("div", { class: "lead" }, el("p", { class: "lead-label" }, f.heading, info(f.heading, f.info)), ...words));
}
/** The content of section#results. */
export function renderResults(outcome: CheckOutcome): ViewNode {
  if (outcome.kind === "message") return el("div", {}, el("p", { class: "message" }, outcome.text));
  const s = outcome.screen;
  return el(
    "div",
    {},
    // R52.1: the heading, then the Summary_Line, the App_Feature, the disclaimer and the packs.
    el("h2", {}, RESULTS_HEADING, infoFor("results")),
    el(
      "div",
      { id: "summary", class: "summary", tabindex: "-1" },
      el(
        "p",
        { class: "headline", "data-tone": s.headline.tone },
        ...(s.headline.count === null
          ? [s.headline.text]
          : [el("span", { class: "headline-count" }, String(s.headline.count)), el("span", { class: "headline-words" }, s.headline.text.slice(String(s.headline.count).length))]),
        infoFor("headline"),
      ),
      ...(s.rest === null ? [] : [el("p", { class: "summary-rest" }, s.rest, infoFor("summary_rest"))]),
    ),
    ...(s.feature === null ? [] : [renderFeature(s.feature)]),
    el("p", { class: "disclaimer" }, s.disclaimer, infoFor("disclaimer")),
    ...s.sections.map((p) =>
      el("section", { class: "pack" }, el("h3", {}, p.heading, infoFor("pack")), packScope(p.lawClauses), ...(p.error === null ? p.cards.map(renderCard) : [el("p", { class: "message" }, p.error)])),
    ),
  );
}