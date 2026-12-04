// Spec 03 revision 4, browser checks of the Info_Buttons (Requirement 44), the Guide (R42) and the
// principles of R43. Chromium, one worker, served from dist/ like pages.spec.ts.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const APPS = ["/funeral/", "/pay-range/"] as const;
const PAGES = ["/", ...APPS] as const;
type State = "before" | "after";
const STATES: readonly State[] = ["before", "after"];

async function open(page: Page, path: string, state: State): Promise<void> {
  await page.goto(path);
  // Spec 08 R12.3: the Root_Sequence plays once on load; the checks measure colours after it.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === "finished"));
  if (state === "after" && path !== "/") {
    await page.click("#sample");
    await page.click("#check");
    await page.waitForSelector("#summary");
    // Revision 5 (R56.4): the checks measure positions and colours once the 200ms entry of the results has ended.
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === "finished"));
  }
}
const openTips = (page: Page) => page.locator(".info-tip[data-open]");
/** The text of the one open tip, or null. */
async function openText(page: Page): Promise<string | null> {
  const n = await openTips(page).count();
  expect(n, "at most one Info_Tip is open").toBeLessThanOrEqual(1);
  return n === 0 ? null : openTips(page).first().textContent();
}

test.describe("R44: Info_Buttons in the browser", () => {
  for (const path of PAGES) {
    for (const state of STATES) {
      if (path === "/" && state === "after") continue;
      test(`R44.1: ${path} opens an Info_Tip on hover, focus, Enter and tap, and closes it on Escape, a tap outside and blur (${state})`, async ({ page }) => {
        await open(page, path, state);
        const buttons = page.locator(".info-button:visible");
        expect(await buttons.count()).toBeGreaterThan(3);
        const a = buttons.nth(0);
        // The last button, so the open tip of the first does not cover it.
        const b = buttons.last();
        const textOf = async (l: typeof a) => (await l.getAttribute("data-info"))!;
        // Spec 08 R8.2: a resting pointer opens the tip after 300 ms, not before; leaving closes.
        await a.hover();
        await page.waitForTimeout(150);
        expect(await openText(page)).toBeNull();
        await page.waitForTimeout(300);
        expect(await openText(page)).toBe(await textOf(a));
        await page.mouse.move(1, 1);
        expect(await openText(page)).toBeNull();
        // Focus opens; Escape closes and keeps focus.
        await a.focus();
        expect(await openText(page)).toBe(await textOf(a));
        await page.keyboard.press("Escape");
        expect(await openText(page)).toBeNull();
        expect(await a.evaluate((e) => e === document.activeElement)).toBe(true);
        // Enter opens and a second Enter keeps it open; Tab away (blur) closes.
        await page.keyboard.press("Enter");
        expect(await openText(page)).toBe(await textOf(a));
        await page.keyboard.press("Enter");
        expect(await openText(page)).toBe(await textOf(a));
        await page.keyboard.press("Tab");
        expect(await openText(page)).not.toBe(await textOf(a));
        // A click opens; a second button replaces it, so only one is open; a click outside closes.
        await a.click();
        expect(await openText(page)).toBe(await textOf(a));
        await b.scrollIntoViewIfNeeded();
        await b.click();
        expect(await openText(page)).toBe(await textOf(b));
        await page.mouse.click(2, 2);
        expect(await openText(page)).toBeNull();
        // The tip holds the text only while open, and no element has a title attribute.
        expect(await page.locator(".info-tip:not([data-open])").evaluateAll((ts) => ts.every((t) => t.textContent === ""))).toBe(true);
        expect(await page.locator("[title]").count()).toBe(0);
      });
    }
  }

  test.describe("tap", () => {
    test.use({ hasTouch: true });
    for (const path of PAGES) {
      test(`R44.1: ${path} opens an Info_Tip on tap and closes it on a tap outside`, async ({ page }) => {
        await open(page, path, "after");
        const a = page.locator(".info-button:visible").nth(2);
        await a.tap();
        expect(await openText(page)).toBe(await a.getAttribute("data-info"));
        await page.touchscreen.tap(3, 3);
        expect(await openText(page)).toBeNull();
      });
    }
  });

  for (const path of PAGES) {
    for (const width of [320, 1440] as const) {
      test(`R44.2: ${path} at ${width} px: every Info_Tip starts below its button and stays in the viewport`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        for (const state of STATES) {
          if (path === "/" && state === "after") continue;
          await open(page, path, state);
          await page.locator("details").evaluateAll((ds) => ds.forEach((d) => d.setAttribute("open", "")));
          const bad = await page.evaluate(() => {
            const out: string[] = [];
            const vw = document.documentElement.clientWidth;
            const buttons = [...document.querySelectorAll<HTMLButtonElement>(".info-button")].filter((b) => b.getClientRects().length > 0);
            for (const b of buttons) {
              b.click();
              const tip = b.nextElementSibling as HTMLElement;
              const t = tip.getBoundingClientRect();
              const r = b.getBoundingClientRect();
              const name = b.getAttribute("aria-label");
              if (!tip.hasAttribute("data-open")) out.push(`${name}: not open`);
              if (t.top < r.bottom - 0.5) out.push(`${name}: tip top ${t.top} above button bottom ${r.bottom}`);
              if (t.left < 0 || t.right > vw + 0.5) out.push(`${name}: tip ${t.left} to ${t.right} outside 0 to ${vw}`);
              if (document.documentElement.scrollWidth > vw) out.push(`${name}: sideways scroll`);
            }
            document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
            return { out, count: buttons.length };
          });
          expect(bad.count).toBeGreaterThan(3);
          expect(bad.out).toEqual([]);
        }
      });
    }
  }

  for (const scheme of ["light", "night"] as const) {
    for (const path of PAGES) {
      test(`R44.4: ${path} has no axe finding with an Info_Tip open in the ${scheme} theme`, async ({ page }) => {
        // Revision 5 (R47): the night set is chosen by the Theme_Flag, not by the system setting.
        if (scheme === "night") await page.addInitScript(() => sessionStorage.setItem("shall.theme", "night"));
        await open(page, path, "after");
        await page.locator(".info-button:visible").nth(1).click();
        expect(await openText(page)).not.toBeNull();
        const r = await new AxeBuilder({ page }).analyze();
        expect(r.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      });
    }
  }
});

