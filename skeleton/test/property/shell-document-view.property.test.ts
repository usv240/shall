// Spec 03 revision 3, P17: the Document_View shows the paste unchanged, and its Highlights point at the quoted words (R36.1, R36.3, R36.5).
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { renderDocument } from "../../browser/document-view.ts";
import type { ViewNode } from "../../browser/view.ts";
import type { IsoDate } from "../../src/types.ts";
import { arbAppOrLoaded, arbAppText } from "../arbitraries-shell.ts";
import { all, textOf } from "../unit/view-helpers.ts";

describe("P17", () => {
  it("P17: the Document_View text equals the paste, each passage has one numbered link at its start, and only quoted words are highlighted", async () => {
    const arb = await arbAppOrLoaded();
    fc.assert(
      fc.property(arb.chain((c) => arbAppText(c).map((text) => ({ c, text }))), ({ c, text }) => {
        const out = runCheckRun(loadShell(c, "2026-12-02" as IsoDate), text);
        if (out.kind !== "results") return;
        const view = renderDocument(out.screen, text);
        const body = all(view, (n) => n.attrs.class === "doc-text");
        expect(body).toHaveLength(1);

        // Walk the children of the text block, keeping the offset into the paste.
        let at = 0;
        let rebuilt = "";
        const links = new Map<string, { at: number; text: string; href: string }>();
        const marked = new Set<number>();
        for (const ch of body[0]!.children) {
          if (typeof ch === "string") {
            rebuilt += ch;
            at += ch.length;
            continue;
          }
          if (ch.attrs.class === "doc-ref") {
            expect(links.has(ch.attrs.id!)).toBe(false);
            links.set(ch.attrs.id!, { at, text: textOf(ch), href: ch.attrs.href! });
            continue;
          }
          expect(ch.tag).toBe("mark");
          const t = textOf(ch);
          for (let i = 0; i < t.length; i++) marked.add(at + i);
          rebuilt += t;
          at += t.length;
        }
        expect(rebuilt).toBe(text);

        const cards = out.screen.sections.flatMap((s) => s.cards);
        const quoted = new Set<number>();
        let count = 0;
        for (const card of cards) {
          const passages = card.evidence.filter((e) => e.kind === "passage");
          passages.forEach((p, i) => {
            if (p.kind !== "passage") return;
            count++;
            const link = links.get(`doc-${card.number}-${i + 1}`);
            expect(link, `doc-${card.number}-${i + 1}`).toBeDefined();
            expect(link!).toEqual({ at: p.start, text: String(card.number), href: `#card-${card.number}` });
            for (let x = p.start; x < p.end; x++) {
              quoted.add(x);
              expect(marked.has(x), `offset ${x}`).toBe(true);
            }
          });
        }
        expect(links.size).toBe(count);
        for (const x of marked) expect(quoted.has(x), `offset ${x}`).toBe(true);

        // R36.5: the list of absent items.
        const absent = cards.flatMap((card) => card.evidence.flatMap((e) => (e.kind === "absent" ? [`${card.number}:${e.description}`] : [])));
        const list = all(view, (n) => n.attrs.class === "not-in-doc");
        expect(list.length).toBe(absent.length > 0 ? 1 : 0);
        const items = list.length === 0 ? [] : all(list[0]!, (n) => n.tag === "li").map((li: ViewNode) => `${li.attrs.value}:${textOf(li)}`);
        expect(items).toEqual(absent);
      }),
    );
  });
});
