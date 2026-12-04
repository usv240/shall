// The page and the Results_Screen as ViewNodes (spec 03 design, "View and rendering", and revision 2; spec 08).
import type { AppConfig, LeadFigure } from "./app-config.ts";
import { requiredItem, type ClauseView, type EvidenceView, type FeatureView, type ModuleView, type NextStepView, type VerdictCardView } from "./cards.ts";
import type { CheckOutcome, ShellState } from "./check-run.ts";
import {
  PDF_BUTTON, PDF_HINT, WHY_FOR_YOU, WHY_PERSON_HEADING, CARD_MORE, CARE_LABEL, EXCERPT_NOTE, KIROWEEN_LINE, LEAD_SOURCE, NEXT_STEP_LABEL, CHECKLIST_HEADING, CHECKLIST_NOTE, CHECKLIST_PENDING, PACK_SCOPE, PACK_SCOPE_LINK, PACK_SCOPE_ONE, FACT_SOURCE, FOOTER_TEXT, HOME_LABEL, INFO, QUOTE_LINK, FROM_DOCUMENT, GUIDANCE_LABEL, GUIDE_STEPS, LAW_LABEL, LOAD_FAILED, NOT_FOUND, PAY_BAR_LABEL, PAY_BAR_SPREAD, REQUIRED_PREFIX,
  REASONS_LABEL, RESULTS_HEADING, SAMPLE_BUTTON, SAMPLE_TAIL, SCOPE_CHECKS, SCOPE_SUMMARY, WORD_CHECK_DOC, WORD_CHECK_LABEL, WORD_CHECK_LAW, WORD_CHECK_NOTE, WORDMARK, SCOPE_HEADING, SCOPE_NOT_CHECKED, SCOPE_SENTENCES, SCOPE_YOUR_TEXT, SHOW_FULL_CLAUSE,
} from "./shell-text.ts";
import { featuredOf, renderFeatured } from "./featured.ts";
import { renderGuide, themeToggle } from "./guide.ts";
import { info, infoFor, verdictInfo, withTerms } from "./info.ts";
import { el, type ViewChild, type ViewNode } from "./view.ts";
import type { Segment, WordCheck } from "./word-check.ts";

/** R49.5: the Guide's steps, with the Check_Button named by the App's label. */
export function guideSteps(checkLabel: string): string[] {
  return GUIDE_STEPS.map((s) => s.replace("<checkLabel>", checkLabel));
}

/** Spec 08 R4.3: the App's own figure, at display size, with what it counts, the share beside it and its source. */
export function renderLead(l: LeadFigure): ViewNode {
  return el(
    "div",
    { class: "lead-figure" },
    el("p", { class: "figure" }, l.figure),
    el("p", { class: "figure-text" }, l.text),
    el("p", { class: "figure-beside" }, l.beside),
    el("p", { class: "figure-source" }, `${LEAD_SOURCE}\u00A0`, // Spec 09: the date sits inside the link, so no punctuation is left alone on a line at 390 px.
    el("a", { href: l.sourceHref, rel: "noreferrer" }, `${l.source}, ${l.date}`)),
  );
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
          ...(config.lead === undefined ? [] : [renderLead(config.lead)]),
          el("h1", {}, config.title),
          el("p", { class: "moment" }, config.moment.join(" ")),
        ),
        el(
          "div",
          { class: "band-clauses" },
          ...featuredOf(config).map((f, i) => renderFeatured(f, i === 0)),
          ...(fact === undefined ? [] : [el("p", { class: "fact" }, `${fact.text} ${FACT_SOURCE} `, el("a", { href: fact.sourceHref, rel: "noreferrer" }, fact.source))]),
        ),
      ),
    ),
  );
}

