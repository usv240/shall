// The Document_View (spec 03 revision 3, Requirement 36): the pasted text, read-only, with every passage a
// card quotes marked and numbered with its card. Built from the Results_Screen and the Pasted_Text alone.
import type { ResultsScreen } from "./cards.ts";
import { CARD_LABEL, DOC_HEADING, DOC_NOTE, EDIT_BUTTON, NOT_IN_DOC } from "./shell-text.ts";
import { infoFor } from "./info.ts";
import { el, type ViewChild, type ViewNode } from "./view.ts";

/** One passage a card shows under "From the document": card `card`, its `k`-th passage. */
export interface PassageRef {
  readonly card: number;
  readonly k: number;
  readonly start: number;
  readonly end: number;
}

export function passageRefs(screen: ResultsScreen): PassageRef[] {
  const out: PassageRef[] = [];
  for (const s of screen.sections) {
    for (const c of s.cards) {
      let k = 0;
      for (const e of c.evidence) if (e.kind === "passage") out.push({ card: c.number, k: ++k, start: e.start, end: e.end });
    }
  }
  return out;
}

/** The text cut at every passage start and end. Covered runs become marks, the rest text nodes (D22). */
function documentText(text: string, refs: readonly PassageRef[]): ViewChild[] {
  const cuts = [...new Set([0, text.length, ...refs.flatMap((r) => [r.start, r.end])])].sort((a, b) => a - b);
  const out: ViewChild[] = [];
  for (let i = 0; i < cuts.length; i++) {
    const a = cuts[i]!;
    for (const r of refs.filter((x) => x.start === a)) {
      out.push(el("a", { class: "doc-ref", id: `doc-${r.card}-${r.k}`, href: `#card-${r.card}`, "data-jump": "", "aria-label": `${CARD_LABEL} ${r.card}` }, String(r.card)));
    }
    if (i === cuts.length - 1) break;
    const b = cuts[i + 1]!;
    const piece = text.slice(a, b);
    if (piece === "") continue;
    const cover = [...new Set(refs.filter((r) => r.start <= a && r.end >= b && r.start < r.end).map((r) => r.card))];
    out.push(cover.length > 0 ? el("mark", { "data-cards": cover.join(" ") }, piece) : piece);
  }
  return out;
}

export function renderDocument(screen: ResultsScreen, pastedText: string): ViewNode {
  const absent: ViewNode[] = [];
  for (const s of screen.sections) {
    for (const c of s.cards) {
      let k = 0;
      for (const e of c.evidence) {
        if (e.kind !== "absent") continue;
        absent.push(el("li", { value: String(c.number) }, el("a", { id: `absent-${c.number}-${++k}`, href: `#card-${c.number}`, "data-jump": "" }, e.description)));
      }
    }
  }
  return el(
    "div",
    { class: "document-view" },
    el("h2", {}, DOC_HEADING, infoFor("document")),
    el("p", { class: "doc-note" }, DOC_NOTE),
    ...(absent.length > 0 ? [el("div", { class: "not-in-doc" }, el("p", { class: "label" }, NOT_IN_DOC, infoFor("not_in_doc")), el("ol", {}, ...absent))] : []),
    el("div", { class: "buttons" }, el("button", { id: "edit", type: "button" }, EDIT_BUTTON), infoFor("edit")),
    el("div", { class: "doc-text" }, ...documentText(pastedText, passageRefs(screen))),
  );
}
