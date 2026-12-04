// The DOM binding of the Shell (spec 03 design, "DOM binding"; D14). The only Shell file that touches
// the browser DOM. It never parses HTML and never touches storage (help-dom.ts keeps the 2 flags through prefs.ts), cookies,
// the address bar, the console or the network.
import type { AppConfig } from "./app-config.ts";
import { loadShell, localIsoDate, runCheckRun, type ShellState } from "./check-run.ts";
import { renderDocument } from "./document-view.ts";
import { bindGuide, bindInfo, bindTheme, guideClosed } from "./help-dom.ts";
import { renderChecklist, renderPage, renderResults } from "./render.ts";
import { MAX_PDF_BYTES, MAX_PDF_PAGES, pdfText, type PdfTextItem } from "./pdf-text.ts";
import { COPIED, COPY_FALLBACK, PDF_DONE, PDF_FAILED, PDF_NO_TEXT, PDF_READING, PDF_TOO_BIG, STATUS_CHECKING, STATUS_READY } from "./shell-text.ts";
import type { ViewChild } from "./view.ts";

/** The part of a Document that toDom uses: create elements and text nodes only. */
export interface DomLike {
  createElement(tag: string): { setAttribute(name: string, value: string): void; appendChild(child: never): unknown };
  createTextNode(text: string): unknown;
}

/** The elements the handlers change. Tests pass small fakes. */
export interface ShellElements {
  readonly paste: { value: string; focus(): void };
  readonly check: { focus(): void };
  /** `toggleAttribute` sets data-quiet, which hides "Checking" and "Results are ready" from sight only (R53.4). */
  readonly status: { textContent: string | null; toggleAttribute?(name: string, force: boolean): unknown };
  readonly results: { replaceChildren(...nodes: never[]): void };
  /** The Document_View section (R36.1). */
  readonly document: { replaceChildren(...nodes: never[]): void };
  /** "read" shows the Document_View in place of the paste area; "edit" shows the paste area (R36.1, R36.6). */
  readonly setMode: (mode: "edit" | "read") => void;
  /** A new Checklist node for the results column when it holds no results (R50.1). */
  readonly checklist: () => unknown;
  /** Scrolls the Summary_Line into view and moves focus to it (R24.2). */
  readonly showResults: () => void;
  /** Spec 08 R8.4: closes the scope block after a Check_Run. */
  readonly closeScope?: () => void;
}

export function toDom(node: ViewChild, doc: DomLike): unknown {
  if (typeof node === "string") return doc.createTextNode(node);
  const el = doc.createElement(node.tag);
  for (const [k, v] of Object.entries(node.attrs)) el.setAttribute(k, v);
  for (const c of node.children) el.appendChild(toDom(c, doc) as never);
  return el;
}

const clear = (els: ShellElements) => {
  // R50.1: the results column shows the Checklist again.
  els.results.replaceChildren(els.checklist() as never);
  els.document.replaceChildren();
  els.status.textContent = "";
};

/** R2.3: editing the box removes the results of the last Check_Run. */
export function onInput(els: ShellElements): void {
  clear(els);
}

/** R2.2. */
export function onSample(els: ShellElements, config: AppConfig): void {
  els.paste.value = config.sampleDocument;
  clear(els);
  els.check.focus();
}

/** The pdf.js files beside app.js, loaded only when a PDF is opened (spec 09 R7.2). Not a literal, so esbuild leaves it. */
const PDF_MODULE = ["./pdf/", "pdf.min.mjs"].join("");
const PDF_WORKER = "./pdf/pdf.worker.min.mjs";
/** The address of app.js, read while it runs, so the pdf.js files are found beside it. */
const APP_SCRIPT = typeof document === "undefined" ? "" : document.currentScript instanceof HTMLScriptElement ? document.currentScript.src : document.baseURI;

interface PdfJs {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument(src: { data: Uint8Array; isEvalSupported: boolean; disableFontFace: boolean; useSystemFonts: boolean; stopAtErrors: boolean }): {
    promise: Promise<{ numPages: number; getPage(n: number): Promise<{ getTextContent(): Promise<{ items: PdfTextItem[] }> }> }>;
    /** In pdf.js 6 the loading task, not the document, is destroyed (the field study met the same change). */
    destroy(): Promise<void>;
  };
}

