// Spec 03 revision 2, browser checks (Requirement 31, with R24.2, R25 and R27.2).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const APPS = ["/funeral/", "/pay-range/"] as const;
const PAGES = ["/", ...APPS] as const;
const OWN: Record<string, string[]> = {
  // Revision 4 (R31.5, D28): the Root_Page also loads the Help_Script. Revision 5 (R47.3): every page loads its Theme_Script.
  "/": ["/", "/app.css", "/theme.js", "/help.js"],
  "/funeral/": ["/funeral/", "/funeral/theme.js", "/funeral/app.js", "/funeral/app.css"],
  "/pay-range/": ["/pay-range/", "/pay-range/theme.js", "/pay-range/app.js", "/pay-range/app.css"],
};

/** Keyboard only: Tab to the sample button, press Enter, then Enter on Check (focus is moved there). */
async function checkSampleByKeyboard(page: Page): Promise<void> {
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(() => document.activeElement?.id === "sample")) break;
  }
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("check");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.activeElement?.id === "summary");
}

/** Tabs through the whole page and returns a label for each element that took focus, failing on any focus with no visible outline. */
async function tabThrough(page: Page): Promise<string[]> {
  const seen: string[] = [];
  const keys = new Set<number>();
  // Revision 4: each card has its own Info_Buttons, so the walk may take up to 1,000 steps.
  for (let i = 0; i < 1000; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (el === null || el === document.body) return null;
      const s = getComputedStyle(el);
      // Several elements can share a tag and a text (each card has its own "Show the full clause"),
      // so a label without an id carries the element's position among elements with its tag.
      const tag = el.tagName.toLowerCase();
      const index = [...document.querySelectorAll(tag)].indexOf(el);
      const label = el.id !== "" ? `#${el.id}` : tag === "a" ? `a:${el.getAttribute("href")}` : `${tag}:${index}:${(el.textContent ?? "").trim().slice(0, 40)}`;
      return { label, key: [...document.querySelectorAll("*")].indexOf(el), visible: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2 };
    });
    if (info === null) break;
    expect(info.visible, `no visible focus on ${info.label}`).toBe(true);
    // Revision 5: 2 links can share a label (each Pack_Section has "What is not checked"), so the walk ends on an element seen before.
    if (keys.has(info.key)) break;
    keys.add(info.key);
    seen.push(info.label);
    // A closed disclosure hides the controls inside it, so the walk opens each one with Enter,
    // as a keyboard user would, and checks that it opened.
    if (info.label.startsWith("summary:")) {
      const wasOpen = await page.evaluate(() => (document.activeElement?.parentElement as HTMLDetailsElement | null)?.open ?? false);
      if (!wasOpen) {
        await page.keyboard.press("Enter");
        expect(await page.evaluate(() => (document.activeElement?.parentElement as HTMLDetailsElement | null)?.open ?? false), info.label).toBe(true);
      }
    }
  }
  return seen;
}

