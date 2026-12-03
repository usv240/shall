// The DOM binding of the Shell (spec 03 design, "DOM binding"; D14). The only Shell file that touches
// the browser DOM. It never parses HTML and never touches storage (help-dom.ts keeps the 2 flags through prefs.ts), cookies,
// the address bar, the console or the network.
import type { AppConfig } from "./app-config.ts";
import { loadShell, localIsoDate, runCheckRun, type ShellState } from "./check-run.ts";
import { renderDocument } from "./document-view.ts";
import { bindGuide, bindInfo, bindTheme, guideClosed } from "./help-dom.ts";
import { renderChecklist, renderPage, renderResults } from "./render.ts";
import { STATUS_CHECKING, STATUS_READY } from "./shell-text.ts";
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
    if (outcome.kind === "results") els.showResults();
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
  const focusable = target.tagName === "DETAILS" ? (target.querySelector<HTMLElement>("summary") ?? target) : target;
  focusable.focus({ preventScroll: true });
  focusable.scrollIntoView({ block: "center" });
  markLanded(target);
}

/** R56.5: the target of a jump shows its landing mark for 900ms. */
export function markLanded(target: { setAttribute(k: string, v: string): void; removeAttribute(k: string): void }, schedule: (f: () => void, ms: number) => unknown = setTimeout): void {
  target.setAttribute("data-landed", "");
  schedule(() => target.removeAttribute("data-landed"), 900);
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
      const summary = root.querySelector<HTMLElement>("#summary");
      if (summary !== null) revealSummary(summary, window.matchMedia("(min-width: 1024px)").matches);
    },
  };
  get("paste").addEventListener("input", () => onInput(els));
  get("sample").addEventListener("click", () => onSample(els, config));
  get("check").addEventListener("click", () => onCheck(els, state, document));
  root.addEventListener("click", (ev) => {
    const t = ev.target instanceof Element ? ev.target : null;
    if (t === null) return;
    if (t.closest("#print") !== null) {
      onPrint(root as unknown as Parameters<typeof onPrint>[0], window);
      return;
    }
    if (t.closest("#edit") !== null) {
      onEdit(els);
      return;
    }
    const a = t.closest("a[data-jump]");
    if (a === null) return;
    ev.preventDefault();
    jumpTo(root, (a.getAttribute("href") ?? "").slice(1));
  });
}