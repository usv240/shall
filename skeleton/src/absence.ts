// Absence_Statements, the Absence_Search and Near_Miss. See design.md, "Evidence checking".
import { foldForSearch } from "./normalize.ts";
import type { Document, FieldDecl, FieldId, FieldStatus } from "./types.ts";

export type AbsenceCause = "not_read" | "not_absent" | "absence_contradicted" | "low_ocr_confidence";
export type AbsenceCheck = { readonly ok: true } | { readonly ok: false; readonly cause: AbsenceCause };

/** Edit distance over code points. */
export function levenshtein(a: string, b: string): number {
  const x = [...a];
  const y = [...b];
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) {
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (x[i - 1] === y[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[y.length]!;
}

export function letterCount(s: string): number {
  return (s.match(/\p{L}/gu) ?? []).length;
}

/** Both arguments already folded. Distance 1 for term words of 4 letters or fewer, otherwise 2. */
export function isNearMiss(word: string, termWord: string): boolean {
  if (word === "" || termWord === "") return false;
  return levenshtein(word, termWord) <= (letterCount(termWord) <= 4 ? 1 : 2);
}

/** R7.6: any of the Field's terms appears in the Document, ignoring case, after normalization. */
export function absenceSearchFinds(doc: Document, field: FieldDecl): boolean {
  return absenceSearchFindsIn(foldForSearch(doc.text), field);
}
/** The same search on a text already folded with foldForSearch (spec 03 R9.6). */
export function absenceSearchFindsIn(hay: string, field: FieldDecl): boolean {
  return field.absenceSearchTerms.some((t) => {
    const needle = foldForSearch(t);
    return needle !== "" && hay.includes(needle);
  });
}

/** R7.8: a Low_Confidence_Word is a Near_Miss for a word of any of the Field's terms. */
export function hasNearMiss(doc: Document, field: FieldDecl, threshold: number): boolean {
  if (doc.origin !== "ocr") return false;
  const termWords = field.absenceSearchTerms.flatMap((t) => foldForSearch(t).split(" ")).filter((w) => w !== "");
  return doc.words.some((w) => {
    if (w.confidence >= threshold) return false;
    const folded = foldForSearch(w.text);
    return termWords.some((t) => isNearMiss(folded, t));
  });
}

/** R7.9: share of OCR words below the threshold; 0 when there are none. */
export function lowConfidenceShare(doc: Document, threshold: number): number {
  if (doc.origin !== "ocr" || doc.words.length === 0) return 0;
  return doc.words.filter((w) => w.confidence < threshold).length / doc.words.length;
}

/** R7.5, R7.6, R7.8. The rule that the Field is not a Confirmable_Scope_Field is a proposal check in the engine. */
export function checkAbsence(
  doc: Document,
  field: FieldDecl,
  status: FieldStatus | undefined,
  reads: readonly FieldId[],
  threshold: number,
): AbsenceCheck {
  if (!reads.includes(field.id)) return { ok: false, cause: "not_read" };
  if (status?.status !== "absent") return { ok: false, cause: "not_absent" };
  if (absenceSearchFinds(doc, field)) return { ok: false, cause: "absence_contradicted" };
  if (hasNearMiss(doc, field, threshold)) return { ok: false, cause: "low_ocr_confidence" };
  return { ok: true };
}
