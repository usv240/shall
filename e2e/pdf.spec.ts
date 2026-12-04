// Spec 09 R7: "Open a PDF" reads a PDF's text in the page with pdf.js, and nothing leaves the page. The PDFs are made
// in the test with pdf-lib, from the funeral sample's own lines, so no real document is used.
import { expect, test, type Page } from "@playwright/test";
import { PDFDocument, StandardFonts } from "pdf-lib";

async function pdfOf(lines: readonly string[]): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  let page = doc.addPage([612, 792]);
  let y = 750;
  for (const line of lines) {
    // A long line is cut into pieces of at most 95 characters at spaces, as a printed list would wrap.
    const words = line.split(" ");
    let cur = "";
    const out: string[] = [];
    for (const w of words) {
      if ((cur + " " + w).trim().length > 95) {
        out.push(cur.trim());
        cur = w;
      } else cur = `${cur} ${w}`;
    }
    out.push(cur.trim());
    for (const piece of out) {
      if (y < 40) {
        page = doc.addPage([612, 792]);
        y = 750;
      }
      page.drawText(piece, { x: 40, y, size: 10, font });
      y -= 14;
    }
  }
  return Buffer.from(await doc.save());
}

async function openPdf(page: Page, bytes: Buffer): Promise<void> {
  const chooser = page.waitForEvent("filechooser");
  await page.click("#pdf-open");
  await (await chooser).setFiles({ name: "price-list.pdf", mimeType: "application/pdf", buffer: bytes });
}

test.describe("Spec 09 R7: Open a PDF", () => {
  test("R7.1, R7.2: a PDF with a text layer fills the box, the check runs on it, and no request leaves the origin", async ({ page }) => {
    const origins = new Set<string>();
    page.on("request", (r) => origins.add(new URL(r.url()).origin));
    await page.goto("/funeral/");
    const lines = ["GENERAL PRICE LIST", "Basic services of funeral director and staff: $2,195", "Embalming: $795", "Direct cremation: $1,495"];
    await openPdf(page, await pdfOf(lines));
    await expect(page.locator("#status")).toHaveText("The PDF's text is in the box. Check it, or edit it first.");
    const text = await page.locator("#paste").inputValue();
    for (const l of lines) expect(text).toContain(l);
    await page.click("#check");
    await page.waitForSelector("#summary");
    await expect(page.locator(".card").first()).toContainText("Possible violation");
    expect([...origins]).toEqual(["http://127.0.0.1:4173"]);
  });

  test("R7.2: the funeral sample printed to a PDF, its long statements wrapped over several lines, gives the same cards as pasted text", async ({ page }) => {
    await page.goto("/funeral/");
    await page.click("#sample");
    const sample = await page.locator("#paste").inputValue();
    await page.fill("#paste", "");
    await openPdf(page, await pdfOf(sample.split("\n")));
    await expect(page.locator("#status")).toHaveText("The PDF's text is in the box. Check it, or edit it first.");
    await page.click("#check");
    await page.waitForSelector("#summary");
    await expect(page.locator("#summary")).toContainText("1 possible violation");
    await expect(page.locator(".results-rest, .summary-rest, #summary").first()).toBeVisible();
    expect(await page.locator('.card[data-verdict="pass"]').count()).toBe(3);
  });

  test("R7.3: a PDF with no text says so plainly and leaves the box as it was", async ({ page }) => {
    await page.goto("/pay-range/");
    const doc = await PDFDocument.create();
    doc.addPage([612, 792]);
    await page.fill("#paste", "kept");
    await openPdf(page, Buffer.from(await doc.save()));
    await expect(page.locator("#status")).toHaveText("This PDF has no text to read. It may be a scan. Copy the text from the website, or type the parts you need.");
    await expect(page.locator("#paste")).toHaveValue("kept");
  });

  test("R7.3: a file that is not a PDF gives the plain error", async ({ page }) => {
    await page.goto("/funeral/");
    const chooser = page.waitForEvent("filechooser");
    await page.click("#pdf-open");
    await (await chooser).setFiles({ name: "not.pdf", mimeType: "application/pdf", buffer: Buffer.from("not a pdf") });
    await expect(page.locator("#status")).toHaveText("We could not open this PDF. Try another copy of the file, or paste the text.");
  });
});
