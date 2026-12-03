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
    for (const f of ["render.ts", "document-view.ts", "root-page.ts"]) expect(readFileSync(ROOT + "skeleton/browser/" + f, "utf8"), f).toMatch(/from "\.\/info\.ts"/);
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

  it("R41.7: every place on the App page and the results holds an Info_Button", () => {
    for (const c of [...apps, generated]) {
      const { page, results, doc } = screens(c);
      // Page.
      for (const h of [...byTag(page, "h2"), ...byTag(page, "h3")]) expect(hasInfoAt(page, h), textOf(h)).toBe(true);
      const forWhom = all(page, (n) => n.attrs.class === "for-whom")[0]!;
      expect(textOf(forWhom)).toBe(c.forWhom);
      expect(infoButtons(forWhom).map((b) => b.attrs["aria-label"])).toEqual(c.infoTerms.map((t) => `About ${t.term}`));
      for (const id of ["sample", "check"]) expect(hasInfoAt(page, byId(page, id)!), id).toBe(true);
      expect(hasInfoAt(page, byTag(page, "label")[0]!)).toBe(true);
      expect(textOf(byTag(page, "label")[0]!)).toBe(c.pasteLabel);
      // Results.
      const cls = (k: string) => all(results, (n) => (n.attrs.class ?? "").split(" ").includes(k));
      const places = [...cls("headline"), ...cls("summary-rest"), ...byTag(results, "h2"), ...byTag(results, "h3"), ...byTag(results, "h4"), ...cls("disclaimer"), ...cls("card-number"), ...cls("verdict"), ...cls("reading"), ...cls("required"), ...cls("absent"), ...cls("label"), ...cls("citation"), ...cls("meta")];
      expect(places.length).toBeGreaterThan(10);
      for (const p of places) expect(hasInfoAt(results, p), `${p.tag}.${p.attrs.class}: ${textOf(p)}`).toBe(true);
      for (const u of all(results, (n) => n.attrs.class === "reasons")) {
        let ok = false;
        walk(results, (n) => {
          const i = n.children.indexOf(u);
          const before = n.children[i - 1];
          if (i > 0 && typeof before !== "string" && before !== undefined && before.attrs.class === "label" && textOf(before) === TEXT.REASONS_LABEL && all(before, isInfo).length === 1) ok = true;
        });
        expect(ok).toBe(true);
      }
      // A verdict and a reading carry the button of their own words.
      for (const v of cls("verdict")) expect(infoButtons(v)[0]?.attrs["aria-label"]).toBe(`About ${textOf(v)}`);
      // Document_View.
      if (doc.children.length > 0) {
        for (const h of byTag(doc, "h2")) expect(hasInfoAt(doc, h)).toBe(true);
        for (const l of all(doc, (n) => n.attrs.class === "label")) expect(hasInfoAt(doc, l)).toBe(true);
        expect(hasInfoAt(doc, byId(doc, "edit")!)).toBe(true);
      }
    }
  });

  // Changed in revision 5 (R54.2): the Panel action links take the place of the "Open" links.
  it("R41.8: every place on the Root_Page holds an Info_Button", () => {
    const root = renderRootPage(rootData);
    const cls = (k: string) => all(root, (n) => (n.attrs.class ?? "").split(" ").includes(k));
    const places = [...byTag(root, "h2"), ...byTag(root, "h3"), ...cls("citation"), ...cls("meta"), ...cls("hero-line"), ...cls("pack-name"), ...cls("part-name"), ...cls("part-lines"), ...cls("diagram-label"), ...cls("disclaimer"), ...cls("action")];
    expect(places.length).toBeGreaterThan(15);
    for (const p of places) expect(hasInfoAt(root, p), `${p.tag}.${p.attrs.class}: ${textOf(p)}`).toBe(true);
    const steps = byTag(all(root, (n) => n.attrs.class === "add-law")[0]!, "li");
    expect(steps.map(textOf)).toEqual([...TEXT.ADD_LAW_STEPS]);
    const labels = steps.flatMap((s) => infoButtons(s).map((b) => b.attrs["aria-label"]));
    expect(labels).toEqual(["About Pack_Spec", "About EARS requirement", "About extraction plan"]);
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
  it("R42.1: the Guide sits above the main action, with a heading, 3 steps and a close button", () => {
    const check = (tree: ViewNode, steps: readonly string[]) => {
      const g = byId(tree, "guide")!;
      expect(g.tag).toBe("section");
      expect(byTag(g, "h2").map(textOf)).toEqual(["New here?"]);
      expect(hasInfoAt(g, byTag(g, "h2")[0]!)).toBe(true);
      expect(byTag(g, "ol")).toHaveLength(1);
      expect(byTag(byTag(g, "ol")[0]!, "li").map(textOf)).toEqual([...steps]);
      expect(byId(g, "guide-close")).toMatchObject({ tag: "button", attrs: { type: "button" }, children: ["Close the guide"] });
      expect(g.attrs["data-closed-text"]).toBe("The guide is closed. It stays closed until you close this tab.");
    };
    expect(TEXT.GUIDE_STEPS).toHaveLength(3);
    expect(TEXT.ROOT_GUIDE_STEPS).toHaveLength(3);
    for (const s of [...TEXT.GUIDE_STEPS, ...TEXT.ROOT_GUIDE_STEPS, ...apps.flatMap((a) => guideSteps(a.checkLabel))]) expect(infoTextProblem(s), s).toBeNull();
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