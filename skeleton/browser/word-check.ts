// The Word_Check (spec 08 R13, design "Word_Check"). Pure. When a required statement is close to the law's words
// but not exact, it finds the closest run of words in the text and marks, word by word, what the two do not share.
// It never changes a verdict: the card stays needs human review, and this only shows where to look.

/** A run of characters, marked when its word is not shared. Joined in order, the segments give the exact text. */
export interface Segment {
  readonly text: string;
  readonly mark: boolean;
}

export interface WordCheck {
  /** The law's statement, exactly as the clause quotes it. */
  readonly law: readonly Segment[];
  /** The closest words of the text, exactly `text.slice(start, end)`. */
  readonly doc: readonly Segment[];
  readonly start: number;
  readonly end: number;
  /** How many words of the statement the text shares, in order. */
  readonly shared: number;
  readonly words: number;
}

interface Token {
  readonly norm: string;
  readonly start: number;
  readonly end: number;
}

const QUOTES: Record<string, string> = { "\u2018": "'", "\u2019": "'", "\u201C": '"', "\u201D": '"' };

/** A word for comparing: lower case, curly quotes folded, punctuation at either end dropped. */
export function normWord(w: string): string {
  return w.toLowerCase().replace(/[\u2018\u2019\u201C\u201D]/gu, (c) => QUOTES[c] ?? c).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

function tokens(s: string): Token[] {
  const out: Token[] = [];
  for (const m of s.matchAll(/\S+/gu)) {
    const norm = normWord(m[0]);
    if (norm !== "") out.push({ norm, start: m.index, end: m.index + m[0].length });
  }
  return out;
}

/** The longest common subsequence of 2 word lists, as pairs of indexes. */
function lcs(a: readonly Token[], b: readonly Token[]): [number, number][] {
  const n = a.length;
  const m = b.length;
  const t: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i]![j] = a[i]!.norm === b[j]!.norm ? t[i + 1]![j + 1]! + 1 : Math.max(t[i + 1]![j]!, t[i]![j + 1]!);
  const pairs: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i]!.norm === b[j]!.norm) {
      pairs.push([i, j]);
      i++;
      j++;
    } else if (t[i + 1]![j]! >= t[i]![j + 1]!) i++;
    else j++;
  }
  return pairs;
}

/** The segments of `s` from `from` to `to`, with each token in `marked` marked and the spaces between kept. */
function segments(s: string, toks: readonly Token[], from: number, to: number, shared: ReadonlySet<number>): Segment[] {
  const out: Segment[] = [];
  let at = from;
  toks.forEach((t, i) => {
    if (t.end <= from || t.start >= to) return;
    if (t.start > at) out.push({ text: s.slice(at, t.start), mark: false });
    out.push({ text: s.slice(t.start, t.end), mark: !shared.has(i) });
    at = t.end;
  });
  if (at < to) out.push({ text: s.slice(at, to), mark: false });
  return out;
}

/** The most windows the search tries, so a long text stays fast. */
const MAX_WINDOWS = 400;

/** R13.1: the closest run of words of `text` to `statement`, or null when none shares half the statement's words in order. */
export function wordCheck(statement: string, text: string): WordCheck | null {
  const law = tokens(statement);
  const doc = tokens(text);
  if (law.length === 0 || doc.length === 0) return null;
  const head = new Map<string, number>();
  law.slice(0, 6).forEach((t, k) => { if (!head.has(t.norm)) head.set(t.norm, k); });
  const starts = new Set<number>();
  doc.forEach((t, i) => {
    const k = head.get(t.norm);
    if (k !== undefined && starts.size < MAX_WINDOWS) starts.add(Math.max(0, i - k));
  });
  let best: [number, number][] = [];
  let bestStart = 0;
  for (const s of starts) {
    const win = doc.slice(s, s + law.length + 8);
    const pairs = lcs(law, win);
    if (pairs.length > best.length) {
      best = pairs;
      bestStart = s;
    }
  }
  if (best.length * 2 < law.length) return null;
  const first = bestStart + best[0]![1];
  const last = bestStart + best[best.length - 1]![1];
  const start = doc[first]!.start;
  const end = doc[last]!.end;
  const docShared = new Set(best.map(([, j]) => bestStart + j));
  const lawShared = new Set(best.map(([i]) => i));
  return {
    law: segments(statement, law, 0, statement.length, lawShared),
    doc: segments(text, doc, start, end, docShared),
    start,
    end,
    shared: best.length,
    words: law.length,
  };
}
