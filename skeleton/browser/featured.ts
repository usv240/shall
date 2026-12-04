// Featured_Clauses (spec 03 revision 3, R38.2, and revision 5, R48.1): the one law clause per pack that the
// Header_Band of an App page and the Root_Page show, with each "shall" and "must" marked (D25).
import { OBLIGATION_RE, type AppConfig } from "./app-config.ts";
import { infoFor } from "./info.ts";
import { EXCERPT_NOTE, RETRIEVED_PREFIX } from "./shell-text.ts";
import { el, type ViewChild, type ViewNode } from "./view.ts";

export interface FeaturedView {
  /** The clause text shown: the whole Quoted_Text or a verbatim excerpt of it. */
  readonly text: string;
  readonly citation: string;
  readonly retrievalDate: string;
  readonly excerpt: boolean;
}

/** The Featured_Clauses of an App_Config, in pack order. A clause that is not found is left out (checkAppConfig reports it). */
export function featuredOf(config: AppConfig): FeaturedView[] {
  return config.featured.flatMap((f, i) => {
    const clause = config.packs[i]?.pack.clauses.find((x) => x.id === f.clauseId);
    return clause === undefined ? [] : [{ text: f.excerpt ?? clause.quotedText, citation: clause.citation, retrievalDate: clause.retrievalDate, excerpt: f.excerpt !== undefined }];
  });
}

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

/** One Featured_Clause: the marked text, its citation, its retrieval line and, for an excerpt, the excerpt note. */
export function renderFeatured(f: FeaturedView, citationInfo = false): ViewNode {
  return el(
    "div",
    { class: "hero-item" },
    el("blockquote", { class: "hero-clause", "data-quote": "law" }, ...markObligations(f.text)),
    // Spec 08 R7.2: only the first citation of a page has an Info_Button.
    el("p", { class: "citation" }, f.citation, ...(citationInfo ? [infoFor("citation")] : [])),
    el("p", { class: "meta" }, `${RETRIEVED_PREFIX}${f.retrievalDate}`),
    ...(f.excerpt ? [el("p", { class: "meta" }, EXCERPT_NOTE)] : []),
  );
}
