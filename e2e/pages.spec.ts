// Spec 03 revision 2, browser checks (Requirement 31, with R24.2, R25 and R27.2).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const APPS = ["/funeral/", "/pay-range/"] as const;
const PAGES = ["/", ...APPS] as const;
const OWN: Record<string, string[]> = {
  "/": ["/", "/app.css"],
  "/funeral/": ["/funeral/", "/funeral/app.js", "/funeral/app.css"],
  "/pay-range/": ["/pay-range/", "/pay-range/app.js", "/pay-range/app.css"],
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
  for (let i = 0; i < 200; i++) {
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
      return { label, visible: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2 };
    });
    if (info === null) break;
    expect(info.visible, `no visible focus on ${info.label}`).toBe(true);
    if (seen.includes(info.label)) break;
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
      const summaries = await page.locator("summary").count();
      const links = await page.locator("a").evaluateAll((as) => as.map((a) => `a:${a.getAttribute("href")}`));
      expect(summaries).toBeGreaterThan(0);
      expect(seen.filter((s) => s.startsWith("summary:")).length).toBe(summaries);
      for (const l of links) expect(seen, l).toContain(l);
      await page.goto(path);
      const before = await tabThrough(page);
      for (const id of ["#sample", "#paste", "#check"]) expect(before, id).toContain(id);
      expect(before.indexOf("#sample")).toBeLessThan(before.indexOf("#paste"));
    });
  }
  test("R31.2: the root page links work by keyboard alone, with visible focus", async ({ page }) => {
    await page.goto("/");
    const seen = await tabThrough(page);
    expect(seen).toEqual(expect.arrayContaining(["a:funeral/", "a:pay-range/"]));
  });

  for (const scheme of ["light", "dark"] as const) {
    for (const path of PAGES) {
      test(`R31.3: ${path} has no serious or critical axe finding in the ${scheme} theme`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(path);
        const runs = [await new AxeBuilder({ page }).analyze()];
        if (path !== "/") {
          await page.click("#sample");
          await page.click("#check");
          await page.waitForSelector("#summary");
          await page.locator("details").evaluateAll((ds) => ds.forEach((d) => d.setAttribute("open", "")));
          runs.push(await new AxeBuilder({ page }).analyze());
        }
        for (const r of runs) {
          const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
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

  for (const path of APPS) {
    for (const [width, height] of [[1440, 900], [390, 844]] as const) {
      test(`R31.6: ${path} at ${width} px: columns, no sideways scroll, focus on the summary`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.goto(path);
        await page.click("#sample");
        await page.click("#check");
        await page.waitForSelector("#summary");
        await page.waitForFunction(() => document.activeElement?.id === "summary");
        const m = await page.evaluate(() => {
          const r = (s: string) => document.querySelector(s)!.getBoundingClientRect();
          const s = r("#summary");
          return {
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth: document.documentElement.clientWidth,
            paste: r("#paste").toJSON() as DOMRect,
            results: r("#results").toJSON() as DOMRect,
            summaryInView: s.top >= 0 && s.top < window.innerHeight,
            sample: r("#sample").toJSON() as DOMRect,
            check: r("#check").toJSON() as DOMRect,
            sampleBorder: parseFloat(getComputedStyle(document.querySelector("#sample")!).borderTopWidth),
          };
        });
        expect(m.scrollWidth).toBeLessThanOrEqual(m.clientWidth);
        expect(m.summaryInView).toBe(true);
        if (width >= 1024) expect(m.results.left).toBeGreaterThanOrEqual(m.paste.left + m.paste.width - 1);
        else expect(m.results.top).toBeGreaterThanOrEqual(m.paste.top + m.paste.height - 1);
        expect(Math.abs(m.sample.height - m.check.height)).toBeLessThan(1);
        expect(m.sampleBorder).toBeGreaterThan(0);
      });
    }
  }
});