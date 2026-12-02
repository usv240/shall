// Spec 03 P12: the same text gives the same screen and the same Fields. Task 4 adds the extractor
// part; task 7 adds the screen part.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { extractFields } from "../../src/extract/extract.ts";
import { arbPackText, arbShippedOrPlanned } from "../arbitraries-shell.ts";

describe("P12", () => {
  it("P12 (extractor part): two calls of extractFields give deeply equal Extraction_Results", async () => {
    const arb = await arbShippedOrPlanned();
    fc.assert(
      fc.property(arb.chain((s) => arbPackText(s).map((text) => ({ s, text }))), ({ s, text }) => {
        const a = extractFields({ origin: "pasted_text", text }, s.pack, s.plan);
        const b = extractFields({ origin: "pasted_text", text: String(text) }, s.pack, s.plan);
        expect(a).toEqual(b);
      }),
    );
  });
});