/** `guide` is false once the Guide was closed in this tab (R42.3). */
export function renderPage(config: AppConfig, state: ShellState, options: { readonly guide: boolean } = { guide: true }): ViewNode {
  const failed = state.kind === "load_failed";
  const packList = config.packs.flatMap(({ pack }) => [
    el("p", { class: "pack-name" }, pack.name),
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
          el("label", { for: "paste" }, config.pasteLabel),
          el("p", { id: "paste-hint" }, config.pasteHint),
          el("textarea", { id: "paste", rows: "10", spellcheck: "false", autocomplete: "off", "aria-describedby": "paste-hint" }),
          // Spec 08 R8.1: the sample is a secondary button in the same row as the Check_Button.
          el(
            "div",
            { class: "buttons action-row" },
            el("button", failed ? { id: "check", type: "button", disabled: "" } : { id: "check", type: "button" }, config.checkLabel),
            info(config.checkLabel, INFO.check.text),
            el("button", { id: "sample", class: "secondary", type: "button" }, SAMPLE_BUTTON),
          ),
          el("p", { class: "sample-prompt" }, config.samplePrompt, " ", SAMPLE_TAIL),
          // Spec 09 R7.1: a PDF is read in this page; dom.ts loads pdf.js only when this button is pressed.
          el("div", { class: "pdf-row" }, el("button", { id: "pdf-open", class: "secondary", type: "button", "aria-describedby": "pdf-hint" }, PDF_BUTTON), el("input", { id: "pdf-file", type: "file", accept: "application/pdf,.pdf", hidden: "", tabindex: "-1", "aria-hidden": "true" })),
          el("p", { id: "pdf-hint", class: "pdf-hint" }, PDF_HINT),
        ),
        el("p", { id: "status", role: "status", "aria-live": "polite" }, ...(failed ? [LOAD_FAILED] : [])),
      ),
      // R50.1: before a Check_Run the results column shows the law's own list.
      el("section", { id: "results", class: "results-column" }, renderChecklist(config)),
      el("section", { id: "document", class: "document-column", hidden: "" }),
      el(
        "section",
        // R50.2: the target of each "What is not checked" link. Spec 08 R8.4: closed after a Check_Run.
        { class: "scope", id: "scope", tabindex: "-1" },
        el(
          "details",
          { id: "scope-details", open: "" },
          el("summary", {}, SCOPE_SUMMARY),
          el("h2", { class: "visually-hidden" }, SCOPE_HEADING),
          // R39.2: one list level per idea.
          el("h3", {}, SCOPE_CHECKS),
          ...packList,
          el("h3", {}, SCOPE_NOT_CHECKED),
          el("ul", {}, ...config.notChecked.map((l) => el("li", {}, l))),
          el("h3", {}, SCOPE_YOUR_TEXT),
          el("ul", {}, ...SCOPE_SENTENCES.map((l) => el("li", {}, l))),
        ),
      ),
    ),
    el("footer", { class: "site-footer" }, el("div", { class: "frame" }, el("p", {}, FOOTER_TEXT), el("ul", {}, ...config.links.map((l) => el("li", {}, el("a", { href: l.href }, l.text)))), el("p", {}, KIROWEEN_LINE))),
  );
}

