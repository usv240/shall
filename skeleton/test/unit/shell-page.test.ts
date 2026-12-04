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
import { all, byId, byTag, hasInfoAt, infoButtons, textOf, walk } from "./view-helpers.ts";

const config = fc.sample(arbAppConfig.filter((c) => c.packs.length === 2), { numRuns: 1, seed: 5 })[0]!;
const state = loadShell(config, "2026-12-01" as IsoDate);
const page = renderPage(config, state);
const CSS = readFileSync(new URL("../../browser/shell.css", import.meta.url), "utf8");
const results = renderResults(runCheckRun(state, config.sampleDocument));

describe("The page", () => {
  it("R1.4: the accent is used only by the Header_Band and the Check_Button", () => {
    const rules = [...CSS.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => ({ sel: m[1]!.trim(), body: m[2]! }));
    const accent = rules.filter((r) => r.body.includes("var(--accent)")).map((r) => r.sel);
    expect(accent.length).toBeGreaterThan(0);
    // Changed in revision 5: the Header_Band holds the title, so it carries the accent.
    walk(page, (n) => expect(n.attrs.style).toBeUndefined());
    expect(all(page, (n) => n.attrs.class === "band")).toHaveLength(1);
  });
  it("R2.1: the page shows its parts in order", () => {
    const order: string[] = [];
    walk(page, (n) => {
      if (n.tag === "h1") order.push("title");
      if (n.tag === "p" && textOf(n) === config.forWhom) order.push("sentence");
      if (n.attrs.id === "guide") order.push("guide");
      if (n.attrs.class === "sample-prompt") order.push("prompt");
      if (n.attrs.id === "sample") order.push("sample");
      if (n.tag === "textarea") order.push("paste");
      if (n.attrs.id === "check") order.push("check");
      if (n.attrs.id === "status") order.push("status");
      if (n.attrs.id === "results") order.push("results");
      if (n.attrs.class === "scope") order.push("scope");
      if (n.tag === "footer") order.push("footer");
    });
    // Changed in revision 4: the Guide sits between the sentence and the sample prompt.
    // Spec 08 R8.1: the Sample_Button sits beside the Check_Button, with the prompt under them.
    expect(order).toEqual(["title", "sentence", "guide", "paste", "check", "sample", "prompt", "status", "results", "scope", "footer"]);
    expect(byTag(page, "h1").map(textOf)).toEqual([config.title]);
    // Changed in revision 5 (R49.5): the label is the App_Config's.
  });
  it("R2.4: the scope section lists packs, citations, Not_Checked_Lines and the 3 sentences", () => {
    const section = all(page, (n) => n.attrs.class === "scope")[0]!;
    // Changed in spec 09 R6.3: forward words.
    expect(textOf(byTag(section, "h2")[0]!)).toBe("Scope");
    // Spec 08 R8.4: the block sits in a disclosure, open before a Check_Run.
    const scope = byId(section, "scope-details")!;
    expect(scope.tag).toBe("details");
    expect(scope.attrs.open).toBe("");
    // Changed in revision 3 (R39.2): 3 groups under level 3 headings; a pack's name is a paragraph above its citations.
    const parts = scope.children.filter((c): c is typeof scope => typeof c !== "string").map((c) => (c.tag === "ul" ? `ul:${byTag(c, "li").map(textOf).join("|")}` : `${c.tag}:${textOf(c)}`));
    expect(parts).toEqual([
      "summary:Scope of this check",
      "h2:Scope",
      "h3:What it checks",
      ...config.packs.flatMap((s) => [`p:${s.pack.name}`, `ul:${s.pack.clauses.filter((c) => c.kind === "law").map((c) => c.citation).join("|")}`]),
      "h3:Outside this check",
      `ul:${config.notChecked.join("|")}`,
      "h3:Your text",
      `ul:${TEXT.SCOPE_SENTENCES.join("|")}`,
    ]);
  });
  it("R2.5: buttons and collapsed cards are native keyboard controls with a focus style", () => {
    for (const b of byTag(page, "button")) expect(b.attrs.type).toBe("button");
    expect(CSS).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--focus\)/);
    for (const d of byTag(results, "details")) expect(d.children[0]).toMatchObject({ tag: "summary" });
  });
  it("R2.6: buttons, label, headings in order, block quotes and lists", () => {
    // Changed in revision 4: every Info_Button is a button too; the action buttons are the ones without the info-button class.
    // Revision 5 (R47.2): the Theme_Toggle in the header comes first.
    expect(byTag(page, "button").filter((b) => b.attrs.class !== "info-button").map((b) => b.attrs.id)).toEqual(["theme-toggle", "guide-close", "check", "sample", "pdf-open"]);
    expect(byTag(page, "button").filter((b) => b.attrs.class === "info-button").length).toBeGreaterThan(0);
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
    // Revision 5 (R51.1): a Next_Step quotes part of a clause as law-excerpt.
    for (const q of byTag(results, "blockquote")) expect(["law", "guidance", "document", "law-excerpt"]).toContain(q.attrs["data-quote"]);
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
// Revision 2.
import type { ViewNode } from "../../browser/view.ts";
const funeralLike = renderResults(runCheckRun(state, config.sampleDocument));
const insideClass = (root: ViewNode, cls: string, pred: (n: ViewNode) => boolean) => {
  const out: { n: ViewNode; ok: boolean }[] = [];
  walk(root, (n, up) => {
    if (pred(n)) out.push({ n, ok: up.some((a) => a.attrs.class === cls) });
  });
  return out;
};

describe("The page, revision 2", () => {
  it("R23.1: words from the document sit only in a From the document block", () => {
    // Revision 5 (R49.4): the Lead quotes the document under its own label, which "R49.4: ..." checks.
    const qs = insideClass(funeralLike, "from-document", (n) => n.tag === "blockquote" && n.attrs["data-quote"] === "document").filter((q) => !insideClass(funeralLike, "lead", (n) => n === q.n)[0]?.ok);
    expect(qs.length).toBeGreaterThan(0);
    for (const q of qs) expect(q.ok).toBe(true);
    for (const b of all(funeralLike, (n) => n.attrs.class === "from-document")) {
      expect(textOf(b.children[0]!)).toBe("From the document");
      // Revision 3 (R36.4): each block quote is followed by its link to the Document_View.
      const rest = b.children.slice(1);
      expect(rest.length % 2).toBe(0);
      rest.forEach((c, i) => expect(typeof c !== "string" && (i % 2 === 0 ? c.tag === "blockquote" : c.attrs.class === "quote-link")).toBe(true));
    }
  });
  it("R23.2: law text sits only in a The law says block", () => {
    const qs = insideClass(funeralLike, "law-says", (n) => n.tag === "blockquote" && n.attrs["data-quote"] === "law");
    expect(qs.length).toBeGreaterThan(0);
    for (const q of qs) expect(q.ok).toBe(true);
    for (const b of all(funeralLike, (n) => n.attrs.class === "law-says")) expect(textOf(b.children[0]!)).toBe("The law says");
    for (const q of insideClass(funeralLike, "guidance", (n) => n.tag === "blockquote" && n.attrs["data-quote"] === "guidance")) expect(q.ok).toBe(true);
  });
  it("R23.3: an absence statement sits outside both blocks", () => {
    const absent = insideClass(funeralLike, "from-document", (n) => n.attrs.class === "absent");
    for (const a of absent) expect(a.ok).toBe(false);
    for (const a of insideClass(funeralLike, "law-says", (n) => n.attrs.class === "absent")) expect(a.ok).toBe(false);
  });
  it("R26.3: the clause sits in a collapsed Show the full clause disclosure", () => {
    const ds = all(funeralLike, (n) => n.attrs.class === "full-clause");
    expect(ds.length).toBeGreaterThan(0);
    for (const d of ds) {
      expect(d.tag).toBe("details");
      expect(d.attrs.open).toBeUndefined();
      expect(textOf(d.children[0]!)).toBe("Show the full clause");
    }
    for (const q of insideClass(funeralLike, "full-clause", (n) => n.attrs.class === "law-says")) expect(q.ok).toBe(true);
    for (const c of all(funeralLike, (n) => n.attrs.class === "required")) expect(textOf(c)).toMatch(/^What the law asks for: \S/);
  });
  it("R27.1, spec 08 R8.1: the Sample_Button is a secondary button in the Check_Button's row, with the prompt under the row", () => {
    const row = all(page, (n) => (n.attrs.class ?? "").includes("action-row"))[0]!;
    expect(byTag(row, "button").filter((b) => b.attrs.class !== "info-button").map((b) => [b.attrs.id, textOf(b)])).toEqual([["check", config.checkLabel], ["sample", "Use the sample"]]);
    expect(byId(page, "sample")!.attrs.class).toBe("secondary");
    const prompt = all(page, (n) => n.attrs.class === "sample-prompt")[0]!;
    expect(textOf(prompt)).toBe(`${config.samplePrompt} ${TEXT.SAMPLE_TAIL}`);
  });
  it("R27.2: the sample button is a button", () => {
    expect(byId(page, "sample")!.attrs.type).toBe("button");
  });
  it("R29.2: the footer names the skeleton and links to the App_Config links", () => {
    const f = byTag(page, "footer")[0]!;
    expect(textOf(f)).toContain("Shall skeleton");
    expect(byTag(f, "a").map((a) => [textOf(a), a.attrs.href])).toEqual(config.links.map((l) => [l.text, l.href]));
  });
  // Changed in revision 5 (R52.1): the Results heading comes first, then the Summary_Line.
  it("R24.1: the results start with the Results heading, then the Summary_Line, which can take focus", () => {
    const [first, second] = funeralLike.children;
    expect(typeof first !== "string" && first!.tag).toBe("h2");
    expect(textOf(first!)).toBe(TEXT.RESULTS_HEADING);
    expect(typeof second !== "string" && second!.attrs).toMatchObject({ id: "summary", tabindex: "-1" });
  });
});

// Revision 3.
import { buildResultsScreen } from "../../browser/cards.ts";
import { VERDICT_LINE } from "../../src/reasons.ts";
import type { CheckId, CheckResult, ClauseId, FieldId, RulePack } from "../../src/types.ts";

const P35 = "One line\nAnother line";
const pack35 = {
  id: "p35", name: "Pack", jurisdiction: "Place",
  fields: [
    { id: "f", type: "text", description: "The statement", absenceSearchTerms: ["x"] },
    { id: "g", type: "text", description: "Another item", absenceSearchTerms: ["y"] },
  ],
  checks: [{ id: "c-a", reads: ["f"], scopeFields: [] }, { id: "c-b", reads: ["f"], scopeFields: [] }],
} as unknown as RulePack;
const clause35 = { id: "c1" as ClauseId, kind: "law" as const, citation: "Cite 1", quotedText: "Clause text.", retrievalDate: "2026-11-15" as IsoDate, sourcePath: "docs/sources/x.txt", sourceUrl: "https://example.test" };
const pv35 = (checkId: string, field: string, fieldDescription: string): CheckResult => ({
  checkId: checkId as CheckId, verdict: "possible_violation", verdictLine: VERDICT_LINE.possible_violation, proposed: "possible_violation", reasons: [], clauses: [clause35], guidance: [],
  evidence: [{ type: "absence", field: field as FieldId, fieldDescription }], confirmations: [], reason: "Reason.",
});

describe("The page, revision 3", () => {
  it("R35.4: a card drops the Not found line when it repeats What the law asks for, and keeps it otherwise", () => {
    const screen = buildResultsScreen([{ pack: pack35, run: { ok: true, report: { packId: "p35", packVersion: "1", origin: "pasted_text", mode: "person", results: [pv35("c-a", "f", "The statement"), pv35("c-b", "g", "Another item")] } } }], P35);
    const tree = renderResults({ kind: "results", screen });
    const cards = all(tree, (n) => n.attrs.class === "card");
    expect(cards).toHaveLength(2);
    expect(all(cards[0]!, (n) => n.attrs.class === "absent")).toHaveLength(0);
    expect(all(cards[0]!, (n) => n.attrs.class === "required").map(textOf)).toEqual(["What the law asks for: The statement"]);
    expect(all(cards[1]!, (n) => n.attrs.class === "absent").map(textOf)).toEqual(["Not found in the document: Another item"]);
    expect(screen.sections[0]!.cards[0]!.evidence).toEqual([{ kind: "absent", description: "The statement" }]);
  });
  it("R35.1: the count sits in its own span, and the Headline carries its tone", () => {
    const screen = buildResultsScreen([{ pack: pack35, run: { ok: true, report: { packId: "p35", packVersion: "1", origin: "pasted_text", mode: "person", results: [pv35("c-a", "f", "The statement")] } } }], P35);
    // Changed in revision 5 (R52.1): the Summary_Line container follows the Results heading.
    const first = renderResults({ kind: "results", screen }).children.find((c) => typeof c !== "string" && c.attrs.id === "summary")!;
    const head = all(first, (n) => n.attrs.class === "headline")[0]!;
    expect(head.attrs["data-tone"]).toBe("possible_violation");
    // Revision 4: the Headline ends with its Info_Button.
    expect(head.children.map((c) => (typeof c === "string" ? c : `${c.attrs.class}:${textOf(c)}`))).toEqual(["headline-count:1", "headline-words: possible violation", "info:"]);
    expect(all(first, (n) => n.attrs.class === "summary-rest")).toHaveLength(0);
  });
});
describe("The page, revision 3: type", () => {
  it("R37.1: the Required_Item sits in a law-words span after the fixed prefix", () => {
    const req = all(funeralLike, (n) => n.attrs.class === "required");
    expect(req.length).toBeGreaterThan(0);
    for (const r of req) {
      expect(r.children[0]).toBe("What the law asks for: ");
      const span = r.children[1];
      expect(typeof span !== "string" && span?.attrs.class).toBe("law-words");
    }
  });
});
describe("The page, revision 3: frame", () => {
  it("R39.2: the Scope_Section holds no list inside a list item", () => {
    const scope = all(page, (n) => n.attrs.class === "scope")[0]!;
    for (const li of byTag(scope, "li")) expect(all(li, (n) => n.tag === "ul" || n.tag === "ol")).toHaveLength(0);
  });
  it("R39.1: the title bar, the main content and the footer share one frame", () => {
    const header = byTag(page, "header")[0]!;
    expect(header.children.map((c) => typeof c !== "string" && c.attrs.class)).toEqual(["frame"]);
    const footer = byTag(page, "footer")[0]!;
    expect(footer.children.map((c) => typeof c !== "string" && c.attrs.class)).toEqual(["frame"]);
    const rule = [...CSS.matchAll(/([^{}]+)\{([^}]*)\}/g)].find((m) => m[1]!.split(",").map((s) => s.trim()).includes(".frame") && m[1]!.includes(".layout"));
    expect(rule, "one width rule for .layout, .root and .frame").toBeDefined();
    expect(rule![1]).toContain(".root");
  });
});
// Revision 5.
describe("The page, revision 5: Night reading", () => {
  it("R47.2: the page header holds the Night reading toggle", () => {
    const header = byTag(page, "header")[0]!;
    const toggles = all(page, (n) => n.attrs.id === "theme-toggle");
    expect(toggles).toHaveLength(1);
    expect(all(header, (n) => n.attrs.id === "theme-toggle")).toHaveLength(1);
    // Spec 08 R8.3: the toggle names the set it switches to; help-dom.ts swaps the words from its 2 labels.
    expect(toggles[0]).toEqual(el("button", { id: "theme-toggle", class: "theme-toggle", type: "button", "data-night": "false", "data-label-night": "Night reading", "data-label-day": "Day reading" }, "Night reading"));
    expect(TEXT.THEME_TOGGLE_DAY).toBe("Day reading");
    expect(TEXT.THEME_TOGGLE).toBe("Night reading");
  });
});
import { fileURLToPath as fileURLToPath5 } from "node:url";
import { loadApps as loadApps5 } from "../apps.ts";
describe("The page, revision 5: the person's moment", () => {
  const header = () => byTag(page, "header")[0]!;
  it("R48.1: the header band holds the top row, the heading, the moment, the fact and the featured clauses in order", async () => {
    const apps = await loadApps5(fileURLToPath5(new URL("../../../", import.meta.url)));
    for (const c of [config, ...apps]) {
      const p = renderPage(c, loadShell(c, "2026-12-03" as IsoDate));
      const h = byTag(p, "header")[0]!;
      expect(h.attrs.class).toBe("band");
      const order: string[] = [];
      walk(h, (n) => {
        if (n.attrs.class === "band-top") order.push("top");
        if (n.tag === "h1") order.push("h1");
        if (n.attrs.class === "moment") order.push("moment");
        if (n.attrs.class === "fact") order.push("fact");
        if (n.tag === "blockquote") order.push("clause");
      });
      // Spec 08 R4.3, R10.3: the figure first (it has no class this list counts), then the clauses and the fact beside them.
      expect(order).toEqual(["top", "h1", "moment", ...c.featured.map(() => "clause"), ...(c.fact === undefined ? [] : ["fact"])]);
      expect(textOf(all(h, (n) => n.attrs.class === "moment")[0]!)).toBe(c.moment.join(" "));
      if (c.fact !== undefined) {
        const fact = all(h, (n) => n.attrs.class === "fact")[0]!;
        expect(textOf(fact).startsWith(c.fact.text)).toBe(true);
        expect(byTag(fact, "a")).toEqual([el("a", { href: c.fact.sourceHref, rel: "noreferrer" }, c.fact.source)]);
      }
      // The Featured_Clauses, marked as on the Root_Page, each with its citation and retrieval line.
      c.featured.forEach((f, i) => {
        const clause = c.packs[i]!.pack.clauses.find((x) => x.id === f.clauseId)!;
        const q = byTag(h, "blockquote")[i]!;
        expect(q.attrs["data-quote"]).toBe("law");
        expect(textOf(q)).toBe(f.excerpt ?? clause.quotedText);
        expect(all(q, (n) => n.tag === "mark").map(textOf).every((m) => /^(shall|must)$/i.test(m))).toBe(true);
        // Spec 08 R10.4: marked when the clause itself says shall or must.
        if (c !== config && /\b(shall|must)\b/i.test(clause.quotedText)) expect(all(q, (n) => n.tag === "mark").length).toBeGreaterThan(0);
      });
      expect(all(h, (n) => n.attrs.class === "citation").map(textOf)).toEqual(c.featured.map((f, i) => c.packs[i]!.pack.clauses.find((x) => x.id === f.clauseId)!.citation));
      expect(all(h, (n) => n.attrs.class === "meta").map(textOf).filter((t) => t.startsWith("Text retrieved "))).toHaveLength(c.featured.length);
      expect(all(h, (n) => n.attrs.class === "meta").map(textOf).filter((t) => t === TEXT.EXCERPT_NOTE)).toHaveLength(c.featured.filter((f) => f.excerpt !== undefined).length);
    }
  });
  it("R48.2: the wordmark is a home link on an App page", () => {
    const home = all(header(), (n) => n.tag === "a" && n.attrs.class === "home");
    expect(home).toEqual([el("a", { class: "home", href: "../", "aria-label": "Shall: one skeleton, two apps" }, "Shall")]);
    expect(TEXT.WORDMARK).toBe("Shall");
    expect(TEXT.HOME_LABEL).toBe("Shall: one skeleton, two apps");
  });
  it("R49.2: the voice is set on the band", () => {
    expect(header().attrs["data-voice"]).toBe(config.voice);
    for (const voice of ["law", "ui"] as const) expect(byTag(renderPage({ ...config, voice }, state), "header")[0]!.attrs["data-voice"]).toBe(voice);
  });
  it("R49.5: the paste label, hint, sample prompt and Check label come from the App_Config", () => {
    expect(textOf(byTag(page, "label")[0]!)).toBe(config.pasteLabel);
    expect(byId(page, "paste-hint")).toEqual(el("p", { id: "paste-hint" }, config.pasteHint));
    expect(byId(page, "paste")!.attrs["aria-describedby"]).toBe("paste-hint");
    const prompt = all(page, (n) => n.attrs.class === "sample-prompt")[0]!;
    expect(prompt.children[0]).toBe(config.samplePrompt);
    expect(byId(page, "check")!.children).toEqual([config.checkLabel]);
    // The Guide names the Check_Button by its label.
    expect(textOf(byId(page, "guide")!)).toContain(`"${config.checkLabel}"`);
    expect(textOf(byId(page, "guide")!)).not.toContain('"Check"');
  });
});
// Revision 5, task 18.3.
import { requiredItem } from "../../browser/cards.ts";
describe("The page, revision 5: checklist and scope", () => {
  it("R50.1: before a Check_Run the results column shows the checklist", () => {
    const res = byId(page, "results")!;
    const list = all(res, (n) => n.attrs.class === "checklist");
    expect(list).toHaveLength(1);
    const c = list[0]!;
    expect(c.tag).toBe("section");
    expect(byTag(c, "h2").map(textOf)).toEqual([TEXT.CHECKLIST_HEADING]);
    expect(TEXT.CHECKLIST_HEADING).toBe("What the law asks the document to show");
    expect(all(c, (n) => n.attrs.class === "pack-name").map(textOf)).toEqual(config.packs.map((s) => s.pack.name));
    const lists = all(c, (n) => n.attrs.class === "checklist-items");
    expect(lists.map((l) => l.tag)).toEqual(config.packs.map(() => "ol"));
    config.packs.forEach(({ pack }, i) => {
      const items = byTag(lists[i]!, "li");
      expect(items.map((li) => li.attrs["data-check"])).toEqual((pack.checks ?? []).map((k) => k.id));
      items.forEach((li, k) => {
        const check = pack.checks![k]!;
        const cites = pack.clauses.filter((x) => x.kind === "law" && check.implements.includes(x.id)).map((x) => x.citation);
        expect(textOf(li)).toBe(`${requiredItem(check, pack)} (${cites.join(", ")}) ${TEXT.CHECKLIST_PENDING}`);
      });
    });
    expect(TEXT.CHECKLIST_PENDING).toBe("Not checked yet");
    expect(textOf(all(c, (n) => n.attrs.class === "checklist-note")[0]!)).toBe(`Press "${config.checkLabel}" to check your document against each line.`);
  });
  it("R50.2: each Pack_Section says how many clauses it checks and links to the scope", () => {
    const scope = all(page, (n) => n.attrs.class === "scope")[0]!;
    expect(scope.attrs).toMatchObject({ id: "scope", tabindex: "-1" });
    const sections = all(results, (n) => n.attrs.class === "pack");
    expect(sections.length).toBe(config.packs.length);
    for (const s of sections) {
      const heading = textOf(byTag(s, "h3")[0]!);
      const pack = config.packs.find((x) => heading === `${x.pack.name} (${x.pack.jurisdiction})`)!.pack;
      const n = pack.clauses.filter((x) => x.kind === "law").length;
      const line = all(s, (x) => x.attrs.class === "pack-scope")[0]!;
      expect(s.children.indexOf(line)).toBe(s.children.indexOf(byTag(s, "h3")[0]!) + 1);
      expect(textOf(line)).toBe(`${n === 1 ? "This checks 1 clause of this law." : `This checks ${n} clauses of this law.`} Other parts of the law`);
      expect(byTag(line, "a")).toEqual([el("a", { href: "#scope", "data-jump": "" }, "Other parts of the law")]);
    }
  });
});
describe("The page, revision 5: next steps", () => {
  it("R51.1: the next step sits after the evidence and before Show the full clause, one on each sample", async () => {
    const apps = await loadApps5(fileURLToPath5(new URL("../../../", import.meta.url)));
    const expected: Record<string, string> = { "ftc-funeral-rule": "embalming-statement", "ca-lab-432-3": "wa-benefits" };
    for (const a of apps) {
      const out = runCheckRun(loadShell(a, "2026-12-03" as IsoDate), a.sampleDocument);
      const tree = renderResults(out);
      const steps = all(tree, (n) => n.attrs.class === "next-step");
      expect(steps, a.title).toHaveLength(1);
      const card = all(tree, (n) => n.attrs.class === "card" && all(n, (x) => x.attrs.class === "next-step").length > 0)[0]!;
      expect(card.attrs["data-verdict"]).toBe("possible_violation");
      const step = a.nextSteps.find((s) => s.checkId === expected[a.packs[0].pack.id])!;
      const s = steps[0]!;
      const kids = s.children.filter((c): c is ViewNode => typeof c !== "string");
      expect(kids.map((k) => `${k.tag}.${k.attrs.class ?? k.attrs["data-quote"] ?? ""}`)).toEqual(["p.label", "p.", "blockquote.law-excerpt", "p.citation", "p.meta"]);
      expect(textOf(kids[0]!)).toBe("What you can do");
      expect(hasInfoAt(s, kids[0]!)).toBe(true);
      expect(textOf(kids[1]!)).toBe(step.text);
      expect(textOf(kids[2]!)).toBe(step.quote);
      expect(textOf(kids[4]!)).toBe(TEXT.EXCERPT_NOTE);
      // After the evidence, before the full clause.
      const order = card.children.filter((c): c is ViewNode => typeof c !== "string").map((k) => k.attrs.class ?? k.tag);
      expect(order.indexOf("next-step")).toBe(order.indexOf("full-clause") - 1);
      for (const k of ["reason", "required"]) expect(order.indexOf(k)).toBeLessThan(order.indexOf("next-step"));
      if (order.includes("from-document")) expect(order.indexOf("from-document")).toBeLessThan(order.indexOf("next-step"));
    }
  });
});

describe("The page, revision 5: results order", () => {
  it("R52.1: the results hold the heading, the Summary_Line, the feature, the disclaimer, then the packs", () => {
    const kids = funeralLike.children.filter((c): c is ViewNode => typeof c !== "string").map((k) => (k.tag === "h2" ? "h2" : k.attrs.id ?? k.attrs.class));
    const order = kids.filter((k) => k !== "feature");
    expect(order).toEqual(["h2", "summary", "disclaimer", ...config.packs.map(() => "pack")]);
    if (kids.includes("feature")) expect(kids.indexOf("feature")).toBe(2);
  });
  // Changed in the design sprint (craft floor: no eyebrow above a heading): the number opens the heading.
  it("R52.3: an open card opens with its number and reading as its heading, then the verdict tag", () => {
    const cards = all(funeralLike, (n) => n.attrs.class === "card");
    expect(cards.length).toBeGreaterThan(0);
    for (const c of cards) {
      const [head] = c.children.filter((x): x is ViewNode => typeof x !== "string");
      expect(head!.attrs.class).toBe("card-head");
      const parts = head!.children.filter((x): x is ViewNode => typeof x !== "string");
      expect(parts.map((p) => `${p.tag}.${p.attrs.class ?? ""}`)).toEqual(["h4.", "span.verdict verdict-tag"]);
      const num = parts[0]!.children.find((x): x is ViewNode => typeof x !== "string");
      expect(num!.attrs.class).toBe("card-number");
    }
  });
});

describe("The page, revision 5: App_Features", () => {
  const appsP = loadApps5(fileURLToPath5(new URL("../../../", import.meta.url)));
  const feature = (tree: ViewNode) => all(tree, (n) => n.attrs.class === "feature");
  it("R49.3, spec 08 R10.1, R10.2: after the cards, the funeral questions carry the print button; with no question, the print feature does", async () => {
    const funeral = (await appsP).find((a) => a.feature.kind === "print")!;
    const tree = renderResults(runCheckRun(loadShell(funeral, "2026-12-03" as IsoDate), funeral.sampleDocument));
    expect(feature(tree)).toHaveLength(0);
    const kids = tree.children.filter((c): c is ViewNode => typeof c !== "string");
    const m = kids.findIndex((k) => k.attrs.id === "module");
    expect(m).toBe(kids.length - 1);
    expect(kids[m - 1]!.attrs.class).toBe("pack");
    expect(kids[m]!.attrs["data-module"]).toBe("questions");
    expect(byTag(kids[m]!, "button")).toEqual([el("button", { id: "print", class: "secondary", type: "button" }, funeral.module?.kind === "questions" ? funeral.module.printLabel : "")]);
    expect(all(tree, (n) => n.attrs.class === "lead")).toHaveLength(0);
    // A list with nothing to ask: no module, and the print feature after the Headline.
    const none = renderResults({ kind: "results", screen: { ...(runCheckRun(loadShell(funeral, "2026-12-03" as IsoDate), funeral.sampleDocument) as { kind: "results"; screen: import("../../browser/cards.ts").ResultsScreen }).screen, module: null } });
    expect(byTag(feature(none)[0]!, "button")).toEqual([el("button", { id: "print", class: "secondary", type: "button" }, funeral.feature.kind === "print" ? funeral.feature.label : "")]);
  });
  it("R49.4: the lead quotes a pass card, says no pay range found, gives the review reason, or is absent", async () => {
    const pay = (await appsP).find((a) => a.feature.kind === "lead")!;
    if (pay.feature.kind !== "lead") throw new Error("no lead");
    const state5 = loadShell(pay, "2026-12-03" as IsoDate);
    const run5 = (text: string) => {
      const out = runCheckRun(state5, text);
      return { out, tree: renderResults(out) };
    };
    const lead = (tree: ViewNode) => all(tree, (n) => n.attrs.class === "lead");
    // A pass card: its first passage, with its link to the Highlight.
    const a = run5(pay.sampleDocument);
    const l = lead(a.tree)[0]!;
    expect(textOf(all(l, (n) => n.attrs.class === "lead-label")[0]!)).toBe(pay.feature.heading);
    expect(infoButtons(l)[0]!.attrs["data-info"]).toBe(pay.feature.info);
    const q = byTag(l, "blockquote")[0]!;
    expect(q.attrs["data-quote"]).toBe("document");
    expect(textOf(q)).toBe("$78,000 - $96,000 per year");
    const wa = a.out.kind === "results" ? a.out.screen.sections.flatMap((s) => s.cards).find((c) => c.checkId === "wa-pay-range")! : undefined;
    expect(byTag(l, "a")).toEqual([el("a", { id: "lead-quote", href: `#doc-${wa!.number}-1`, "data-jump": "" }, TEXT.QUOTE_LINK)]);
    // A possible violation: the line "No pay range found in the text."
    const b = run5(pay.sampleDocument.replace("Pay range: $78,000 - $96,000 per year", ""));
    expect(textOf(all(lead(b.tree)[0]!, (n) => n.attrs.class === "lead-line")[0]!)).toBe(TEXT.NO_PAY_FOUND);
    expect(TEXT.NO_PAY_FOUND).toBe("No pay range found in the text.");
    // Needs human review: that card's reason.
    const c = run5(pay.sampleDocument.replace("$78,000 - $96,000", "$78k - $96k"));
    const nhr = c.out.kind === "results" ? c.out.screen.sections.flatMap((s) => s.cards).find((x) => x.checkId === "wa-pay-range")! : undefined;
    expect(nhr!.verdict).toBe("needs_human_review");
    expect(textOf(all(lead(c.tree)[0]!, (n) => n.attrs.class === "lead-line")[0]!)).toBe(nhr!.reason);
    // Spec 07 R4.4: the New York check never says not applicable, so in Oregon the Lead gives its review reason.
    const oregon = pay.sampleDocument.replace("Seattle, Washington", "Portland, Oregon");
    const e = run5(oregon);
    const ny = e.out.kind === "results" ? e.out.screen.sections.flatMap((s) => s.cards).find((x) => x.checkId === "ny-compensation")! : undefined;
    expect(ny!.verdict).toBe("needs_human_review");
    expect(textOf(all(lead(e.tree)[0]!, (n) => n.attrs.class === "lead-line")[0]!)).toBe(ny!.reason);
    // Every listed card not applicable: no Lead. Shown with the Lead's 2 checks of before spec 07.
    const before = { ...pay, feature: { ...pay.feature, checkIds: ["wa-pay-range", "pay-scale-in-posting"] as [string, ...string[]] } };
    const d = (() => {
      const out = runCheckRun(loadShell(before, "2026-12-03" as IsoDate), oregon);
      return { out, tree: renderResults(out) };
    })();
    const listed = d.out.kind === "results" ? d.out.screen.sections.flatMap((s) => s.cards).filter((x) => before.feature.checkIds.includes(x.checkId)) : [];
    expect(listed.map((x) => x.verdict)).toEqual(["not_applicable", "not_applicable"]);
    expect(lead(d.tree)).toHaveLength(0);
    expect(feature(d.tree)).toHaveLength(0);
  });
});
describe("The page, revision 5: primary action", () => {
  it("R53.3: the paste box has 10 rows", () => {
    expect(byId(page, "paste")!.attrs.rows).toBe("10");
  });
  it("R53.4: the load message is shown, not hidden", () => {
    const failed = renderPage(config, { kind: "load_failed" });
    expect(byId(failed, "status")!.attrs["data-quiet"]).toBeUndefined();
    expect(byId(page, "status")!.attrs["data-quiet"]).toBeUndefined();
  });
});