// Spec 03, the page (Requirement 2, R1.4, R3.2), on renderPage and renderResults.
import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { renderPage, renderResults } from "../../browser/render.ts";
import * as TEXT from "../../browser/shell-text.ts";
import { el, toHtml } from "../../browser/view.ts";
import type { IsoDate } from "../../src/types.ts";
import { arbAppConfig } from "../arbitraries-shell.ts";
import { all, byId, byTag, textOf, walk } from "./view-helpers.ts";

const config = fc.sample(arbAppConfig.filter((c) => c.packs.length === 2), { numRuns: 1, seed: 5 })[0]!;
const state = loadShell(config, "2026-12-01" as IsoDate);
const page = renderPage(config, state);
const CSS = readFileSync(new URL("../../browser/shell.css", import.meta.url), "utf8");
const results = renderResults(runCheckRun(state, config.sampleDocument));

describe("The page", () => {
  it("R1.4: the accent is used only by the title bar and the Check_Button", () => {
    const rules = [...CSS.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => ({ sel: m[1]!.trim(), body: m[2]! }));
    const accent = rules.filter((r) => r.body.includes("var(--accent)")).map((r) => r.sel);
    expect(accent.length).toBeGreaterThan(0);
    for (const s of accent) expect(s.split(",").every((x) => /^\s*(\.title-bar|#check)(:[a-z-]+)?\s*$/.test(x)), s).toBe(true);
    walk(page, (n) => expect(n.attrs.style).toBeUndefined());
    expect(all(page, (n) => n.attrs.class === "title-bar")).toHaveLength(1);
  });
  it("R2.1: the page shows its parts in order", () => {
    const order: string[] = [];
    walk(page, (n) => {
      if (n.tag === "h1") order.push("title");
      if (n.tag === "p" && textOf(n) === config.forWhom) order.push("sentence");
      if (n.tag === "textarea") order.push("paste");
      if (n.attrs.id === "check") order.push("check");
      if (n.attrs.id === "sample") order.push("sample");
      if (n.attrs.class === "scope") order.push("scope");
    });
    expect(order).toEqual(["title", "sentence", "paste", "check", "sample", "scope"]);
    expect(byTag(page, "h1").map(textOf)).toEqual([config.title]);
    expect(textOf(byTag(page, "label")[0]!)).toBe("Paste the text of the document");
  });
  it("R2.4: the scope section lists packs, citations, Not_Checked_Lines and the 3 sentences", () => {
    const scope = all(page, (n) => n.attrs.class === "scope")[0]!;
    expect(textOf(byTag(scope, "h2")[0]!)).toBe("What this checks and what it does not");
    const items = byTag(scope, "li").map((li) => (li.children.find((c) => typeof c === "string") as string | undefined) ?? "");
    const expected = [
      ...config.packs.flatMap((s) => [s.pack.name, ...s.pack.clauses.filter((c) => c.kind === "law").map((c) => c.citation)]),
      ...config.notChecked,
      ...TEXT.SCOPE_SENTENCES,
    ];
    expect(items).toEqual(expected);
  });
  it("R2.5: buttons and collapsed cards are native keyboard controls with a focus style", () => {
    for (const b of byTag(page, "button")) expect(b.attrs.type).toBe("button");
    expect(CSS).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px solid #005FCC/);
    for (const d of byTag(results, "details")) expect(d.children[0]).toMatchObject({ tag: "summary" });
  });
  it("R2.6: buttons, label, headings in order, block quotes and lists", () => {
    expect(byTag(page, "button").map((b) => b.attrs.id)).toEqual(["check", "sample"]);
    expect(byTag(page, "label")[0]!.attrs.for).toBe("paste");
    expect(byTag(page, "textarea")[0]!.attrs.id).toBe("paste");
    const levels: number[] = [];
    const combined = el("div", {}, ...page.children.flatMap((c) => (typeof c !== "string" && c.tag === "main" ? [el("main", {}, ...c.children.flatMap((x) => (typeof x !== "string" && x.attrs.id === "results" ? [results] : [x])))] : [c])));
    walk(combined, (n) => {
      const m = /^h([1-6])$/.exec(n.tag);
      if (m) levels.push(Number(m[1]));
    });
    expect(levels[0]).toBe(1);
    for (let i = 1; i < levels.length; i++) expect(levels[i]! - levels[i - 1]!, String(levels)).toBeLessThanOrEqual(1);
    expect(byTag(results, "blockquote").length).toBeGreaterThan(0);
    for (const q of byTag(results, "blockquote")) expect(["law", "guidance", "document"]).toContain(q.attrs["data-quote"]);
    expect(byTag(page, "ul").length).toBeGreaterThan(0);
  });
  it("R2.8: the page has a polite status live region", () => {
    const status = byId(page, "status")!;
    expect(status.attrs).toMatchObject({ role: "status", "aria-live": "polite" });
    expect(TEXT.STATUS_CHECKING).toBe("Checking");
    expect(TEXT.STATUS_READY).toBe("Results are ready");
  });
  it("R3.2: on load_failed the Check_Button is disabled and the status line holds the load message", () => {
    const failed = renderPage(config, { kind: "load_failed" });
    expect(byId(failed, "check")!.attrs.disabled).toBe("");
    expect(textOf(byId(failed, "status")!)).toBe(TEXT.LOAD_FAILED);
    expect(byId(page, "check")!.attrs.disabled).toBeUndefined();
  });
  it("R2.6: toHtml escapes & < > \" and ' in text and attribute values, so a pasted <script> stays text", () => {
    expect(toHtml(el("p", { title: `a"b'<&>` }, "<script>alert(1)</script> & 'x' \"y\""))).toBe(
      '<p title="a&quot;b&#39;&lt;&amp;&gt;">&lt;script&gt;alert(1)&lt;/script&gt; &amp; &#39;x&#39; &quot;y&quot;</p>',
    );
    const out = runCheckRun(state, "<script>x</script>\n" + config.sampleDocument);
    expect(toHtml(renderResults(out))).not.toContain("<script>");
  });
});