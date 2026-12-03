// Spec 03 revision 5, the App_Features (R49.3, R49.4, D37): the funeral App prints for a meeting, the pay-range
// App leads with the posting's pay line. Chromium, one worker, served from dist/ like pages.spec.ts.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function checkSample(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page.click("#sample");
  await page.click("#check");
  await page.waitForFunction(() => document.activeElement?.id === "summary");
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === "finished"));
}
const shown = (page: Page, s: string) => page.locator(s).evaluateAll((es) => es.filter((e) => getComputedStyle(e).display !== "none" && e.getClientRects().length > 0).length);

test.describe("R49: App_Features", () => {
  test("R49.3: the funeral print button prints once and the print styles show the right parts", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { printed: number };
      w.printed = 0;
      window.print = () => void w.printed++;
    });
    await checkSample(page, "/funeral/");
    await expect(page.locator("#print")).toHaveText("Print for your meeting");
    await page.click("#print");
    expect(await page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
    // Every disclosure is open for the print.
    expect(await page.locator("#results details:not([open])").count()).toBe(0);
    await page.emulateMedia({ media: "print" });
    for (const s of ["#theme-toggle", "a.home", ".info-button", "#print", "#edit", ".site-footer a"]) expect(await shown(page, s), s).toBe(0);
    for (const s of [".band h1", ".headline", ".disclaimer", "#document", ".scope"]) expect(await shown(page, s), s).toBeGreaterThan(0);
    expect(await shown(page, ".card")).toBe(await page.locator(".card").count());
    // The print uses the light set, also when Night reading is on.
    await page.evaluate(() => (document.documentElement.dataset.theme = "night"));
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(255, 255, 255)");
    const r = await new AxeBuilder({ page }).analyze();
    expect(r.violations.map((v) => `${v.id} (${v.impact})`)).toEqual([]);
    // After printing, the disclosures it opened close again.
    await page.emulateMedia({ media: "screen" });
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    expect(await page.locator("#results details.full-clause:not([open])").count()).toBeGreaterThan(0);
  });

  test("R49.4: the pay-range lead quotes the pay range and its link reaches the Highlight", async ({ page }) => {
    await checkSample(page, "/pay-range/");
    const lead = page.locator(".lead");
    await expect(lead.locator(".lead-label")).toHaveText("What the posting says about pay");
    await expect(lead.locator('blockquote[data-quote="document"]')).toHaveText("$78,000 - $96,000 per year");
    const href = (await page.locator("#lead-quote").getAttribute("href"))!;
    await page.locator("#lead-quote").focus();
    await page.keyboard.press("Enter");
    expect(await page.evaluate(() => document.activeElement?.id)).toBe(href.slice(1));
    expect(await page.evaluate(() => document.activeElement?.closest(".doc-text") !== null)).toBe(true);
    expect(new URL(page.url()).hash).toBe("");
  });

  test("R49.3 and R49.4: the funeral page has no lead and the pay-range page no print button", async ({ page }) => {
    await checkSample(page, "/funeral/");
    expect(await page.locator(".lead").count()).toBe(0);
    await checkSample(page, "/pay-range/");
    expect(await page.locator("#print").count()).toBe(0);
  });
});
