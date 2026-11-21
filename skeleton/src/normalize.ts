// Verbatim normalization. See requirements.md, Glossary "Verbatim", and design.md, "Normalization".
// The six steps run in this order and nothing else changes.

// LINE_END_HYPHEN and the step 4 and 5 tables are exported for normalizeMapped in normalize-map.ts,
// so both functions use the same patterns. Each has the g flag: use it only with replace or matchAll.

/** Step 1: a hyphen or soft hyphen at a line end, between letters, joins the two words. */
export const LINE_END_HYPHEN = /(\p{L})[\u002D\u2010\u2011\u00AD][ \t]*(?:\r\n|[\n\r\u0085\u2028\u2029])\s*(?=\p{L})/gu;
/** Step 2. */
const SOFT_HYPHEN = /\u00AD/g;
/** Step 4. */
export const SINGLE_QUOTES = /[\u2018\u2019]/g;
export const DOUBLE_QUOTES = /[\u201C\u201D]/g;
/** Step 5. */
export const DASHES = /[\u2010\u2013\u2014\u2212]/g;
/** Step 6. */
const WHITESPACE = /\s+/gu;

export function normalize(s: string): string {
  return s
    .replace(LINE_END_HYPHEN, "$1")
    .replace(SOFT_HYPHEN, "")
    .normalize("NFKC")
    .replace(SINGLE_QUOTES, "'")
    .replace(DOUBLE_QUOTES, '"')
    .replace(DASHES, "-")
    .replace(WHITESPACE, " ");
}

/** Equal after normalization, ignoring leading and trailing spaces. */
export function verbatimEqual(a: string, b: string): boolean {
  return normalize(a).trim() === normalize(b).trim();
}

/** The needle appears in the haystack after normalization. A blank needle never matches. */
export function containsVerbatim(hay: string, needle: string): boolean {
  const n = normalize(needle).trim();
  if (n === "") return false;
  return normalize(hay).trim().includes(n);
}

/** Normalized and case-insensitive form used by the Absence_Search and Near_Miss. */
export function foldForSearch(s: string): string {
  return normalize(s).trim().toUpperCase().toLowerCase();
}