test.describe("R44.3: the Guide in the browser", () => {
  for (const path of PAGES) {
    test(`R44.3: ${path} closes the Guide with no box left, and keeps it closed in the tab`, async ({ page, context }) => {
      await page.goto(path);
      await expect(page.locator("#guide")).toBeVisible();
      await page.click("#guide-close");
      await expect(page.locator("#guide:visible")).toHaveCount(0);
      // Focus moves to the next control after the Guide: the sample button on an App, the first Panel link on the root page.
      expect(await page.evaluate(() => document.activeElement?.id || document.activeElement?.getAttribute("href"))).toBe(path === "/" ? "funeral/" : "sample");
      // The status line is for screen readers only and takes no space.
      await expect(page.locator("#guide-status")).toHaveText("The guide is closed. It stays closed until you close this tab.");
      await expect(page.locator("#guide-status")).toHaveAttribute("role", "status");
      expect(await page.locator("#guide-status").evaluate((e) => e.getBoundingClientRect().width <= 1 && e.getBoundingClientRect().height <= 1)).toBe(true);
      // A later load in the same tab shows no Guide, on this page and the others.
      for (const p of PAGES) {
        await page.goto(p);
        await expect(page.locator("#guide")).toBeHidden();
      }
      // axe with the Guide closed (R44.4).
      await page.goto(path);
      await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === "finished"));
      const r = await new AxeBuilder({ page }).analyze();
      expect(r.violations.map((v) => `${v.id} (${v.impact})`)).toEqual([]);
      // A new tab has its own session storage, so it shows the Guide.
      const other = await context.newPage();
      await other.goto(path);
      await expect(other.locator("#guide")).toBeVisible();
      await other.close();
    });
  }
});
// Bug fix, Dec 3, 2026 (R42.2): closing the Guide left a tall empty box in its place. Now its space collapses: every
// other element lands where a load with the Guide closed puts it, and the browser records no layout shift.
test.describe("R42.2: closing the Guide leaves no box", () => {
  const settled = (page: Page) => page.waitForFunction(() => document.getAnimations().every((a) => a.playState === "finished"));
  /** The box of every shown element outside the Guide and its status line, measured from the top of the page. */
  const boxes = (page: Page) =>
    page.evaluate(() => {
      window.scrollTo(0, 0);
      const skip = (e: Element) => e.closest("#guide, #guide-status") !== null;
      return [...document.body.querySelectorAll("*")]
        .filter((e) => !skip(e) && e.getClientRects().length > 0)
        .map((e) => {
          const r = e.getBoundingClientRect();
          return `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`;
        });
    });
  for (const path of PAGES) {
    for (const width of [390, 768, 1440] as const) {
      test(`R42.2: ${path} at ${width} px: closing the Guide leaves no box, moves nothing else and shifts nothing`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await settled(page);
        await page.evaluate(() => {
          const w = window as unknown as { shifts: number[] };
          w.shifts = [];
          new PerformanceObserver((l) => {
            for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.shifts.push(e.value);
          }).observe({ type: "layout-shift" });
        });
        await page.click("#guide-close");
        await settled(page);
        // No box: nothing of the Guide is shown and the status line takes no space.
        await expect(page.locator("#guide:visible")).toHaveCount(0);
        const status = await page.locator("#guide-status").evaluate((e) => e.getBoundingClientRect());
        expect(status.width <= 1 && status.height <= 1, "the status line takes no space").toBe(true);
        // No layout shift that the click did not cause (the measure of Cumulative Layout Shift).
        await page.waitForTimeout(600);
        expect(await page.evaluate(() => (window as unknown as { shifts: number[] }).shifts)).toEqual([]);
        // Nothing else moves: the page lays out exactly as a load with the Guide closed, main action included.
        const closed = await boxes(page);
        await page.reload();
        await settled(page);
        await expect(page.locator("#guide:visible")).toHaveCount(0);
        expect(closed).toEqual(await boxes(page));
      });
    }
  }
});
test.describe("R43: principles in the browser", () => {
  for (const path of PAGES) {
    test(`R43.2: ${path} has targets of at least 24 by 24 px`, async ({ page }) => {
      for (const state of STATES) {
        if (path === "/" && state === "after") continue;
        await open(page, path, state);
        await page.locator("details").evaluateAll((ds) => ds.forEach((d) => d.setAttribute("open", "")));
        const small = await page.evaluate(() => {
          // WCAG 2.5.8 leaves out a link inside a sentence or a block of text: one whose parent has text of its own.
          const inSentence = (e: Element) => e.tagName === "A" && (e.classList.contains("doc-ref") || [...(e.parentElement?.childNodes ?? [])].some((n) => n.nodeType === Node.TEXT_NODE && /\S/.test(n.textContent ?? "")));
          return [...document.querySelectorAll("button, summary, a")]
            .filter((e) => e.getClientRects().length > 0 && !inSentence(e))
            .map((e) => ({ e, r: e.getBoundingClientRect() }))
            .filter(({ r }) => r.width < 23.5 || r.height < 23.5)
            .map(({ e, r }) => `${e.tagName.toLowerCase()} "${(e.textContent ?? "").trim().slice(0, 30) || e.getAttribute("aria-label")}": ${r.width.toFixed(1)} by ${r.height.toFixed(1)}`);
        });
        expect(small, state).toEqual([]);
      }
    });

    test(`R43.3: ${path} keeps every focused element in view and uncovered`, async ({ page }) => {
      for (const state of STATES) {
        if (path === "/" && state === "after") continue;
        await open(page, path, state);
        // The pointer rests where no Info_Button is, so no hover tip is open during the walk.
        await page.mouse.move(0, 0);
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        const seen = new Set<number>();
        const bad: string[] = [];
        for (let i = 0; i < 1000; i++) {
          await page.keyboard.press("Tab");
          const r = await page.evaluate(() => {
            const el = document.activeElement as HTMLElement | null;
            if (el === null || el === document.body) return null;
            const b = el.getBoundingClientRect();
            // WCAG 2.4.11 (minimum): some of the element is in the viewport, and the middle of that part is not covered.
            const left = Math.max(b.left, 0);
            const right = Math.min(b.right, document.documentElement.clientWidth);
            const topEdge = Math.max(b.top, 0);
            const bottom = Math.min(b.bottom, window.innerHeight);
            const inView = right > left && bottom > topEdge;
            const top = inView ? document.elementFromPoint((left + right) / 2, (topEdge + bottom) / 2) : null;
            const label = `${el.tagName.toLowerCase()}#${el.id}:${el.getAttribute("aria-label") ?? (el.textContent ?? "").trim().slice(0, 30)}`;
            const uncovered = top !== null && (top === el || el.contains(top));
            return { label, index: [...document.querySelectorAll("*")].indexOf(el), ok: inView && uncovered, why: `${inView ? "" : "out of view "}${uncovered ? "" : `covered by ${top?.tagName.toLowerCase()}.${top?.className}`}` };
          });
          if (r === null) break;
          if (seen.has(r.index)) break;
          seen.add(r.index);
          if (!r.ok) bad.push(`${r.label}: ${r.why}`);
          // A closed disclosure hides its controls, so the walk opens it as a keyboard user would.
          if (r.label.startsWith("summary")) {
            const closed = await page.evaluate(() => !(document.activeElement?.parentElement as HTMLDetailsElement).open);
            if (closed) await page.keyboard.press("Enter");
          }
        }
        expect(seen.size, state).toBeGreaterThan(5);
        expect(bad, state).toEqual([]);
      }
    });

    test(`R43.4: ${path} does not scroll sideways at 320 px, also with an Info_Tip open`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      for (const state of STATES) {
        if (path === "/" && state === "after") continue;
        await open(page, path, state);
        expect(await sideways(), state).toBeLessThanOrEqual(0);
        for (const b of [page.locator(".info-button:visible").first(), page.locator(".info-button:visible").last()]) {
          await b.scrollIntoViewIfNeeded();
          await b.click();
          expect(await openTips(page).count()).toBe(1);
          expect(await sideways(), `${state}, ${await b.getAttribute("aria-label")}`).toBeLessThanOrEqual(0);
        }
      }
    });

    test(`R43.5: ${path} shows at most one primary action`, async ({ page }) => {
      const primary = () =>
        page.evaluate(() => {
          const probe = document.createElement("span");
          probe.style.setProperty("background-color", "var(--accent)");
          document.body.append(probe);
          const accent = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return [...document.querySelectorAll("button, a")].filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).backgroundColor === accent).map((e) => e.id || (e.textContent ?? "").trim());
        });
      await page.goto(path);
      if (path === "/") {
        expect((await primary()).length).toBeLessThanOrEqual(1);
        return;
      }
      expect(await primary()).toEqual(["check"]);
      await page.click("#sample");
      await page.click("#check");
      await page.waitForSelector("#summary");
      expect((await primary()).length).toBeLessThanOrEqual(1);
    });
  }
});
test.describe("R53: one clear primary action in the browser", () => {
  for (const path of APPS) {
    test(`R53: ${path} has a 48 px Check_Button, a 44 px sample button and a quiet status`, async ({ page }) => {
      await page.goto(path);
      const size = await page.evaluate(() => {
        const h = (s: string) => document.querySelector(s)!.getBoundingClientRect().height;
        const sample = getComputedStyle(document.querySelector("#sample")!);
        return { check: h("#check"), sample: h("#sample"), border: parseFloat(sample.borderTopWidth), fill: sample.backgroundColor, underline: sample.textDecorationLine };
      });
      expect(size.check).toBeGreaterThanOrEqual(48);
      expect(size.sample).toBeGreaterThanOrEqual(44);
      // Spec 08 R8.1, changed in the design sprint (taste: no outlined boxes): a secondary button filled with a tone step,
      // with no outline, in the Check_Button's row.
      expect(size.border).toBe(0);
      expect(size.fill).not.toBe("rgba(0, 0, 0, 0)");
      expect(size.underline).not.toContain("underline");
      const rows = await page.evaluate(() => [document.querySelector("#check")!, document.querySelector("#sample")!].map((e) => e.getBoundingClientRect()));
      expect(Math.abs(rows[0]!.top - rows[1]!.top) < 8 || rows[1]!.top - rows[0]!.bottom < 24).toBe(true);
      // An empty box: the message is shown.
      await page.click("#check");
      await expect(page.locator("#status")).toHaveText("Paste the text of a document first.");
      expect(await page.locator("#status").evaluate((e) => e.getBoundingClientRect().width > 1)).toBe(true);
      // After a check: "Results are ready" is in the live region but not shown.
      await page.click("#sample");
      await page.click("#check");
      await page.waitForFunction(() => document.activeElement?.id === "summary");
      await expect(page.locator("#status")).toHaveText("Results are ready");
      expect(await page.locator("#status").evaluate((e) => e.getBoundingClientRect().width <= 1 && e.getBoundingClientRect().height <= 1)).toBe(true);
    });
  }
});