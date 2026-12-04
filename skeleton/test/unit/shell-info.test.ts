// Spec 03 revision 4: Info_Buttons (Requirement 41) and the Guide (Requirement 42), on the ViewNode trees.
//
// | Criterion | Test |
// |---|---|
// | R41.1 | "R41.1: every Info_Button comes from info() in skeleton/browser/info.ts" |
// | R41.2 | "R41.2: an Info_Button is a button with an About name, ..." |
// | R41.6 | "R41.6: every Info_Text is 1 or 2 sentences of fewer than 30 words and passes the copy checks" |
// | R41.7 | "R41.7: every place on the App page and the results holds an Info_Button" |
// | R41.8 | "R41.8: every place on the Root_Page holds an Info_Button" |
// | R41.9 | "R41.9: checkAppConfig reports a blank Info_Term, one not in the sentence, and a bad Info_Text" |
// | R42.1 | "R42.1: the Guide sits above the main action, with a heading, 3 steps and a close button" (task 17.2) |
import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkAppConfig, infoTextProblem, type AppConfig } from "../../browser/app-config.ts";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { renderDocument } from "../../browser/document-view.ts";
import { info } from "../../browser/info.ts";
import { guideSteps, renderPage, renderResults } from "../../browser/render.ts";
import { renderRootPage, type RootPageData } from "../../browser/root-page.ts";
import * as TEXT from "../../browser/shell-text.ts";
import { el, type ViewNode } from "../../browser/view.ts";
import type { IsoDate } from "../../src/types.ts";
import { loadApps } from "../apps.ts";
import { arbAppConfig } from "../arbitraries-shell.ts";
import { all, byId, byTag, hasInfoAt, infoButtons, isInfo, textOf, walk } from "./view-helpers.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const apps = await loadApps(ROOT);
const generated = fc.sample(arbAppConfig, { numRuns: 1, seed: 11 })[0]!;


function screens(c: AppConfig) {
  const state = loadShell(c, "2026-12-03" as IsoDate);
  const out = runCheckRun(state, c.sampleDocument);
  const results = renderResults(out);
  const doc = out.kind === "results" ? renderDocument(out.screen, c.sampleDocument) : el("div", {});
  return { page: renderPage(c, state), results, doc };
}

const rootData: RootPageData = {
  // Changed in revision 5 (R54.1): each App has a Panel.
  apps: apps.map((a, i) => ({
    slug: `app-${i}`,
    document: a.rootPanel.document,
    heading: a.rootPanel.heading,
    moment: a.rootPanel.moment,
    action: a.rootPanel.action,
    ...(a.fact === undefined ? {} : { fact: a.fact }),
    href: `app-${i}/`,
    packs: a.packs.map(({ pack }) => ({ name: pack.name, citations: pack.clauses.filter((c) => c.kind === "law").map((c) => c.citation) })),
    featured: [{ text: "A provider shall give the list.", citation: "Test 1(a)", retrievalDate: "2026-11-15", excerpt: true }],
    lines: { packs: 100, settings: 50 },
  })),
  shared: { extractor: 300, engine: 1700, shell: 1000 },
};