test.describe("R31: browser checks", () => {
  for (const path of APPS) {
    test(`R31.2: ${path} works by keyboard alone, with visible focus`, async ({ page }) => {
      await page.goto(path);
      await checkSampleByKeyboard(page);
      const seen = await tabThrough(page);
      // Revision 5: the Header_Band above the results holds links too, so a second walk starts at the top of the page.
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.mouse.click(1, 1);
      const fromTop = await tabThrough(page);
      const summaries = await page.locator("summary").count();
      // Revision 3: links with an id (the Document_View links) are labelled by their id.
      const links = await page.locator("a").evaluateAll((as) => as.map((a) => (a.id !== "" ? `#${a.id}` : `a:${a.getAttribute("href")}`)));
      expect(summaries).toBeGreaterThan(0);
      expect(seen.filter((s) => s.startsWith("summary:")).length).toBe(summaries);
      for (const l of links) expect([...seen, ...fromTop], l).toContain(l);
      await page.goto(path);
      const before = await tabThrough(page);
      for (const id of ["#sample", "#paste", "#check"]) expect(before, id).toContain(id);
      // Spec 08 R8.1: the box, then the Check_Button, then the Sample_Button beside it.
      expect(before.indexOf("#paste")).toBeLessThan(before.indexOf("#check"));
      expect(before.indexOf("#check")).toBeLessThan(before.indexOf("#sample"));
    });
  }
  test("R31.2: the root page links work by keyboard alone, with visible focus", async ({ page }) => {
    await page.goto("/");
    const seen = await tabThrough(page);
    expect(seen).toEqual(expect.arrayContaining(["a:funeral/", "a:pay-range/"]));
  });

  for (const scheme of ["light", "night"] as const) {
    for (const path of PAGES) {
      test(`R31.3: ${path} has no axe finding in the ${scheme} theme, also with the Document_View shown`, async ({ page }) => {
        // Revision 5 (R47): the night set is chosen by the Theme_Flag, not by the system setting.
        if (scheme === "night") await page.addInitScript(() => sessionStorage.setItem("shall.theme", "night"));
        await page.goto(path);
        await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === "finished"));
        const runs = [await new AxeBuilder({ page }).analyze()];
        if (path !== "/") {
          await page.click("#sample");
          await page.click("#check");
          await page.waitForSelector("#summary");
          await page.locator("details").evaluateAll((ds) => ds.forEach((d) => d.setAttribute("open", "")));
          // Revision 5 (R56.4): axe reads colours, so it runs once the 200ms entry of the results has ended.
          await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === "finished"));
          runs.push(await new AxeBuilder({ page }).analyze());
        }
        for (const r of runs) {
          // Revision 3 (R39.5): no violation of any impact.
          const bad = r.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
          expect(bad).toEqual([]);
        }
      });
    }
  }

  for (const path of APPS) {
    test(`R31.4: ${path} has no animation or transition with reduced motion`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      await page.click("#sample");
      await page.click("#check");
      await page.waitForSelector("#summary");
      const moving = await page.evaluate(() => ({
        animations: document.getAnimations().length,
        transitions: [...document.querySelectorAll("*")].filter((e) => getComputedStyle(e).transitionDuration.split(",").some((d) => parseFloat(d) > 0)).length,
      }));
      expect(moving).toEqual({ animations: 0, transitions: 0 });
    });
  }

  for (const path of PAGES) {
    test(`R31.5: ${path} requests only its own files`, async ({ page }) => {
      const urls: string[] = [];
      page.on("request", (r) => urls.push(new URL(r.url()).pathname));
      await page.goto(path);
      if (path !== "/") {
        await page.click("#sample");
        await page.click("#check");
        await page.waitForSelector("#summary");
        await page.locator("details").evaluateAll((ds) => ds.forEach((d) => d.setAttribute("open", "")));
      }
      await page.waitForTimeout(300);
      for (const u of urls) expect(OWN[path], u).toContain(u);
    });
  }

  for (const path of PAGES) {
    test(`R31.5: ${path} logs no console error and asks for no /favicon.ico`, async ({ page }) => {
      const errors: string[] = [];
      const urls: string[] = [];
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("request", (r) => urls.push(r.url()));
      await page.goto(path);
      const icon = await page.locator('link[rel="icon"]').getAttribute("href");
      expect(icon).toMatch(/^data:image\/svg\+xml,/);
      if (path !== "/") {
        await page.click("#sample");
        await page.click("#check");
        await page.waitForSelector("#summary");
      }
      await page.waitForTimeout(500);
      expect(errors).toEqual([]);
      for (const u of urls) expect(u).not.toMatch(/favicon\.ico/);
    });
  }

  for (const path of APPS) {
    for (const [width, height] of [[1440, 900], [390, 844]] as const) {
      test(`R31.6: ${path} at ${width} px: columns, no sideways scroll, focus on the summary`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.goto(path);
        await page.click("#sample");
        // R27.2 is measured before Check, because the Document_View replaces the buttons after it (R36.1).
        const buttons = await page.evaluate(() => ({
          sample: document.querySelector("#sample")!.getBoundingClientRect().height,
          check: document.querySelector("#check")!.getBoundingClientRect().height,
          sampleBorder: parseFloat(getComputedStyle(document.querySelector("#sample")!).borderTopWidth),
        sampleFill: getComputedStyle(document.querySelector("#sample")!).backgroundColor,
        }));
        await page.click("#check");
        await page.waitForSelector("#summary");
        await page.waitForFunction(() => document.activeElement?.id === "summary");
        const m = await page.evaluate(() => {
          const r = (s: string) => document.querySelector(s)!.getBoundingClientRect();
          const s = r("#summary");
          return {
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth: document.documentElement.clientWidth,
            doc: r("#document").toJSON() as DOMRect,
            results: r("#results").toJSON() as DOMRect,
            // Revision 4: up to 1 px above the top, because scrolling rounds to whole pixels and the Info_Buttons give lines fractional heights.
            summaryInView: s.top >= -1 && s.top < window.innerHeight,
            summaryTop: s.top,
          };
        });
        expect(m.scrollWidth).toBeLessThanOrEqual(m.clientWidth);
        expect(m.summaryInView, `summary top ${m.summaryTop}`).toBe(true);
        // R25.1, R25.2 and R36.7: the Document_View is left of the results when wide, and follows them when narrow.
        expect(m.doc.height).toBeGreaterThan(0);
        if (width >= 1024) expect(m.results.left).toBeGreaterThanOrEqual(m.doc.left + m.doc.width - 1);
        else expect(m.doc.top).toBeGreaterThanOrEqual(m.results.top + m.results.height - 1);
        // Changed in revision 5 (R27.2, R53.1, R53.2): the Check_Button is the one filled control; the Sample_Button is a text button.
        expect(buttons.check).toBeGreaterThanOrEqual(48);
        expect(buttons.sample).toBeGreaterThanOrEqual(44);
        // Spec 08 R8.1, changed in the design sprint (taste: no outlined boxes): a secondary button filled with a tone step.
        expect(buttons.sampleBorder).toBe(0);
        expect(buttons.sampleFill).not.toBe("rgba(0, 0, 0, 0)");
      });
    }
  }

  for (const path of APPS) {
    test(`R36: ${path} shows the document beside its verdicts, with links both ways and Edit the text`, async ({ page }) => {
      await page.goto(path);
      await page.click("#sample");
      const sample = await page.inputValue("#paste");
      await page.click("#check");
      await page.waitForFunction(() => document.activeElement?.id === "summary");
      // R36.1: the paste box is hidden and the Document_View holds the text.
      await expect(page.locator("#paste")).toBeHidden();
      await expect(page.locator("#document")).toBeVisible();
      const docText = await page.evaluate(() => {
        const box = document.querySelector(".doc-text")!.cloneNode(true) as HTMLElement;
        box.querySelectorAll(".doc-ref").forEach((a) => a.remove());
        return box.textContent;
      });
      expect(docText).toBe(sample);
      // R36.3: one numbered link per quoted passage, each naming its card.
      const refs = await page.locator("a.doc-ref").evaluateAll((as) => as.map((a) => [a.textContent, a.getAttribute("href")]));
      expect(refs.length).toBe(await page.locator(".quote-link a").count());
      expect(refs.length).toBeGreaterThan(0);
      for (const [n, href] of refs) expect(href).toBe(`#card-${n}`);
      expect(await page.locator("mark").count()).toBeGreaterThan(0);
      // R36.4: by keyboard, a card quote leads to its highlight link, and that link back to the card.
      // A quote link inside a collapsed card is hidden until the card is opened, so start from a visible one.
      const quote = page.locator(".quote-link a:visible").first();
      const target = (await quote.getAttribute("href"))!.slice(1);
      await quote.focus();
      await page.keyboard.press("Enter");
      expect(await page.evaluate(() => document.activeElement?.id)).toBe(target);
      const card = (await page.locator(`#${target}`).getAttribute("href"))!.slice(1);
      await page.keyboard.press("Enter");
      expect(await page.evaluate((id) => {
        const a = document.activeElement;
        return a?.id === id || a?.closest(`#${id}`) !== null;
      }, card)).toBe(true);
      // Every Highlight link reaches its card, also a collapsed one (focus goes to its summary).
      for (const id of await page.locator("a.doc-ref").evaluateAll((as) => as.map((a) => a.id))) {
        await page.locator(`#${id}`).focus();
        await page.keyboard.press("Enter");
        const href = (await page.locator(`#${id}`).getAttribute("href"))!.slice(1);
        expect(await page.evaluate((c) => document.activeElement?.closest(`#${c}`) !== null, href), id).toBe(true);
      }
      expect(new URL(page.url()).hash).toBe("");
      // R36.6: Edit the text.
      await page.click("#edit");
      await expect(page.locator("#paste")).toBeVisible();
      expect(await page.inputValue("#paste")).toBe(sample);
      expect(await page.evaluate(() => document.activeElement?.id)).toBe("paste");
      await expect(page.locator("#document")).toBeHidden();
      // Changed in revision 5 (R50.1): the results column shows the Checklist again.
      await expect(page.locator("#results .checklist")).toBeVisible();
      expect(await page.locator("#results .card").count()).toBe(0);
    });
  }
});
test.describe("R52: results in order of importance", () => {
  test("R52.2: the pay-range sample shows the Washington section first, with card 1", async ({ page }) => {
    await page.goto("/pay-range/");
    await page.click("#sample");
    await page.click("#check");
    await page.waitForSelector("#summary");
    const heads = await page.locator("#results section.pack h3").allTextContents();
    expect(heads[0]).toMatch(/^Washington/);
    // Spec 07 R4.4: the New York section (needs human review) comes before California (not applicable).
    expect(heads.slice(1)).toEqual([expect.stringMatching(/^New York/), expect.stringMatching(/^California/)]);
    const first = page.locator("#results section.pack").first();
    await expect(first.locator(".card").first()).toHaveAttribute("id", "card-1");
    await expect(first.locator(".card").first()).toHaveAttribute("data-verdict", "possible_violation");
  });
  for (const path of APPS) {
    test(`R52.4: ${path} keeps scrollY at 0 at 1440 px and shows the summary at 390 px`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(path);
      await page.click("#sample");
      // The press itself must not scroll, so the button is pressed from script at the top of the page.
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.evaluate(() => (document.querySelector("#check") as HTMLButtonElement).click());
      await page.waitForFunction(() => document.activeElement?.id === "summary");
      const wide = await page.evaluate(() => ({ y: window.scrollY, top: document.querySelector("#summary")!.getBoundingClientRect().top, h: window.innerHeight }));
      expect(wide.y).toBe(0);
      expect(wide.top).toBeLessThan(wide.h);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      await page.click("#sample");
      await page.click("#check");
      await page.waitForFunction(() => document.activeElement?.id === "summary");
      const narrow = await page.evaluate(() => {
        const r = document.querySelector("#summary")!.getBoundingClientRect();
        return { top: r.top, h: window.innerHeight };
      });
      expect(narrow.top).toBeGreaterThanOrEqual(-1);
      expect(narrow.top).toBeLessThan(narrow.h);
    });
  }
});