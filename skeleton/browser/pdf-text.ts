// Spec 09 R7: the text of a PDF, read in the page. Pure: it turns the text items pdf.js gives for each page into
// one text for the paste box, in reading order. dom.ts loads pdf.js only when the person presses "Open a PDF".

export interface PdfTextItem {
  readonly str: string;
  /** pdf.js sets this when the item ends a line. */
  readonly hasEOL?: boolean;
}

/** R7.3: the largest PDF the page reads, in bytes and pages. */
export const MAX_PDF_BYTES = 10 * 1024 * 1024;
export const MAX_PDF_PAGES = 50;

/** One page's items as lines: an item that ends a line ends it; spaces inside a line are kept as pdf.js gives them. */
export function pageText(items: readonly PdfTextItem[]): string {
  let out = "";
  for (const it of items) {
    out += it.str;
    if (it.hasEOL === true) out += "\n";
  }
  return out
    .split("\n")
    .map((l) => l.replace(/[ \t]+$/u, ""))
    .join("\n")
    .replace(/\n{3,}/gu, "\n\n")
    .trim();
}

/** The whole document: each page's text, pages apart by a blank line, empty pages left out. */
export function pdfText(pages: readonly (readonly PdfTextItem[])[]): string {
  return pages.map(pageText).filter((p) => p !== "").join("\n\n");
}
