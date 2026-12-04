// The funeral App's Care_Rules (spec 08 R6.3, design "Headline and Care_Notes"). Each one looks for a sign in the
// pasted text that a pass may rest on a wrong reading, and asks the person to look. None changes a verdict.
// Quoted law words are cut from the Clause texts, so no law text is typed twice.
import type { CareRule } from "../../../skeleton/browser/app-config.ts";
import { TEXT_CHOOSE_ONLY, TEXT_CONTAINER, TEXT_EMBALMING } from "../packs/ftc-funeral-rule/index.ts";

type Passage = { readonly start: number; readonly end: number; readonly text: string };

/** The words of a Clause from `from` up to the end of `to`, so a Care_Note quotes the law exactly. */
function cut(clause: string, from: string, to: string): string {
  const i = clause.indexOf(from);
  const j = clause.indexOf(to, i);
  if (i < 0 || j < 0) throw new Error("care rule: words not found in the clause");
  return clause.slice(i, j + to.length);
}
const NEAR_EMBALMING = cut(TEXT_EMBALMING, "in immediate conjunction", "the price shown for embalming");
const NEAR_CREMATION = cut(TEXT_CONTAINER, "in immediate conjunction", "the price range shown for direct cremations");
const ABOVE_PRICES = cut(TEXT_CHOOSE_ONLY, "immediately above", "the prices");

/** How far, in characters, a statement may sit from its price line before a person should look (design table). */
export const NEAR = 300;

/** The span of the first line that names `label` and shows a $ amount, or null. */
function priceLine(text: string, label: RegExp): { start: number; end: number } | null {
  const re = new RegExp(`^[^\\n]*${label.source}[^\\n]*\\$\\s?\\d[^\\n]*$`, "gimu");
  const m = re.exec(text);
  return m === null ? null : { start: m.index, end: m.index + m[0].length };
}

function distance(p: Passage, line: { start: number; end: number }): number {
  if (p.start >= line.end) return p.start - line.end;
  if (line.start >= p.end) return line.start - p.end;
  return 0;
}

/** R6.3 (D1): a statement far from the price it must sit next to. */
function nearPrice(label: RegExp, what: string, lawWords: string): CareRule["note"] {
  return (text, passages) => {
    const p = passages[0];
    if (p === undefined) return null;
    const line = priceLine(text, label);
    if (line === null) return `The text shows the statement but no price for ${what} with a $ sign. The law asks for it "${lawWords}". Look at where it sits on the list.`;
    return distance(p, line) > NEAR ? `In the text, the statement is far from the price for ${what}. The law asks for it "${lawWords}". Look at where it sits on the list.` : null;
  };
}

/** R6.3 (D7, D10): the next sentence after a statement may change what it means. */
function nextWords(subject: RegExp): CareRule["note"] {
  return (text, passages) => {
    const p = passages[0];
    if (p === undefined) return null;
    // The rest of the statement's line, or the next line with words when the line ends with the statement.
    const lines = text.slice(p.end, p.end + 400).split("\n");
    const first = (lines[0]?.trim() === "" ? lines.slice(1).find((l) => l.trim() !== "") : lines[0]) ?? "";
    if (/\$\s?\d/u.test(first)) return null;
    return /\b(not|no|however|but|except|required|requires|must|cannot)\b/iu.test(first) && subject.test(first) ? "The words right after the statement may change what it means. Read them yourself." : null;
  };
}

/** Joins several rules: the first note wins. */
const any = (...rules: CareRule["note"][]): CareRule["note"] => (text, passages) => {
  for (const r of rules) {
    const n = r(text, passages);
    if (n !== null) return n;
  }
  return null;
};

export const careRules: readonly CareRule[] = [
  {
    // R6.3 (D4, D12): the caption inside a longer line, not a heading of its own.
    checkId: "gpl-caption",
    note: (text, passages) => {
      const p = passages[0];
      if (p === undefined) return null;
      const lineStart = text.lastIndexOf("\n", p.start - 1) + 1;
      const nl = text.indexOf("\n", p.end);
      const line = text.slice(lineStart, nl < 0 ? text.length : nl);
      const letters = (s: string) => (s.match(/\p{L}/gu) ?? []).length;
      return letters(line) - letters(p.text) > 20 ? `The words "${p.text}" sit inside a longer line here, not on a line of their own. Look at whether the list is titled this way.` : null;
    },
  },
  {
    // R6.3 (D9): the statement after the first price.
    checkId: "choose-only-statement",
    note: any(
      (text, passages) => {
        const p = passages[0];
        if (p === undefined) return null;
        const first = /\$\s?\d/u.exec(text);
        return first !== null && first.index < p.start ? `In the text, the statement comes after the first price. The law asks for it "${ABOVE_PRICES}". Look at where it sits on the list.` : null;
      },
      nextWords(/\b(choose|items|buy|select)/iu),
    ),
  },
  { checkId: "embalming-statement", note: any(nearPrice(/\bembalming\b/, "embalming", NEAR_EMBALMING), nextWords(/\bembalm/iu)) },
  {
    // R6.3 (D11, the sample): the list of containers left blank or as a placeholder.
    checkId: "alternative-container-statement",
    note: any(
      (text, passages) => {
        const p = passages[0];
        if (p === undefined) return null;
        const rest = text.slice(p.end, p.end + 120).split("\n")[0] ?? "";
        const named = rest.trim();
        const letters = (named.match(/\p{L}/gu) ?? []).length;
        return named === "" || /^[[(]/u.test(named) || letters < 3 ? "The list of containers after the statement is blank or a placeholder. Ask which containers the funeral home offers." : null;
      },
      nextWords(/\b(container|cremation)/iu),
      nearPrice(/\bdirect cremation\b/, "a direct cremation", NEAR_CREMATION),
    ),
  },
];
