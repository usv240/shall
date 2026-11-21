// Quote location (design.md, "Quote location (normalize-map.ts, quote.ts)"; R10.7, R10.13, D19).
// Finds every place of a Quote in the Document text under the Verbatim normalization.

import type { NormalizedMap } from "../normalize-map.ts";
import { normalize, verbatimEqual } from "../normalize.ts";
import type { Document, Span } from "../types.ts";

/** ok: false means the claim is unsure. ok: true with no Span means the Quote has no Quote_Place. */
export type QuotePlaces =
  | { readonly ok: true; readonly spans: readonly Span[] }
  | { readonly ok: false; readonly cause: "empty_quote" | "split_expansion" };

/** The map must be normalizeMapped(doc.text). */
export function findQuotePlaces(doc: Document, quote: string, map: NormalizedMap): QuotePlaces {
  // Step 1 (R10.7).
  const q = normalize(quote).trim();
  if (q === "") return { ok: false, cause: "empty_quote" };

  // Steps 2 and 3. Stepping by 1 after each hit counts overlapping hits separately (D19).
  const spans: Span[] = [];
  for (let k = map.text.indexOf(q); k >= 0; k = map.text.indexOf(q, k + 1)) {
    const start = map.from[k]!;
    const end = map.to[k + q.length - 1]!;
    spans.push({ start, end, text: doc.text.slice(start, end) });
  }

  // Step 4: a hit that starts or ends inside one NFKC expansion leaves the count of places uncertain.
  for (const span of spans) {
    if (!verbatimEqual(span.text, quote)) return { ok: false, cause: "split_expansion" };
  }

  // Step 5.
  return { ok: true, spans };
}
