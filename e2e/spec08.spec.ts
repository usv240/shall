// Spec 08 browser checks: the honest Headline (R5), Care_Notes (R6), at most 18 Info_Buttons (R7), the sample row and
// the closed scope block (R8), the App_Modules (R10, R11), the Root_Sequence (R12), the Word_Check (R13), and every new
// state at 390, 768 and 1440 px in the light and night sets with axe (R16.2). Chromium, served from dist/.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const WIDTHS = [390, 768, 1440] as const;
const SCHEMES = ["light", "night"] as const;

async function check(page: Page, path: string, text?: string): Promise<void> {
  await page.goto(path);
  if (text === undefined) await page.click("#sample");
  else await page.fill("#paste", text);
  await page.click("#check");
  await page.waitForSelector("#summary");
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === "finished"));
}
async function axe(page: Page, label: string): Promise<void> {
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => `${v.id} (${v.impact}) ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`), label).toEqual([]);
}

const E = "Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial.";
const A = "The goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected.";
/** The judge's paraphrased list: a reworded caption and statements. Synthetic. */
const PARAPHRASED = ["Sample document, not a real business", "Price List", "You can pick only what you want from the list below.", "Embalming: $795", "Embalming is usually not needed by law, except in some special cases.", "Direct cremation: $1,495"].join("\n");
/** opposing-counsel D1: the statement under a footnote, far from the price. Synthetic. */
const C = "If you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition materials (with or without an outside covering). The containers we provide are fiberboard and cardboard.";
const D1 = ["[Business name]", "[Street address]", "GENERAL PRICE LIST", "These prices are effective as of [Date].", A, "Basic services of funeral director and staff: $2,195", "Embalming: $795", "Other preparation of the body: $250", "Direct cremation with alternative container: $1,495", C, "Immediate burial with container provided by the purchaser: $1,695", "* Notes", E].join("\n");
const CLOSE = ["[Business name]", "GENERAL PRICE LIST", A, "Embalming: $795", E.replace("certain special", "some special")].join("\n");

