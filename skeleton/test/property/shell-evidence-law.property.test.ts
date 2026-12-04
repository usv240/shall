// Spec 03 revision 2, P13: words from the document and words of the law sit in their own blocks.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { renderResults } from "../../browser/render.ts";
import { containsVerbatim } from "../../src/normalize.ts";
import type { IsoDate } from "../../src/types.ts";
import { arbAppOrLoaded, arbAppText } from "../arbitraries-shell.ts";
import { textOf, walk } from "../unit/view-helpers.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const sources = new Map<string, string>();
const source = (p: string) => sources.get(p) ?? (sources.set(p, readFileSync(ROOT + p, "utf8")), sources.get(p)!);

describe("P13", () => {
  it("P13: every text under From the document is in the paste, and every text under The law says is in its source file", async () => {
    const arb = await arbAppOrLoaded();
    fc.assert(
      fc.property(arb.chain((c) => arbAppText(c).map((text) => ({ c, text }))), ({ c, text }) => {
        const out = runCheckRun(loadShell(c, "2026-12-02" as IsoDate), text);
        if (out.kind !== "results") return;
        walk(renderResults(out), (n, up) => {
          if (n.tag !== "blockquote") return;
          const q = n.attrs["data-quote"];
          // Revision 5: a Next_Step quotes part of a clause; P20 checks that it is word for word.
          if (q === "law-excerpt") return;
          const box = up.at(-1)!;
          const block = q === "document" ? box : up.at(-2)!;
          // Revision 5 (R49.4): the Lead quotes the document too, under its own label.
          if (q === "document" && box.attrs.class === "lead") {
            expect(box.children.some((k) => typeof k !== "string" && k.attrs.class === "lead-label")).toBe(true);
            expect(text.includes(textOf(n))).toBe(true);
            return;
          }
          // Spec 08 R13.2: the Word_Check shows the closest words of the paste, exactly as pasted.
          if (q === "document" && box.attrs.class === "word-check") {
            expect(text.includes(textOf(n))).toBe(true);
            return;
          }
          if (q === "document") {
            expect(box.attrs.class).toBe("from-document");
            expect(textOf(box.children[0]!)).toBe("From the document");
            expect(text.includes(textOf(n))).toBe(true);
            return;
          }
          expect(block.attrs.class).toBe(q === "law" ? "law-says" : "guidance");
          expect(textOf(block.children[0]!)).toBe(q === "law" ? "The law says" : "Agency guidance, not law");
          const file = box.children.map(textOf).find((s) => s.startsWith("Source file: "))!.slice("Source file: ".length);
          // Generated packs point at made-up files; every Shipped_Pack points at a saved source.
          if (/^docs\/sources\/(law|guidance)-\d+\.txt$/.test(file)) return;
          expect(existsSync(ROOT + file), file).toBe(true);
          expect(containsVerbatim(source(file), textOf(n)), file).toBe(true);
        });
      }),
    );
  });
});