describe("Info buttons, revision 4", () => {
  it("R41.1: every Info_Button comes from info() in skeleton/browser/info.ts", () => {
    const files = globSync("skeleton/browser/**/*.ts", { cwd: ROOT }).map((f) => f.replaceAll("\\", "/"));
    // Only info.ts builds the button; help-dom.ts only finds it.
    for (const f of files) {
      const src = readFileSync(ROOT + f, "utf8");
      if (f.endsWith("/info.ts") || f.endsWith("/help-dom.ts")) continue;
      expect(src, f).not.toMatch(/info-button|info-tip/);
    }
    for (const f of ["render.ts", "root-page.ts"]) expect(readFileSync(ROOT + "skeleton/browser/" + f, "utf8"), f).toMatch(/from "\.\/info\.ts"/);
  });

  it("R41.2: an Info_Button is a button with an About name, its text in data-info, no text and no title, followed by an empty status tip", () => {
    const n = info("the sample", "A made-up document.");
    expect(n).toEqual(
      el("span", { class: "info" }, el("button", { type: "button", class: "info-button", "aria-label": "About the sample", "data-info": "A made-up document." }), el("span", { class: "info-tip", role: "status" })),
    );
    for (const c of [...apps, generated]) {
      const { page, results, doc } = screens(c);
      const root = renderRootPage(rootData);
      for (const tree of [page, results, doc, root]) {
        walk(tree, (x) => expect(x.attrs.title, x.tag).toBeUndefined());
        for (const b of infoButtons(tree)) {
          expect(b.attrs.type).toBe("button");
          expect(b.attrs["aria-label"]).toMatch(/^About \S/);
          expect(b.children).toEqual([]);
          expect(b.attrs["data-info"]!.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("R41.6: every Info_Text is 1 or 2 sentences of fewer than 30 words and passes the copy checks", () => {
    const texts = [
      ...Object.values(TEXT.INFO).map((x) => x.text),
      ...Object.values(TEXT.ROOT_INFO).map((x) => x.text),
      ...Object.values(TEXT.VERDICT_INFO),
      ...Object.values(TEXT.READING_INFO),
      ...apps.flatMap((a) => a.infoTerms.map((t) => t.text)),
    ];
    expect(texts.length).toBeGreaterThan(40);
    for (const t of texts) expect(infoTextProblem(t), t).toBeNull();
    for (const x of [...Object.values(TEXT.INFO), ...Object.values(TEXT.ROOT_INFO)]) expect(x.term.trim().length, x.text).toBeGreaterThan(0);
    // The rule itself.
    expect(infoTextProblem("One. Two. Three.")).not.toBeNull();
    expect(infoTextProblem(Array.from({ length: 30 }, () => "word").join(" ") + ".")).not.toBeNull();
    expect(infoTextProblem("This is illegal.")).not.toBeNull();
    expect(infoTextProblem("A violation here.")).not.toBeNull();
    expect(infoTextProblem("Stop" + "\u2014" + "now.")).not.toBeNull();
    expect(infoTextProblem("")).not.toBeNull();
    expect(infoTextProblem("A possible violation is a reason to look.")).toBeNull();
  });

  // Spec 08 R7.1, R7.2 replace R41.7: Info_Buttons only where a newcomer needs them, at most 18 on a checked page.
  it("R41.7, spec 08 R7.1, R7.2: the App page and the results hold Info_Buttons only at the keep list places, at most 18 once checked", () => {
    for (const c of [...apps, generated]) {
      const { page, results, doc } = screens(c);
      const forWhom = all(page, (n) => n.attrs.class === "for-whom")[0]!;
      expect(textOf(forWhom)).toBe(c.forWhom);
      expect(infoButtons(forWhom).map((b) => b.attrs["aria-label"])).toEqual(c.infoTerms.map((t) => `About ${t.term}`));
      expect(hasInfoAt(page, byId(page, "check")!)).toBe(true);
      const cls = (tree: ViewNode, k: string) => all(tree, (n) => (n.attrs.class ?? "").split(" ").includes(k));
      for (const h of cls(results, "headline")) expect(hasInfoAt(results, h)).toBe(true);
      // The verdict's button only on the first card of each verdict.
      const seen = new Set<string>();
      for (const v of cls(results, "verdict")) {
        const first = !seen.has(textOf(v));
        seen.add(textOf(v));
        expect(infoButtons(v).length, textOf(v)).toBe(first ? 1 : 0);
        if (first) expect(infoButtons(v)[0]?.attrs["aria-label"]).toBe(`About ${textOf(v)}`);
      }
      // None on card numbers, readings, headings of the results, metadata lines or the Document_View.
      for (const p of [...cls(results, "card-number"), ...byTag(results, "h4"), ...byTag(results, "h2"), ...byTag(results, "h3"), ...cls(results, "meta"), ...cls(results, "disclaimer")]) expect(infoButtons(p), `${p.tag}: ${textOf(p)}`).toEqual([]);
      expect(infoButtons(doc)).toEqual([]);
      const total = infoButtons(page).length + infoButtons(results).length + infoButtons(doc).length;
      expect(total, c.title).toBeLessThanOrEqual(18);
    }
  });

  // Spec 08 R7.2 replaces R41.8 on the Root_Page: the terms of adding a law and of the skeleton keep theirs.
  it("R41.8, spec 08 R7.2: the Root_Page keeps the Info_Buttons of the skeleton and of adding a law, at most 18", () => {
    const root = renderRootPage(rootData);
    const steps = byTag(all(root, (n) => n.attrs.class === "add-law")[0]!, "li");
    expect(steps.map(textOf)).toEqual([...TEXT.ADD_LAW_STEPS]);
    const labels = steps.flatMap((s) => infoButtons(s).map((b) => b.attrs["aria-label"]));
    expect(labels).toEqual(["About Pack_Spec", "About EARS requirement", "About extraction plan"]);
    expect(infoButtons(root).length).toBeLessThanOrEqual(18);
    expect(infoButtons(root).length).toBeGreaterThan(5);
  });
  it("R41.9: checkAppConfig reports a blank Info_Term, one not in the sentence, and a bad Info_Text", () => {
    const base = apps[0]!;
    expect(checkAppConfig(base)).toEqual([]);
    const codes = (terms: AppConfig["infoTerms"]) => checkAppConfig({ ...base, infoTerms: terms }).map((p) => p.code);
    expect(codes([{ term: " ", text: "A plain line." }])).toContain("info_term_blank");
    expect(codes([{ term: "zebra crossing", text: "A plain line." }])).toContain("info_term_not_in_sentence");
    expect(codes([{ term: base.infoTerms[0]!.term, text: "This is illegal." }])).toContain("info_text_rules");
    for (const a of apps) expect(a.infoTerms.length, a.title).toBeGreaterThan(0);
  });
});

describe("The Guide, revision 4", () => {
  it("R42.1, spec 08 R7.3: the Guide sits above the main action, with a heading, 3 one-sentence steps and a close button", () => {
    const check = (tree: ViewNode, steps: readonly string[]) => {
      const g = byId(tree, "guide")!;
      expect(g.tag).toBe("section");
      expect(byTag(g, "h2").map(textOf)).toEqual(["New here?"]);
      // Spec 08 R7.2: the guide has no Info_Button of its own.
      expect(infoButtons(g)).toEqual([]);
      expect(byTag(g, "ol")).toHaveLength(1);
      expect(byTag(byTag(g, "ol")[0]!, "li").map(textOf)).toEqual([...steps]);
      expect(byId(g, "guide-close")).toMatchObject({ tag: "button", attrs: { type: "button" }, children: ["Close the guide"] });
      expect(g.attrs["data-closed-text"]).toBe("The guide is closed. It stays closed until you close this tab.");
    };
    expect(TEXT.GUIDE_STEPS).toHaveLength(3);
    expect(TEXT.ROOT_GUIDE_STEPS).toHaveLength(3);
    // Spec 08 R7.3: 3 plain steps of 1 sentence each.
    for (const s of [...TEXT.GUIDE_STEPS, ...TEXT.ROOT_GUIDE_STEPS, ...apps.flatMap((a) => guideSteps(a.checkLabel))]) {
      expect(infoTextProblem(s), s).toBeNull();
      expect(s.trim().split(/(?<=[.?])\s+/u), s).toHaveLength(1);
    }
    for (const c of [...apps, generated]) {
      const page = renderPage(c, loadShell(c, "2026-12-03" as IsoDate));
      // Changed in revision 5 (R49.5): the steps name the Check_Button by its label.
      // Between the App_Config sentence and the sample prompt, inside the input column.
      const col = all(page, (n) => n.attrs.class === "input-column")[0]!;
      const kids = col.children.filter((x): x is ViewNode => typeof x !== "string");
      expect(kids.map((k) => k.attrs.class ?? k.attrs.id)).toEqual(["for-whom", "guide", "paste-area", "status"]);
      // Without the Guide (closed in this tab, R42.3), nothing else changes.
      const closed = renderPage(c, loadShell(c, "2026-12-03" as IsoDate), { guide: false });
      expect(byId(closed, "guide")).toBeUndefined();
    }
    const root = renderRootPage(rootData);
    check(root, TEXT.ROOT_GUIDE_STEPS);
    const main = byTag(root, "main")[0]!;
    expect((main.children[0] as ViewNode).attrs.id).toBe("guide");
  });
});