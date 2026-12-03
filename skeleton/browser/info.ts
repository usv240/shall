// The Info_Button (spec 03 revision 4, Requirement 41, D27). The one builder every page uses. The button has no
// text of its own (its "i" is CSS content) and carries its Info_Text in data-info; help-dom.ts writes that text
// into the Info_Tip only while the tip is open. So a button adds no words to the heading, label or line it sits in.
import type { Verdict } from "../src/types.ts";
import { INFO, READING_INFO, ROOT_INFO, VERDICT_INFO, type CardReading, type InfoKey, type RootInfoKey } from "./shell-text.ts";
import { el, type ViewChild, type ViewNode } from "./view.ts";

/** An App's own term in its App_Config sentence, with its Info_Text (R41.9). */
export interface InfoTerm {
  readonly term: string;
  readonly text: string;
}

/** R41.2: span.info > button.info-button + span.info-tip. */
export function info(term: string, text: string): ViewNode {
  return el(
    "span",
    { class: "info" },
    el("button", { type: "button", class: "info-button", "aria-label": `About ${term}`, "data-info": text }),
    el("span", { class: "info-tip", role: "status" }),
  );
}

export const infoFor = (key: InfoKey): ViewNode => info(INFO[key].term, INFO[key].text);
export const rootInfoFor = (key: RootInfoKey): ViewNode => info(ROOT_INFO[key].term, ROOT_INFO[key].text);
export const verdictInfo = (v: Verdict, label: string): ViewNode => info(label, VERDICT_INFO[v]);
export const readingInfo = (r: CardReading): ViewNode => info(r, READING_INFO[r]);

/** The text with an Info_Button after the first place of each term. A term that is not in the text adds nothing. */
export function withTerms(text: string, terms: readonly InfoTerm[]): ViewChild[] {
  const places = terms
    .map((t) => ({ t, at: t.term === "" ? -1 : text.indexOf(t.term) }))
    .filter((p) => p.at >= 0)
    .sort((a, b) => a.at - b.at);
  const out: ViewChild[] = [];
  let from = 0;
  for (const { t, at } of places) {
    const end = at + t.term.length;
    if (at < from) continue;
    out.push(text.slice(from, end), info(t.term, t.text));
    from = end;
  }
  if (from < text.length || out.length === 0) out.push(text.slice(from));
  return out;
}