/** Spec 09 R7.2, R7.3: reads the text layer of one PDF into the box, or says plainly why not. */
export async function onPdf(els: ShellElements, file: { size: number; arrayBuffer(): Promise<ArrayBuffer> }): Promise<void> {
  if (file.size > MAX_PDF_BYTES) return setStatus(els, PDF_TOO_BIG);
  setStatus(els, PDF_READING);
  try {
    const pdfjs = (await import(new URL(PDF_MODULE, APP_SCRIPT).href)) as PdfJs;
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(PDF_WORKER, APP_SCRIPT).href;
    const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, disableFontFace: true, useSystemFonts: false, stopAtErrors: false });
    const doc = await task.promise;
    if (doc.numPages > MAX_PDF_PAGES) {
      await task.destroy();
      return setStatus(els, PDF_TOO_BIG);
    }
    const pages: PdfTextItem[][] = [];
    for (let n = 1; n <= doc.numPages; n++) pages.push((await (await doc.getPage(n)).getTextContent()).items.filter((i) => typeof i.str === "string"));
    await task.destroy();
    const text = pdfText(pages);
    if (!/\p{L}/u.test(text)) return setStatus(els, PDF_NO_TEXT);
    els.paste.value = text;
    clear(els);
    setStatus(els, PDF_DONE);
    els.check.focus();
  } catch {
    setStatus(els, PDF_FAILED);
  }
}

/** R53.4: screen readers hear every status; only the 2 routine ones are hidden from sight. */
function setStatus(els: ShellElements, text: string): void {
  els.status.textContent = text;
  els.status.toggleAttribute?.("data-quiet", text === STATUS_CHECKING || text === STATUS_READY);
}

/** R2.8: "Checking" first, then the results in the next task so the first text is announced. */
export function onCheck(els: ShellElements, state: ShellState, doc: DomLike, schedule: (f: () => void, ms: number) => unknown = setTimeout): void {
  setStatus(els, STATUS_CHECKING);
  schedule(() => {
    const outcome = runCheckRun(state, els.paste.value);
    els.results.replaceChildren(toDom(renderResults(outcome), doc) as never);
    if (outcome.kind === "results") {
      els.document.replaceChildren(toDom(renderDocument(outcome.screen, els.paste.value), doc) as never);
      els.setMode("read");
    } else {
      els.document.replaceChildren();
      els.setMode("edit");
    }
    setStatus(els, outcome.kind === "results" ? STATUS_READY : outcome.text);
    if (outcome.kind === "results") {
      els.closeScope?.();
      els.showResults();
    }
  }, 0);
}

/** R52.4: wide, the results column is already in view, so focus moves without scrolling; narrow, the Summary_Line
 * is scrolled to the top (with the 1rem margin of its scroll-margin-top) first. */
export function revealSummary(summary: { focus(o?: FocusOptions): void; scrollIntoView(o?: ScrollIntoViewOptions): void }, wide: boolean): void {
  if (!wide) summary.scrollIntoView({ block: "start" });
  summary.focus({ preventScroll: true });
}
/** R49.3: open every closed disclosure of the results and the Document_View, print, and close them again after. */
export function onPrint(
  root: { querySelectorAll(selector: string): Iterable<{ open: boolean }> },
  win: { print(): void; addEventListener(type: "afterprint", f: () => void, options?: { once: boolean }): void },
): void {
  const opened = [...root.querySelectorAll("#results details, #document details")].filter((d) => !d.open);
  for (const d of opened) d.open = true;
  win.addEventListener("afterprint", () => { for (const d of opened) d.open = false; }, { once: true });
  win.print();
}
/** Spec 08 R11.3: places each pay bar from its data attributes. CSSOM, which the CSP allows; no style attribute is parsed. */
export function placeBars(root: { querySelectorAll(selector: string): Iterable<{ getAttribute(k: string): string | null; style: { left: string; width: string } }> }): void {
  for (const b of root.querySelectorAll(".pay-bar-fill")) {
    b.style.left = `${Number(b.getAttribute("data-left") ?? 0)}%`;
    b.style.width = `${Number(b.getAttribute("data-width") ?? 0)}%`;
  }
}

/** Spec 08 R11.1, R11.2: copies the module's lines with the Clipboard API only; on failure selects them and says how. */
export async function onCopy(
  lines: { innerText: string } | null,
  status: { textContent: string | null } | null,
  clip: { writeText(t: string): Promise<void> } | undefined,
  select: () => void,
): Promise<void> {
  if (lines === null || status === null) return;
  try {
    if (clip === undefined) throw new Error("no clipboard");
    await clip.writeText(lines.innerText.trim());
    status.textContent = COPIED;
  } catch {
    select();
    status.textContent = COPY_FALLBACK;
  }
}

