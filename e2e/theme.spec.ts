// Spec 03 revision 5, Requirement 47: light first, Night reading on request (D34, D35). Chromium, one worker,
// served from dist/ like pages.spec.ts.
import { expect, test, type Page } from "@playwright/test";

const PAGES = ["/", "/funeral/", "/pay-range/"] as const;
// Spec 08 R9: each App_Theme has its own light and night page colour; the Root_Page keeps the shared ones.
const LIGHT: Record<string, string> = { "/": "rgb(255, 255, 255)", "/funeral/": "rgb(251, 248, 241)", "/pay-range/": "rgb(244, 246, 248)" };
const NIGHT: Record<string, string> = { "/": "rgb(18, 18, 18)", "/funeral/": "rgb(22, 19, 15)", "/pay-range/": "rgb(15, 20, 24)" };
const LIGHT_HEX: Record<string, string> = { "/": "#FFFFFF", "/funeral/": "#FBF8F1", "/pay-range/": "#F4F6F8" };
const pathOf = (page: Page) => new URL(page.url()).pathname;
const LIGHT_BG = "light";
const NIGHT_BG = "night";

/** "light" or "night" when the body has that page's colour, else the colour itself. */
const bodyBg = async (page: Page) => {
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const p = pathOf(page);
  return bg === LIGHT[p] ? LIGHT_BG : bg === NIGHT[p] ? NIGHT_BG : bg;
};
/** Spec 08 R8.3: the state shows in the toggle's words, "Day reading" while night is on. */
const pressed = async (page: Page) => {
  const night = await page.locator("#theme-toggle").getAttribute("data-night");
  const text = (await page.locator("#theme-toggle").textContent())?.trim();
  expect(text).toBe(night === "true" ? "Day reading" : "Night reading");
  return night;
};

/** Records the theme and the body colour at DOMContentLoaded, before any later script could change them. */
async function recordAtLoad(page: Page): Promise<void> {
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const w = window as unknown as { shallAtLoad: { theme: string | undefined; bg: string } };
      w.shallAtLoad = { theme: document.documentElement.dataset.theme, bg: getComputedStyle(document.body).backgroundColor };
    });
  });
}
const atLoad = (page: Page) => page.evaluate(() => (window as unknown as { shallAtLoad: { theme: string | undefined; bg: string } }).shallAtLoad);

test.describe("R47: Night reading", () => {
  test.describe("with a dark system setting", () => {
    test.use({ colorScheme: "dark" });
    for (const path of PAGES) {
      test(`R47.1: ${path} opens in the light set with a dark system setting`, async ({ page }) => {
        await page.goto(path);
        expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--bg").trim())).toBe(LIGHT_HEX[path]);
        expect(await bodyBg(page)).toBe(LIGHT_BG);
        expect(await pressed(page)).toBe("false");
        await expect(page.locator("#theme-toggle")).toHaveText("Night reading");
      });
    }
  });

  for (const path of PAGES) {
    test(`R47.2: ${path} switches to night and back at once`, async ({ page }) => {
      await page.goto(path);
      expect(await page.evaluate(() => getComputedStyle(document.body).transitionDuration.split(",").every((d) => parseFloat(d) === 0))).toBe(true);
      await page.click("#theme-toggle");
      expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("night");
      expect(await bodyBg(page)).toBe(NIGHT_BG);
      expect(await pressed(page)).toBe("true");
      await page.click("#theme-toggle");
      expect(await page.evaluate(() => document.documentElement.hasAttribute("data-theme"))).toBe(false);
      expect(await bodyBg(page)).toBe(LIGHT_BG);
      expect(await pressed(page)).toBe("false");
    });
  }

  test("R47.3: the night set is kept for the tab, applied before the first paint, and a new context opens light", async ({ page, browser }) => {
    await recordAtLoad(page);
    await page.goto("/");
    await page.click("#theme-toggle");
    for (const path of [...PAGES, "/funeral/"]) {
      await page.goto(path);
      expect(await atLoad(page), path).toEqual({ theme: "night", bg: NIGHT[path] });
      expect(await pressed(page), path).toBe("true");
    }
    await page.reload();
    expect(await atLoad(page)).toEqual({ theme: "night", bg: NIGHT["/funeral/"] });
    const other = await browser.newContext();
    const fresh = await other.newPage();
    await fresh.goto("http://127.0.0.1:4173/funeral/");
    expect(await bodyBg(fresh)).toBe(LIGHT_BG);
    expect(await pressed(fresh)).toBe("false");
    await other.close();
  });

  for (const path of PAGES) {
    test(`R47.4: ${path} switches the set when sessionStorage throws`, async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(window, "sessionStorage", { get() { throw new Error("storage refused"); } });
      });
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(path);
      await page.click("#theme-toggle");
      expect(await bodyBg(page)).toBe(NIGHT_BG);
      expect(await pressed(page)).toBe("true");
      await page.click("#theme-toggle");
      expect(await bodyBg(page)).toBe(LIGHT_BG);
      expect(errors).toEqual([]);
    });
  }
});