test.describe("Spec 08", () => {
  test("R5.2: the paraphrased list leads with the cards a person must look at, in the review colour, never green", async ({ page }) => {
    await check(page, "/funeral/", PARAPHRASED);
    const h = page.locator(".headline");
    await expect(h).toHaveAttribute("data-tone", "review");
    await expect(h).toContainText("need a person to look");
    await expect(page.locator(".headline-sub")).toHaveText("No possible violation found");
    const [colour, pass] = await page.evaluate(() => [getComputedStyle(document.querySelector(".headline")!).color, getComputedStyle(document.documentElement).getPropertyValue("--pass").trim()]);
    expect(colour).not.toBe(pass);
    expect(colour).not.toBe("rgb(46, 107, 48)");
  });

  test("R6.5, spec 09 R5.3: a recorded wrong pass (D1) needs human review, and the Headline is not the pass tone", async ({ page }) => {
    await check(page, "/funeral/", D1);
    // Changed in spec 09 R5.3: after the hearing, D1's embalming card needs human review, with the sign as its reason.
    await expect(page.locator('.card[data-verdict="needs_human_review"]')).toHaveCount(1);
    await expect(page.locator(".headline")).not.toHaveAttribute("data-tone", "pass");
  });

  for (const path of ["/funeral/", "/pay-range/"]) {
    test(`R7.1, R8.1, R8.4: ${path} has at most 18 Info_Buttons once checked, the sample beside Check, and the scope block closed until its link opens it`, async ({ page }) => {
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        const [c, s] = await page.evaluate(() => ["#check", "#sample"].map((q) => document.querySelector(q)!.getBoundingClientRect().toJSON() as DOMRect));
        // The nearest edges: beside it on a wide screen, or just under it when the row wraps.
        const dx = Math.max(0, s!.left - c!.right, c!.left - s!.right);
        const dy = Math.max(0, s!.top - c!.bottom, c!.top - s!.bottom);
        expect(Math.hypot(dx, dy), `${width}`).toBeLessThan(80);
        await expect(page.locator("#scope-details")).toHaveAttribute("open", "");
        await check(page, path);
        expect(await page.locator(".info-button").count()).toBeLessThanOrEqual(18);
        expect(await page.locator("#scope-details").evaluate((d) => (d as HTMLDetailsElement).open)).toBe(false);
        await page.locator(".pack-scope a").first().click();
        expect(await page.locator("#scope-details").evaluate((d) => (d as HTMLDetailsElement).open)).toBe(true);
      }
    });
  }

  test("R11.1: the questions copy with the Clipboard API, and say how to copy when it fails", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await check(page, "/pay-range/");
    await page.click("#copy-ask");
    await expect(page.locator("#module-status")).toHaveText("The questions are copied. You can paste them into your own message.");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("Can you describe all of the benefits and other pay that come with this job?");
    await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("denied")) } }));
    await page.click("#copy-ask");
    await expect(page.locator("#module-status")).toHaveText("Press Ctrl+C or Command+C to copy.");
    expect(await page.evaluate(() => window.getSelection()?.toString() ?? "")).toContain("benefits");
  });

  test("R11.3: the pay bar is placed from its data attributes", async ({ page }) => {
    await check(page, "/pay-range/");
    const style = await page.locator(".pay-bar-fill").evaluate((e) => [(e as HTMLElement).style.left, (e as HTMLElement).style.width]);
    expect(style).toEqual(["65%", "15%"]);
  });

  test("R13: a close statement shows the Word_Check with the changed word marked", async ({ page }) => {
    await check(page, "/funeral/", CLOSE);
    await expect(page.locator(".word-check mark.differs").first()).toHaveText("certain");
    await expect(page.locator(".word-check blockquote[data-quote='document'] mark.differs")).toHaveText("some");
  });

  test.describe("R12.3: the Root_Sequence under reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("shows all 4 steps at once, with no animation", async ({ page }) => {
      await page.goto("/");
      const steps = page.locator(".seq-step");
      await expect(steps).toHaveCount(4);
      const ops = await steps.evaluateAll((es) => es.map((e) => getComputedStyle(e).opacity + "|" + getComputedStyle(e).animationName));
      expect(ops).toEqual(["1|none", "1|none", "1|none", "1|none"]);
    });
  });
  test("R12.3: the Root_Sequence steps come one after another, each under 300 ms", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const anims = await page.locator(".seq-step").evaluateAll((es) => es.map((e) => [parseFloat(getComputedStyle(e).animationDuration) * 1000, parseFloat(getComputedStyle(e).animationDelay) * 1000, getComputedStyle(e).animationTimingFunction]));
    for (const [d, , f] of anims) {
      expect(d).toBeLessThan(300);
      expect(f).toContain("cubic-bezier");
    }
    // Changed in spec 09 (judge round 3): a 60 ms stagger.
    expect(anims.map((a) => a[1])).toEqual([0, 60, 120, 180]);
    await page.waitForTimeout(1100);
    expect(await page.locator(".seq-step").evaluateAll((es) => es.map((e) => getComputedStyle(e).opacity))).toEqual(["1", "1", "1", "1"]);
  });

  for (const scheme of SCHEMES) {
    test(`R16.2: every new state at 390, 768 and 1440 px in the ${scheme} set has no sideways scroll and no axe violation`, async ({ page }, info) => {
      if (scheme === "night") await page.addInitScript(() => sessionStorage.setItem("shall.theme", "night"));
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        const states: [string, string, string | undefined][] = [["root", "/", undefined], ["funeral-sample", "/funeral/", ""], ["funeral-close", "/funeral/", CLOSE], ["funeral-d1", "/funeral/", D1], ["pay-sample", "/pay-range/", ""]];
        for (const [name, path, text] of states) {
          if (text === undefined) {
            await page.goto(path);
            await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === "finished"));
          }
          else await check(page, path, text === "" ? undefined : text);
          const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
          expect(sw, `${name} ${width}`).toBeLessThanOrEqual(cw);
          await axe(page, `${name} ${scheme} ${width}`);
          const shot = info.outputPath(`spec08-${name}-${scheme}-${width}.png`);
          await page.screenshot({ path: shot, fullPage: true });
          await info.attach(`spec08-${name}-${scheme}-${width}.png`, { path: shot, contentType: "image/png" });
        }
      }
    });
  }
});
