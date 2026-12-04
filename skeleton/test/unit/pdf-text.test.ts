// Spec 09 R7: the text of a PDF's pages, in order. Pure; pdf.js itself runs only in the browser checks (e2e/pdf.spec.ts).
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { pageText, pdfText } from "../../browser/pdf-text.ts";

describe("PDF text", () => {
  it("R7.2: items join in order, an item that ends a line ends it, and pages are apart by a blank line", () => {
    expect(pageText([{ str: "GENERAL PRICE", hasEOL: false }, { str: " LIST", hasEOL: true }, { str: "Embalming: $795" }])).toBe("GENERAL PRICE LIST\nEmbalming: $795");
    expect(pdfText([[{ str: "a", hasEOL: true }], [], [{ str: "b" }]])).toBe("a\n\nb");
  });

  it("P4 (spec 09): every non-blank item's text appears in the result, in its order", () => {
    fc.assert(
      fc.property(fc.array(fc.array(fc.record({ str: fc.stringMatching(/^[A-Za-z$0-9:,.]{1,12}$/u), hasEOL: fc.boolean() }), { maxLength: 12 }), { maxLength: 5 }), (pages) => {
        const out = pdfText(pages);
        let at = 0;
        for (const it of pages.flat()) {
          const i = out.indexOf(it.str, at);
          if (i < 0) return false;
          at = i + it.str.length;
        }
        return true;
      }),
    );
  });
});