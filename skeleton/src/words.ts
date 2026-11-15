// Words the engine never generates outside quoted law and evidence (R10.4, steering legal.md).
import { foldForSearch } from "./normalize.ts";

export const FORBIDDEN_WORDS: readonly string[] = ["illegal", "unlawful", "violates", "breaks the law", "non-compliant"];

/** Case-insensitive, after the Verbatim normalization, so "VIOLATES" and "non\u2010compliant" are caught. */
export function containsForbiddenWord(text: string): boolean {
  const folded = foldForSearch(text);
  return FORBIDDEN_WORDS.some((w) => folded.includes(w));
}