/** Spec 08 R7.2: some Info_Buttons show only at their first place on the Results_Screen. */
type Once = (key: string, node: () => ViewNode) => ViewNode[];
function onceSet(): Once {
  const seen = new Set<string>();
  return (key, node) => {
    if (seen.has(key)) return [];
    seen.add(key);
    return [node()];
  };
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

const segs = (ss: readonly Segment[]): ViewChild[] => ss.map((s) => (s.mark ? el("mark", { class: "differs" }, s.text) : s.text));

/** Spec 08 R13.2: the law's words and the closest words of the text, each word that is not in both marked. */
function renderWordCheck(w: WordCheck): ViewNode {
  return el(
    "div",
    { class: "word-check" },
    el("p", { class: "label" }, WORD_CHECK_LABEL),
    el("p", { class: "word-check-name" }, WORD_CHECK_LAW),
    el("blockquote", { "data-quote": "law-excerpt" }, ...segs(w.law)),
    el("p", { class: "word-check-name" }, WORD_CHECK_DOC),
    el("blockquote", { "data-quote": "document" }, ...segs(w.doc)),
    el("p", { class: "word-check-note" }, WORD_CHECK_NOTE.replace("<shared>", String(w.shared)).replace("<words>", String(w.words))),
  );
}

function cardBody(c: VerdictCardView, once: Once): ViewChild[] {
  const passages = c.evidence.filter((e): e is Extract<EvidenceView, { kind: "passage" }> => e.kind === "passage");
  const absences = c.evidence.filter((e): e is Extract<EvidenceView, { kind: "absent" }> => e.kind === "absent");
  return [
    el("p", { class: "required" }, REQUIRED_PREFIX, el("span", { class: "law-words" }, c.required)),
    el("p", { class: "reason" }, c.reason),
    // Spec 08 R6.1: a pass that the person should look at says so before its evidence.
    ...(c.care === null ? [] : [el("div", { class: "care" }, el("p", { class: "label" }, CARE_LABEL), el("p", {}, c.care))]),
    // R35.4: an absence that repeats the Required_Item is stated by the reading and the line above.
    ...absences.filter((e) => e.description !== c.required).map((e) => el("p", { class: "absent" }, `${NOT_FOUND} ${e.description}`)),
    ...(passages.length > 0 ? [el("div", { class: "from-document" }, el("p", { class: "label" }, FROM_DOCUMENT), ...passages.flatMap((e, i) => [el("blockquote", { "data-quote": "document" }, e.text), quoteLink(c.number, i + 1)]))] : []),
    ...(c.reviewLines.length > 0 ? [el("p", { class: "label" }, REASONS_LABEL, ...once("reasons", () => infoFor("reasons"))), el("ul", { class: "reasons" }, ...c.reviewLines.map((l) => el("li", {}, l)))] : []),
    ...(c.wordCheck === null ? [] : [renderWordCheck(c.wordCheck)]),
    // Spec 09 R5.4: the 2 sides, on the sample only.
    ...(c.whyPerson == null ? [] : [el("div", { class: "why-person" }, el("p", { class: "label" }, WHY_PERSON_HEADING), el("p", {}, el("span", { class: "step-name" }, WHY_FOR_YOU), ` ${c.whyPerson.forYou}`), el("p", {}, el("span", { class: "step-name" }, c.whyPerson.businessLabel), ` ${c.whyPerson.forBusiness}`))]),
    // R51.1: after the evidence, before the full clause.
    ...(c.nextStep === null ? [] : [nextStep(c.nextStep, once)]),
    el(
      "details",
      { class: "full-clause" },
      el("summary", {}, SHOW_FULL_CLAUSE),
      el("div", { class: "law-says" }, el("p", { class: "label" }, LAW_LABEL), ...c.clauses.map((x) => clauseBlock(x, "law"))),
      ...(c.guidance.length > 0 ? [el("div", { class: "guidance" }, el("p", { class: "label" }, GUIDANCE_LABEL, ...once("guidance", () => infoFor("guidance"))), ...c.guidance.map((x) => clauseBlock(x, "guidance")))] : []),
    ),
  ];
}

/** R51.1, D39: a step the person takes, with the clause's own words. */
function nextStep(s: NextStepView, once: Once): ViewNode {
  return el(
    "div",
    { class: "next-step" },
    el("p", { class: "label" }, NEXT_STEP_LABEL, ...once("next_step", () => infoFor("next_step"))),
    el("p", {}, s.text),
    el("blockquote", { "data-quote": "law-excerpt" }, s.quote),
    el("p", { class: "citation" }, s.citation),
    el("p", { class: "meta" }, EXCERPT_NOTE),
  );
}

/** R36.4: from a passage on card n to its Highlight in the Document_View. */
function quoteLink(n: number, k: number): ViewNode {
  return el("p", { class: "quote-link" }, el("a", { id: `quote-${n}-${k}`, href: `#doc-${n}-${k}`, "data-jump": "" }, QUOTE_LINK));
}

function renderCard(c: VerdictCardView, once: Once): ViewNode {
  const id = `card-${c.number}`;
  // R52.3, changed in the design sprint (craft floor: no eyebrow above a heading): the number opens the heading,
  // "1. Missing", with the verdict as a tag on the same line. The number still matches the marks in the document.
  // Spec 08 R7.2: the verdict's Info_Button only on the first card of each verdict.
  const lead = [
    el("div", { class: "card-head" }, el("h4", {}, el("span", { class: "card-number" }, `${c.number}.`), " ", c.reading), el("span", { class: "verdict verdict-tag" }, c.verdictLabel, ...once(`verdict:${c.verdict}`, () => verdictInfo(c.verdict, c.verdictLabel)))),
  ];
  const attrs = { class: "card", id, tabindex: "-1", "data-verdict": c.verdict, ...(c.care === null ? {} : { "data-care": "" }) };
  // R4.8, D31: a collapsed card shows its number, reading and label, and keeps the rest in a closed disclosure.
  if (c.collapsed) return el("article", attrs, ...lead, el("details", { class: "card-more" }, el("summary", {}, CARD_MORE), ...cardBody(c, once)));
  return el("article", attrs, ...lead, ...cardBody(c, once));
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
    el("h2", { id: "checklist-heading" }, CHECKLIST_HEADING),
    ...config.packs.flatMap(({ pack }) => [
      el("p", { class: "pack-name" }, pack.name),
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

/** Spec 08 R11.3: the first 2 dollar amounts of a quote, or null. */
export function payAmounts(quote: string): [number, number] | null {
  const found = [...quote.matchAll(/\$\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?/gu)].map((m) => Number(m[1]!.replaceAll(",", "")) + Number(m[2] ?? 0) / 100);
  if (found.length < 2) return null;
  const [a, b] = [found[0]!, found[1]!];
  return a > 0 && b > a ? [a, b] : null;
}

/** Spec 08 R11.3: the pay range as a bar on a scale from $0, placed by dom.ts from its data attributes. */
export function renderPayBar(quote: string): ViewNode[] {
  const p = payAmounts(quote);
  if (p === null) return [];
  const [lo, hi] = p;
  const scale = hi * 1.25;
  const left = Math.round((lo / scale) * 1000) / 10;
  const width = Math.round(((hi - lo) / scale) * 1000) / 10;
  const fmt = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  return [
    el(
      "div",
      { class: "pay-bar" },
      el("p", { class: "pay-bar-label" }, PAY_BAR_LABEL),
      el("span", { class: "pay-bar-track", "aria-hidden": "true" }, el("span", { class: "pay-bar-fill", "data-left": String(left), "data-width": String(width) })),
      el("p", { class: "pay-bar-ends" }, el("span", {}, fmt(lo)), " to ", el("span", {}, fmt(hi))),
      el("p", { class: "pay-bar-spread" }, PAY_BAR_SPREAD.replace("<p>", String(Math.round(((hi - lo) / lo) * 100)))),
    ),
  ];
}

/** R49.3, R49.4: the App_Feature after the Summary_Line. */
function renderFeature(f: FeatureView): ViewNode {
  if (f.kind === "print") return el("div", { class: "feature" }, el("button", { id: "print", class: "secondary", type: "button" }, f.label));
  const words =
    f.lead.kind === "quote"
      ? [el("blockquote", { "data-quote": "document" }, f.lead.text), ...renderPayBar(f.lead.text), el("p", { class: "lead-link" }, el("a", { id: "lead-quote", href: `#doc-${f.lead.card}-1`, "data-jump": "" }, QUOTE_LINK))]
      : [el("p", { class: "lead-line" }, f.lead.text)];
  return el("div", { class: "feature" }, el("div", { class: "lead" }, el("p", { class: "lead-label" }, f.heading, info(f.heading, f.info)), ...words));
}

/** Spec 08 R10.1, R11.1: the App_Module. */
function renderModule(m: ModuleView): ViewNode {
  const items = m.lines.map((l) =>
    el(
      "li",
      {},
      el("p", {}, l.text),
      ...(l.quote === null ? [] : [el("blockquote", { "data-quote": "law-excerpt" }, `\u201C${l.quote}\u201D`), el("p", { class: "citation" }, l.citation ?? "")]),
    ),
  );
  const action = m.kind === "questions" ? el("button", { id: "print", class: "secondary", type: "button" }, m.label) : el("button", { id: "copy-ask", class: "secondary", type: "button" }, m.label);
  return el(
    "section",
    { class: "module", id: "module", "data-module": m.kind, "aria-labelledby": "module-heading" },
    el("h3", { id: "module-heading" }, m.heading),
    el("p", {}, m.intro),
    el("ol", { class: "module-lines", id: "module-lines" }, ...items),
    el("div", { class: "buttons" }, action),
    el("p", { class: "module-status", id: "module-status", role: "status", "aria-live": "polite" }),
  );
}

/** The content of section#results. */
export function renderResults(outcome: CheckOutcome): ViewNode {
  if (outcome.kind === "message") return el("div", {}, el("p", { class: "message" }, outcome.text));
  const s = outcome.screen;
  const once = onceSet();
  const h = s.headline;
  return el(
    "div",
    {},
    // R52.1: the heading, then the Summary_Line, the App_Feature, the disclaimer and the packs.
    el("h2", {}, RESULTS_HEADING),
    el(
      "div",
      { id: "summary", class: "summary", tabindex: "-1", "data-tone": h.tone },
      el(
        "p",
        { class: "headline", "data-tone": h.tone },
        ...(h.count === null
          ? [h.text]
          : [el("span", { class: "headline-count" }, String(h.count)), el("span", { class: "headline-words" }, h.text.slice(String(h.count).length))]),
        infoFor("headline"),
      ),
      ...(h.sub === null ? [] : [el("p", { class: "headline-sub" }, h.sub)]),
      ...(s.rest === null ? [] : [el("p", { class: "summary-rest" }, s.rest)]),
    ),
    // Spec 08 R10.2: the questions carry the print button, so the print feature steps aside while they show.
    ...(s.feature === null || (s.feature.kind === "print" && s.module?.kind === "questions") ? [] : [renderFeature(s.feature)]),
    el("p", { class: "disclaimer" }, s.disclaimer),
    ...s.sections.map((p) =>
      el("section", { class: "pack" }, el("h3", {}, p.heading), packScope(p.lawClauses), ...(p.error === null ? p.cards.map((c) => renderCard(c, once)) : [el("p", { class: "message" }, p.error)])),
    ),
    // Spec 08 R10, R11: the App_Module after the cards it is drawn from.
    ...(s.module === null ? [] : [renderModule(s.module)]),
  );
}