/** R36.6: back to the paste box with the text kept; the results no longer match an edited text (D24). */
export function onEdit(els: ShellElements): void {
  clear(els);
  els.setMode("edit");
  els.paste.focus();
}

/** R36.4, D23: focus the target of a jump link and scroll to it. The address bar does not change. */
function jumpTo(root: HTMLElement, id: string): void {
  const target = [...root.querySelectorAll<HTMLElement>("[id]")].find((e) => e.id === id);
  if (target === undefined) return;
  // Spec 08 R8.4: "What is not checked" opens the closed scope block.
  const inner = target.querySelector("details");
  if (inner instanceof HTMLDetailsElement && target.id === "scope") inner.open = true;
  const focusable = target.tagName === "DETAILS" ? (target.querySelector<HTMLElement>("summary") ?? target) : target;
  focusable.focus({ preventScroll: true });
  focusable.scrollIntoView({ block: "center" });
  markLanded(target);
}

/** R56.5, spec 08 R15.1: the target of a jump shows its landing mark for 400ms. */
export function markLanded(target: { setAttribute(k: string, v: string): void; removeAttribute(k: string): void }, schedule: (f: () => void, ms: number) => unknown = setTimeout): void {
  target.setAttribute("data-landed", "");
  schedule(() => target.removeAttribute("data-landed"), 400);
}

export function mountShell(config: AppConfig, root: HTMLElement): void {
  const state = loadShell(config, localIsoDate(new Date()));
  // R42.3: no Guide once it was closed in this tab.
  root.replaceChildren(toDom(renderPage(config, state, { guide: !guideClosed() }), document) as Node);
  document.documentElement.style.setProperty("--accent", config.accentColour);
  // R41.3, R41.4: the Info_Buttons of the page, the results and the Document_View.
  bindInfo(document);
  bindGuide(document);
  // R47.2: the Theme_Toggle in the header.
  bindTheme(document);
  const get = <T extends HTMLElement>(id: string) => root.querySelector<T>(`#${id}`)!;
  const els: ShellElements = {
    paste: get<HTMLTextAreaElement>("paste"),
    check: get<HTMLButtonElement>("check"),
    status: get("status"),
    results: get("results") as unknown as ShellElements["results"],
    document: get("document") as unknown as ShellElements["document"],
    setMode: (mode) => {
      get("paste-area").hidden = mode === "read";
      get("document").hidden = mode === "edit";
    },
    checklist: () => toDom(renderChecklist(config), document),
    showResults: () => {
      placeBars(root as unknown as Parameters<typeof placeBars>[0]);
      const summary = root.querySelector<HTMLElement>("#summary");
      if (summary !== null) revealSummary(summary, window.matchMedia("(min-width: 1024px)").matches);
    },
    closeScope: () => {
      const d = root.querySelector<HTMLDetailsElement>("#scope-details");
      if (d !== null) d.open = false;
    },
  };
  get("paste").addEventListener("input", () => onInput(els));
  get("sample").addEventListener("click", () => onSample(els, config));
  // Spec 09 R7: the button opens the file chooser; the file is read here and never sent.
  const pdfInput = get<HTMLInputElement>("pdf-file");
  get("pdf-open").addEventListener("click", () => pdfInput.click());
  pdfInput.addEventListener("change", () => {
    const file = pdfInput.files?.[0];
    pdfInput.value = "";
    if (file !== undefined) void onPdf(els, file);
  });
  // Spec 08 R15.2: a press from the keyboard (a click with detail 0) starts no animation.
  get("check").addEventListener("click", (ev) => {
    root.toggleAttribute("data-keyboard", ev.detail === 0);
    onCheck(els, state, document);
  });
  root.addEventListener("click", (ev) => {
    const t = ev.target instanceof Element ? ev.target : null;
    if (t === null) return;
    if (t.closest("#print") !== null) {
      onPrint(root as unknown as Parameters<typeof onPrint>[0], window);
      return;
    }
    if (t.closest("#copy-ask") !== null) {
      const lines = root.querySelector<HTMLElement>("#module-lines");
      void onCopy(lines, root.querySelector("#module-status"), navigator.clipboard, () => {
        if (lines === null) return;
        const range = document.createRange();
        range.selectNodeContents(lines);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      });
      return;
    }
    if (t.closest("#edit") !== null) {
      onEdit(els);
      return;
    }
    const a = t.closest("a[data-jump]");
    if (a === null) return;
    ev.preventDefault();
    root.toggleAttribute("data-keyboard", ev.detail === 0);
    jumpTo(root, (a.getAttribute("href") ?? "").slice(1));
  });
}