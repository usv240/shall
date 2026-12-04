// Layout signs of the FTC Funeral Rule pack (spec 09 R5.3). Each looks at where a found statement sits in the
// text and returns a reason when the text does not settle the clause, so the check gives needs human review in
// place of pass. They never give possible violation. The hearing of Dec 4, 2026 found each case
// (docs/agent-runs/hearing-arbiter-2026-12-04.md). The Care_Rules in apps/funeral/src/care.ts keep their own copies for the cards that stay pass.
// index.ts imports this file, so the law words are cut when a sign first runs, not when the module loads.
import { TEXT_CHOOSE_ONLY, TEXT_CONTAINER, TEXT_EMBALMING } from "./index.ts";

export interface At {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

/** The words of a Clause from `from` up to the end of `to`, so a reason quotes the law exactly. */
function cut(clause: string, from: string, to: string): string {
  const i = clause.indexOf(from);
  const j = clause.indexOf(to, i);
  if (i < 0 || j < 0) throw new Error("layout sign: words not found in the clause");
  return clause.slice(i, j + to.length);
}
export const nearEmbalming = () => cut(TEXT_EMBALMING, "in immediate conjunction", "the price shown for embalming");
export const nearCremation = () => cut(TEXT_CONTAINER, "in immediate conjunction", "the price range shown for direct cremations");
export const abovePrices = () => cut(TEXT_CHOOSE_ONLY, "immediately above", "the prices");
const onlyIf = () => cut(TEXT_CONTAINER, "This disclosure only has to be placed", "arranges direct cremations");

/** How far, in characters, a statement may sit from its price line before a person should look. */
export const NEAR = 300;

/** The span of the first line that names `label` and shows a $ amount, or null. */
export function priceLine(text: string, label: RegExp): { start: number; end: number } | null {
  const re = new RegExp(`^[^\\n]*${label.source}[^\\n]*\\$\\s?\\d[^\\n]*$`, "gimu");
  const m = re.exec(text);
  return m === null ? null : { start: m.index, end: m.index + m[0].length };
}

function distance(p: At, line: { start: number; end: number }): number {
  if (p.start >= line.end) return p.start - line.end;
  if (line.start >= p.end) return line.start - p.end;
  return 0;
}

const letters = (s: string) => (s.match(/\p{L}/gu) ?? []).length;

/** D4, D12: the caption sits inside a longer line, not on a line of its own. */
export function captionInLine(text: string, p: At): string | null {
  const lineStart = text.lastIndexOf("\n", p.start - 1) + 1;
  const nl = text.indexOf("\n", p.end);
  const line = text.slice(lineStart, nl < 0 ? text.length : nl);
  return letters(line) - letters(p.text) > 20 ? `The words "${p.text}" sit inside a longer line here, not on a line of their own, so the text does not show that the list is titled this way.` : null;
}

/** D9: the statement comes after the first price. */
export function afterFirstPrice(text: string, p: At): string | null {
  const first = /\$\s?\d/u.exec(text);
  return first !== null && first.index < p.start ? `In the text, the statement comes after the first price. The law asks for it "${abovePrices()}", so a person needs to look at where it sits.` : null;
}

/** D1: the statement is far from the price it must sit next to. */
export function farFromPrice(label: RegExp, what: string, lawWords: () => string): (text: string, p: At) => string | null {
  return (text, p) => {
    const line = priceLine(text, label);
    if (line === null) return null;
    return distance(p, line) > NEAR ? `In the text, the statement is far from the price for ${what}. The law asks for it "${lawWords()}", so a person needs to look at where it sits.` : null;
  };
}

/** D11: the list of containers after the statement is blank. A bracketed placeholder is not blank. */
export function blankContainers(text: string, p: At): string | null {
  const named = (text.slice(p.end, p.end + 120).split("\n")[0] ?? "").trim();
  return named === "" || (!/^[[(]/u.test(named) && letters(named) < 3) ? "The list of containers after the statement is blank, so the text does not show which containers the funeral home offers." : null;
}

/** D10: the text says the funeral home does not arrange direct cremations, so the clause may not apply. */
export function deniesCremation(text: string): string | null {
  return /\b(do|does|will) not (arrange|offer|provide) (any )?direct cremations?\b/iu.test(text)
    ? `The text prices a direct cremation and also says it does not arrange them. The law says "${onlyIf()}", so a person needs to check whether it applies.`
    : null;
}

/** The first reason any sign gives, or null. */
export function firstSign(text: string, p: At, signs: readonly ((text: string, p: At) => string | null)[]): string | null {
  for (const s of signs) {
    const r = s(text, p);
    if (r !== null) return r;
  }
  return null;
}
