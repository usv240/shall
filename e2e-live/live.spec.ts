// Live check of https://usv240.github.io/shall/ (spec 03 task 14). Opt-in: run with npm run test:live.
// Each page must load with no console error, ask no other origin for anything, and, for each App,
// check the sample and show the expected Summary_Line.
import { expect, test } from "@playwright/test";

const ORIGIN = "https://usv240.github.io";
const PAGES = [
  { path: "", summary: null },
  { path: "funeral/", summary: ["1 possible violation", "3 pass. 1 pass card asks you to check one thing yourself."] },
  { path: "pay-range/", summary: ["1 possible violation", "1 needs human review, 1 pass, 1 not applicable"] },
] as const;

for (const p of PAGES) {
  test(`live: /shall/${p.path} loads with no console error, no other origin, and the sample check works`, async ({ page }) => {
    const errors: string[] = [];
    const requests: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => requests.push(r.url()));
    const res = await page.goto(p.path);
    expect(res?.status()).toBe(200);
    if (p.summary === null) {
      // Revision 5 (R54.1): the front door heading and the 2 Panel action links.
      await expect(page.locator("h1")).toHaveText("Hold a document up to the law");
      // Spec 08 R4.1: one action per App in the opening and one on each Panel.
      await expect(page.locator('a[href="funeral/"]')).toHaveCount(2);
      await expect(page.locator('a[href="pay-range/"]')).toHaveCount(2);
      await expect(page.locator(".root-figure .figure")).toHaveText("221 of 278");
    } else {
      await page.click("#sample");
      await page.click("#check");
      await expect(page.locator("#summary .headline")).toHaveText(p.summary[0]!);
      await expect(page.locator("#summary .summary-rest")).toHaveText(p.summary[1]!);
      await expect(page.locator("#summary")).toBeFocused();
    }
    await page.waitForTimeout(500);
    expect(errors).toEqual([]);
    for (const u of requests) expect(new URL(u).origin, u).toBe(ORIGIN);
  });
}