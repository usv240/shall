// The DOM binding of the Shell (spec 03 design, "DOM binding"; D14). The only Shell file that touches
// the browser DOM. It never parses HTML and never touches storage, cookies, the address bar, the console or the network.
import type { AppConfig } from "./app-config.ts";
import { loadShell, localIsoDate, runCheckRun, type ShellState } from "./check-run.ts";
import { renderPage, renderResults } from "./render.ts";
import { STATUS_CHECKING, STATUS_READY } from "./shell-text.ts";
import type { ViewChild } from "./view.ts";

/** The part of a Document that toDom uses: create elements and text nodes only. */
export interface DomLike {
  createElement(tag: string): { setAttribute(name: string, value: string): void; appendChild(child: never): unknown };
  createTextNode(text: string): unknown;
}

/** The elements the handlers change. Tests pass small fakes. */
export interface ShellElements {
  readonly paste: { value: string };
  readonly check: { focus(): void };
  readonly status: { textContent: string | null };
  readonly results: { replaceChildren(...nodes: never[]): void };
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
  els.results.replaceChildren();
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

/** R2.8: "Checking" first, then the results in the next task so the first text is announced. */
export function onCheck(els: ShellElements, state: ShellState, doc: DomLike, schedule: (f: () => void, ms: number) => unknown = setTimeout): void {
  els.status.textContent = STATUS_CHECKING;
  schedule(() => {
    const outcome = runCheckRun(state, els.paste.value);
    els.results.replaceChildren(toDom(renderResults(outcome), doc) as never);
    els.status.textContent = outcome.kind === "results" ? STATUS_READY : outcome.text;
    if (outcome.kind === "results") els.showResults();
  }, 0);
}

export function mountShell(config: AppConfig, root: HTMLElement): void {
  const state = loadShell(config, localIsoDate(new Date()));
  root.replaceChildren(toDom(renderPage(config, state), document) as Node);
  document.documentElement.style.setProperty("--accent", config.accentColour);
  const get = <T extends HTMLElement>(id: string) => root.querySelector<T>(`#${id}`)!;
  const els: ShellElements = {
    paste: get<HTMLTextAreaElement>("paste"),
    check: get<HTMLButtonElement>("check"),
    status: get("status"),
    results: get("results") as unknown as ShellElements["results"],
    showResults: () => {
      const summary = root.querySelector<HTMLElement>("#summary");
      if (summary === null) return;
      summary.scrollIntoView({ block: "start" });
      summary.focus();
    },
  };
  get("paste").addEventListener("input", () => onInput(els));
  get("sample").addEventListener("click", () => onSample(els, config));
  get("check").addEventListener("click", () => onCheck(els, state, document));
}