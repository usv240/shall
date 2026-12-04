// Spec 03 revision 3, the Document_View and card numbers (Requirement 36), on the Shipped Apps and their samples.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { renderDocument } from "../../browser/document-view.ts";
import { renderPage, renderResults } from "../../browser/render.ts";
import type { ResultsScreen } from "../../browser/cards.ts";
import { apps, ROOT, TODAY } from "../repo/shipped-packs.ts";
import { all, byId, textOf, walk } from "./view-helpers.ts";

const runs = apps.map((app) => {
  const out = runCheckRun(loadShell(app, TODAY), app.sampleDocument);
  if (out.kind !== "results") throw new Error("no results");
  return { app, screen: out.screen as ResultsScreen, text: app.sampleDocument };
});
const ids = (tree: Parameters<typeof walk>[0]) => {
  const out: string[] = [];
  walk(tree, (n) => {
    if (n.attrs.id !== undefined) out.push(n.attrs.id);
  });
  return out;
};

describe("The Document_View", () => {
  it("R36.1: the page has a hidden Document_View after the results, and the sample, paste box and Check sit in one area that can be hidden", () => {
    expect(apps).toHaveLength(2);
    for (const { app } of runs) {
      const page = renderPage(app, loadShell(app, TODAY));
      const area = byId(page, "paste-area")!;
      // Revision 5 (R49.5): the hint under the label sits in the area too.
    // Spec 08 R8.1: the Sample_Button sits beside the Check_Button.
      // Changed in spec 09 R7.1: and "Open a PDF", its file input and its hint.
    expect(ids(area)).toEqual(["paste-area", "paste-hint", "paste", "check", "sample", "pdf-open", "pdf-file", "pdf-hint"]);
      const doc = byId(page, "document")!;
      expect(doc.tag).toBe("section");
      expect(doc.attrs.hidden).toBe("");
      const order = ids(page);
      expect(order.indexOf("document")).toBeGreaterThan(order.indexOf("results"));
      expect(byId(page, "status")).toBeDefined();
      expect(ids(area)).not.toContain("status");
    }
  });
  it("R36.2: cards are numbered from 1 in the order shown, and each card shows its number", () => {
    for (const { screen } of runs) {
      const cards = screen.sections.flatMap((s) => s.cards);
      expect(cards.map((c) => c.number)).toEqual(cards.map((_, i) => i + 1));
      const tree = renderResults({ kind: "results", screen });
      for (const c of cards) {
        const node = byId(tree, `card-${c.number}`)!;
        expect(node.attrs.class).toBe("card");
        expect(all(node, (n) => n.attrs.class === "card-number").map(textOf)).toEqual([`Card ${c.number}`]);
      }
    }
  });
  it("R36.3: each quoted passage is highlighted after a link with its card's number", () => {
    const { screen, text } = runs[0]!;
    const view = renderDocument(screen, text);
    const card = screen.sections[0]!.cards.find((c) => c.evidence.some((e) => e.kind === "passage"))!;
    const p = card.evidence.find((e) => e.kind === "passage")!;
    const ref = byId(view, `doc-${card.number}-1`)!;
    expect(ref).toMatchObject({ tag: "a", attrs: { class: "doc-ref", href: `#card-${card.number}`, "data-jump": "", "aria-label": `Card ${card.number}` } });
    expect(textOf(ref)).toBe(String(card.number));
    const body = all(view, (n) => n.attrs.class === "doc-text")[0]!;
    const next = body.children[body.children.indexOf(ref) + 1]!;
    expect(typeof next !== "string" && next.tag).toBe("mark");
    expect(p.kind === "passage" && textOf(next)).toBe(p.kind === "passage" ? text.slice(p.start, p.end) : "");
  });
  it("R36.4: each card quote links to its highlight, and each highlight link to its card", () => {
    for (const { screen, text } of runs) {
      const results = renderResults({ kind: "results", screen });
      const view = renderDocument(screen, text);
      // Revision 5 (R50.2): "What is not checked" leads to the Scope_Section, which the page holds.
      const all_ids = new Set([...ids(results), ...ids(view), "scope"]);
      const jumps: string[] = [];
      walk(results, (n) => {
        if (n.attrs["data-jump"] !== undefined) jumps.push(n.attrs.href!);
      });
      walk(view, (n) => {
        if (n.attrs["data-jump"] !== undefined) jumps.push(n.attrs.href!);
      });
      expect(jumps.length).toBeGreaterThan(0);
      for (const h of jumps) expect(all_ids.has(h.slice(1)), h).toBe(true);
      for (const q of all(results, (n) => n.attrs.class === "quote-link")) {
        const a = q.children[0]!;
        expect(typeof a !== "string" && a.tag).toBe("a");
        expect(textOf(a)).toBe("Show in your document");
      }
      expect(all(results, (n) => n.attrs.class === "quote-link").length).toBe(all(view, (n) => n.attrs.class === "doc-ref").length);
      expect(readFileSync(ROOT + "skeleton/browser/dom.ts", "utf8")).toMatch(/preventDefault\(\)/);
    }
  });
  it("R36.5: absent items are listed at the top as Not in this document, numbered with their card", () => {
    const { screen, text } = runs[0]!;
    const view = renderDocument(screen, text);
    const list = all(view, (n) => n.attrs.class === "not-in-doc")[0]!;
    expect(view.children.indexOf(list)).toBeLessThan(view.children.indexOf(all(view, (n) => n.attrs.class === "doc-text")[0]!));
    expect(textOf(list.children[0]!)).toBe("Not in this document:");
    const pv = screen.sections[0]!.cards[0]!;
    expect(pv.reading).toBe("Missing");
    const li = all(list, (n) => n.tag === "li");
    expect(li.map((x) => [x.attrs.value, textOf(x)])).toEqual([[String(pv.number), pv.required]]);
    expect(all(li[0]!, (n) => n.tag === "a")[0]!.attrs.href).toBe(`#card-${pv.number}`);
  });
  it("R36.6: the Document_View holds the Edit the text button", () => {
    const { screen, text } = runs[0]!;
    const edit = byId(renderDocument(screen, text), "edit")!;
    expect(edit).toMatchObject({ tag: "button", attrs: { type: "button" } });
    expect(textOf(edit)).toBe("Edit the text");
  });
  it("R36.7: below 1024 px the Document_View follows the results, and from 1024 px it sits in the left column", () => {
    const css = readFileSync(ROOT + "skeleton/browser/shell.css", "utf8");
    const wide = css.slice(css.indexOf("@media (min-width: 1024px)"));
    expect(wide).toMatch(/\.document-column\s*\{[^}]*grid-column: 1;[^}]*grid-row: 2;/);
    expect(wide).toMatch(/\.results-column\s*\{[^}]*grid-column: 2;[^}]*grid-row: 1 \/ span 2;/);
  });
  it("R36.8: the Document_View is built in skeleton/browser from the screen and the paste alone", () => {
    const src = readFileSync(ROOT + "skeleton/browser/document-view.ts", "utf8");
    for (const m of src.matchAll(/from "([^"]+)"/g)) expect(m[1]!.startsWith("./"), m[1]).toBe(true);
    expect(renderDocument.length).toBe(2);
  });
});
