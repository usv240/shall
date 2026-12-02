// Spec 03 P4: found words sit at their offsets. Task 4 adds the Field part; task 6 adds the card part.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { extractFields } from "../../src/extract/extract.ts";
import { arbPackText, arbShippedOrPlanned } from "../arbitraries-shell.ts";

describe("P4", () => {
  it("P4 (Field part): every found Field's passage text equals the text sliced at its offsets", async () => {
    const arb = await arbShippedOrPlanned();
    fc.assert(
      fc.property(arb.chain((s) => arbPackText(s).map((text) => ({ s, text }))), ({ s, text }) => {
        const ex = extractFields({ origin: "pasted_text", text }, s.pack, s.plan);
        for (const st of Object.values(ex)) {
          if (st.status !== "found") continue;
          expect(st.passage.start).toBeLessThan(st.passage.end);
          expect(st.passage.text).toBe(text.slice(st.passage.start, st.passage.end));
        }
      }),
    );
  });
});