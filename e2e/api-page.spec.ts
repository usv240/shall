// Spec 09 R4: the Key_Page in Chromium. The API is never called: every request to its origin is answered by a
// route in the test, so the check sends nothing. axe in the light and night sets at 390 and 1440 px.
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const { baseUrl } = JSON.parse(readFileSync("api/endpoint.json", "utf8")) as { baseUrl: string };
const API = new URL(baseUrl).origin;

async function fakeApi(page: Page, status: number, body: unknown): Promise<string[]> {
  const sent: string[] = [];
  await page.route(`${API}/**`, async (route) => {
    sent.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`);
    await route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
  });
  return sent;
}

test.describe("Key_Page", () => {
  test("R4.1: pressing the button sends one request and shows the key once, with a curl example", async ({ page }) => {
    const sent = await fakeApi(page, 201, { key: "TEST-KEY-123", limits: { requestsPerDay: 100, requestsPerSecond: 1, burst: 1 }, header: "x-api-key", shownOnce: true });
    await page.goto("/api/");
    await expect(page.locator("#key-result")).toBeHidden();
    expect(sent).toEqual([]);
    await page.click("#get-key");
    await expect(page.locator("#key-value")).toHaveText("TEST-KEY-123");
    await expect(page.locator("#curl-example")).toContainText(`${baseUrl}/v1/check`);
    await expect(page.locator("#curl-example")).toContainText('x-api-key: TEST-KEY-123');
    await expect(page.locator("#get-key")).toBeDisabled();
    expect(sent.filter((s) => s.startsWith("POST"))).toEqual(["POST /prod/v1/keys"]);
  });

  test("R4.1: a refused request shows the API's plain message and the button works again", async ({ page }) => {
    await fakeApi(page, 429, { error: "This network has had 3 keys today. Try again tomorrow (UTC), or use a key you already have." });
    await page.goto("/api/");
    await page.click("#get-key");
    await expect(page.locator("#key-status")).toHaveText("This network has had 3 keys today. Try again tomorrow (UTC), or use a key you already have.");
    await expect(page.locator("#get-key")).toBeEnabled();
  });

  test("R4.5: the root page links to the Key_Page, and loading either page sends no request", async ({ page }) => {
    const sent = await fakeApi(page, 500, {});
    await page.goto("/");
    await expect(page.locator('a.api-link[href="api/"]')).toHaveText("Use the API");
    await page.click("a.api-link");
    await expect(page.locator("h1")).toHaveText("Use Shall from your own code");
    expect(sent).toEqual([]);
  });

  for (const width of [390, 1440]) {
    for (const night of [false, true]) {
      test(`R4: axe finds nothing on the Key_Page at ${width} px, ${night ? "night" : "light"}, with the key shown`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await fakeApi(page, 201, { key: "TEST-KEY-123", limits: {}, header: "x-api-key", shownOnce: true });
        await page.goto("/api/");
        if (night) await page.click("#theme-toggle");
        await page.click("#get-key");
        await expect(page.locator("#key-value")).toHaveText("TEST-KEY-123");
        const r = await new AxeBuilder({ page }).analyze();
        expect(r.violations.map((v) => `${v.id} ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        expect(overflow).toBe(false);
      });
    }
  }
});
