// Spec 03 revision 3, visual checks (Requirement 39, with R35.1 and R37.1). They measure sizes, colours and
// edges, and attach a screenshot of each state to the run (D26); they do not compare pixels with stored images.
import { expect, test, type Page, type TestInfo } from "@playwright/test";

const PAGES = ["/", "/funeral/", "/pay-range/"] as const;
// Revision 4 (R39.3, R43.4): also 320 px, the WCAG 2.2 reflow width.
const WIDTHS = [320, 390, 768, 1440] as const;
const SCHEMES = ["light", "night"] as const;

/** Left and right edges of an element's content box. */
async function edges(page: Page, selector: string): Promise<[number, number]> {
  return page.evaluate((s) => {
    const el = document.querySelector(s)!;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return [r.left + parseFloat(cs.paddingLeft), r.right - parseFloat(cs.paddingRight)] as [number, number];
  }, selector);
}

async function checkState(page: Page, info: TestInfo, name: string): Promise<void> {
  const scroll = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(scroll[0], `${name}: sideways scroll`).toBeLessThanOrEqual(scroll[1]!);
  const main = await edges(page, "main");
  const footer = await edges(page, ".site-footer .frame");
  // Revision 5: the title bar is the Header_Band.
  const header = await edges(page, ".band .frame");
  for (const [label, e] of [["footer", footer], ["title bar", header]] as const) {
    expect(Math.abs(e[0] - main[0]), `${name}: ${label} left edge`).toBeLessThanOrEqual(1);
    expect(Math.abs(e[1] - main[1]), `${name}: ${label} right edge`).toBeLessThanOrEqual(1);
  }
  // Saved under test-results/, which the CI workflow keeps as an artifact (R33.3), and attached to the run.
  const path = info.outputPath(`${name}.png`);
  await page.screenshot({ path, fullPage: true });
  await info.attach(`${name}.png`, { path, contentType: "image/png" });
}

test.describe("R39: visual checks", () => {
  for (const path of PAGES) {
    for (const scheme of SCHEMES) {
      test(`R39.1 and R39.3: ${path} in the ${scheme} theme at 320, 390, 768 and 1440 px, before and after checking the sample`, async ({ page }, info) => {
        // Revision 5 (R47): the night set is chosen by the Theme_Flag, not by the system setting.
        if (scheme === "night") await page.addInitScript(() => sessionStorage.setItem("shall.theme", "night"));
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(path);
          const slug = `${path === "/" ? "root" : path.replaceAll("/", "")}-${scheme}-${width}`;
          await checkState(page, info, `${slug}-before`);
          if (path === "/") continue;
          await page.click("#sample");
          await page.click("#check");
          await page.waitForSelector("#summary");
          await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === "finished"));
          await checkState(page, info, `${slug}-after`);
        }
      });
    }
  }

  for (const path of ["/funeral/", "/pay-range/"] as const) {
    test(`R39.4: ${path} shows the Headline at display size in the possible violation colour, and the law in a serif`, async ({ page }) => {
      await page.goto(path);
      await page.click("#sample");
      await page.click("#check");
      await page.waitForSelector("#summary");
      const m = await page.evaluate(() => {
        const cs = (s: string) => getComputedStyle(document.querySelector(s)!);
        const probe = document.createElement("span");
        probe.style.setProperty("color", "var(--pv)");
        document.body.append(probe);
        const pv = getComputedStyle(probe).color;
        probe.remove();
        document.querySelectorAll("details").forEach((d) => d.setAttribute("open", ""));
        return {
          count: parseFloat(cs(".headline-count").fontSize),
          body: parseFloat(cs("body").fontSize),
          colour: cs(".headline").color,
          pv,
          law: cs('blockquote[data-quote="law"]').fontFamily,
          required: cs(".law-words").fontFamily,
          doc: cs('blockquote[data-quote="document"]').fontFamily,
          docRule: cs('blockquote[data-quote="document"]').borderLeftWidth,
          docFill: cs('blockquote[data-quote="document"]').backgroundColor,
        };
      });
      expect(m.count / m.body).toBeGreaterThanOrEqual(2.5);
      expect(m.colour).toBe(m.pv);
      expect(m.law.startsWith("ui-serif")).toBe(true);
      expect(m.required.startsWith("ui-serif")).toBe(true);
      expect(m.doc.startsWith("system-ui")).toBe(true);
      // Changed in the design sprint (taste: a tone step, never a line): the passage sits on the surface tone.
      expect(parseFloat(m.docRule)).toBe(0);
      expect(m.docFill).not.toBe("rgba(0, 0, 0, 0)");
      // The Document_View's place, the Highlights, both links and "Edit the text" are checked by "R36: ..." in pages.spec.ts.
    });
  }
});

test("R54, spec 08 R4.1: the main action links are in the first screen at 1440 and 390 px, after the figure", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  // Changed in the design sprint (taste: a clear title on the first screen): at 390 px the owner's line, the title and
  // both actions are in the first screen, and the field study figure starts within 2 screens.
  for (const b of await page.locator(".root-actions a.action").evaluateAll((as) => as.map((a) => a.getBoundingClientRect().bottom))) expect(b).toBeLessThanOrEqual(844);
  expect(await page.locator(".opening h1").evaluate((e) => e.getBoundingClientRect().bottom)).toBeLessThanOrEqual(844);
  const fig = await page.locator(".measured-figure").evaluate((e) => e.getBoundingClientRect().top);
  expect(fig).toBeLessThan(844 * 2);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const links = await page.locator(".root-actions a.action").evaluateAll((as) => as.map((a) => a.getBoundingClientRect().bottom));
  expect(links).toHaveLength(2);
  for (const b of links) expect(b).toBeLessThanOrEqual(900);
});
