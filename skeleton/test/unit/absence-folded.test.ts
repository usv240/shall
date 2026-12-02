// Spec 03 R9.6: the extractor folds the text once and asks absenceSearchFindsIn. The split from
// absenceSearchFinds must not change any answer the engine gives.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { absenceSearchFinds, absenceSearchFindsIn } from "../../src/absence.ts";
import { foldForSearch } from "../../src/normalize.ts";
import type { FieldDecl, FieldId } from "../../src/types.ts";
import { arbDoc, arbWord } from "../arbitraries.ts";

describe("R9.6: the folded absence search", () => {
  it("R9.6: absenceSearchFindsIn on the folded text gives the same answer as absenceSearchFinds", () => {
    fc.assert(
      fc.property(
        arbDoc.chain((doc) =>
          fc.tuple(
            fc.constant(doc),
            fc.array(
              fc.oneof(arbWord, fc.string(), fc.nat({ max: Math.max(doc.text.length, 1) }).chain((a) => fc.nat({ max: 12 }).map((n) => doc.text.slice(a, a + n)))),
              { minLength: 1, maxLength: 5 },
            ),
          ),
        ),
        ([doc, terms]) => {
          const field: FieldDecl = { id: "f" as FieldId, type: "text", description: "d", absenceSearchTerms: terms as [string, ...string[]] };
          expect(absenceSearchFindsIn(foldForSearch(doc.text), field)).toBe(absenceSearchFinds(doc, field));
        },
      ),
    );
  });
});