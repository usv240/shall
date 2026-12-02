// Spec 03 R9.10: the extractor is fast enough for the longest allowed paste.
import { describe, expect, it } from "vitest";
import { extractFields } from "../../src/extract/extract.ts";
import { MAX_DOCUMENT_CHARS } from "../../src/types.ts";
import { apps } from "./shipped-packs.ts";

describe("Extraction budget", () => {
  it("R9.10: extraction takes under 500 ms for every Shipped_Pack on a 200,000 character text", () => {
    expect(apps.length).toBeGreaterThan(0);
    for (const a of apps) {
      const text = (a.sampleDocument + "\n").repeat(Math.ceil(MAX_DOCUMENT_CHARS / (a.sampleDocument.length + 1))).slice(0, MAX_DOCUMENT_CHARS);
      expect(text.length).toBe(MAX_DOCUMENT_CHARS);
      for (const s of a.packs) {
        extractFields({ origin: "pasted_text", text: text.slice(0, 1000) }, s.pack, s.plan);
        const t0 = performance.now();
        extractFields({ origin: "pasted_text", text }, s.pack, s.plan);
        expect(performance.now() - t0, s.pack.id).toBeLessThan(500);
      }
    }
  });
});