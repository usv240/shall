// The DOM binding of the Info_Buttons (spec 03 revision 4, R41.3 to R41.5, design "Info_Button"). Browser only.
// One set of listeners on the document drives the pure state of toggletip.ts. It never parses HTML and never
// touches the network, the console, cookies or the address bar. Its flags go through prefs.ts (D35).
import { readGuideClosed, readTheme, writeGuideClosed, writeTheme } from "./prefs.ts";
import { CLOSED_TIP, HOVER_DELAY_MS, instantOpen, nextTip, type TipEvent, type TipState } from "./toggletip.ts";

/** The space an open Info_Tip keeps from each side of the viewport, in CSS pixels (R41.5). */
const EDGE = 8;

/** Shifts an open tip sideways so that it stays inside the viewport. CSSOM, which the CSP allows. */
function place(tip: HTMLElement): void {
  tip.style.left = "0px";
  const vw = document.documentElement.clientWidth;
  const r = tip.getBoundingClientRect();
  let shift = 0;
  if (r.right > vw - EDGE) shift = vw - EDGE - r.right;
  if (r.left + shift < EDGE) shift = EDGE - r.left;
  tip.style.left = `${shift}px`;
}

export function bindInfo(doc: Document): void {
  let state: TipState = CLOSED_TIP;
  let lastClose: number | null = null;
  let next = 0;
  const ids = new WeakMap<Element, number>();
  const byId = new Map<number, HTMLButtonElement>();
  const idOf = (b: HTMLButtonElement): number => {
    let id = ids.get(b);
    if (id === undefined) {
      id = next++;
      ids.set(b, id);
      byId.set(id, b);
    }
    return id;
  };
  const tipOf = (b: HTMLButtonElement | undefined) => (b?.nextElementSibling instanceof HTMLElement ? b.nextElementSibling : null);
  const show = (s: TipState) => {
    if (s.open === state.open) {
      state = s;
      return;
    }
    const old = state.open === null ? null : tipOf(byId.get(state.open));
    if (old !== null) {
      old.removeAttribute("data-open");
      old.removeAttribute("data-instant");
      old.textContent = "";
      lastClose = performance.now();
    }
    state = s;
    const b = s.open === null ? undefined : byId.get(s.open);
    const tip = tipOf(b);
    if (b === undefined || tip === null) return;
    tip.textContent = b.getAttribute("data-info") ?? "";
    // R56.3: right after another tip closed, this one opens at once.
    if (instantOpen(lastClose, performance.now())) tip.setAttribute("data-instant", "");
    tip.setAttribute("data-open", "");
    place(tip);
  };
  const send = (e: TipEvent) => show(nextTip(state, e));
  const buttonIn = (t: EventTarget | null): HTMLButtonElement | null => {
    const box = t instanceof Element ? t.closest(".info") : null;
    return box === null ? null : box.querySelector<HTMLButtonElement>(".info-button");
  };

  // Spec 08 R8.2: a resting pointer opens a tip after 300 ms, or at once right after another tip closed or while one is open.
  let hoverTimer: ReturnType<typeof setTimeout> | null = null;
  const cancelHover = () => {
    if (hoverTimer !== null) clearTimeout(hoverTimer);
    hoverTimer = null;
  };
  doc.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const b = buttonIn(e.target);
    if (b === null) return;
    cancelHover();
    const id = idOf(b);
    if (state.open !== null || instantOpen(lastClose, performance.now())) return send({ kind: "hover", tip: id });
    hoverTimer = setTimeout(() => { hoverTimer = null; send({ kind: "hover", tip: id }); }, HOVER_DELAY_MS);
  });
  doc.addEventListener("pointerout", (e) => {
    if (e.pointerType !== "mouse") return;
    const from = buttonIn(e.target);
    if (from !== null && buttonIn(e.relatedTarget) !== from) {
      cancelHover();
      send({ kind: "leave", tip: idOf(from) });
    }
  });
  doc.addEventListener("focusin", (e) => {
    if (e.target instanceof HTMLButtonElement && e.target.classList.contains("info-button")) send({ kind: "focus", tip: idOf(e.target) });
  });
  doc.addEventListener("focusout", (e) => {
    if (e.target instanceof HTMLButtonElement && e.target.classList.contains("info-button")) send({ kind: "blur", tip: idOf(e.target) });
  });
  doc.addEventListener("click", (e) => {
    const b = e.target instanceof Element ? e.target.closest<HTMLButtonElement>(".info-button") : null;
    if (b === null) return;
    e.preventDefault();
    send({ kind: "press", tip: idOf(b) });
  });
  doc.addEventListener("keydown", (e) => {
    if (e.key === "Escape") send({ kind: "escape" });
  });
  doc.addEventListener("pointerdown", (e) => {
    if (buttonIn(e.target) === null) send({ kind: "outside" });
  });
  // A press on the tip's own text keeps focus on the button, so the tip stays open to be read.
  doc.addEventListener("mousedown", (e) => {
    if (e.target instanceof Element && e.target.closest(".info-tip") !== null) e.preventDefault();
  });
}


// ---------- The Guide (R42, D29, D30). Its flag is kept by prefs.ts. ----------

/** True once the Guide was closed in this tab. False when the browser refuses the storage. */
export const guideClosed = readGuideClosed;

/** The first main action after the Guide: the sample button on an App page, the first Panel link on the Root_Page. */
function nextControl(guide: Element): HTMLElement | null {
  const all = [...guide.ownerDocument.querySelectorAll<HTMLElement>("#sample, a.action")];
  return all.find((e) => (guide.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 && !guide.contains(e)) ?? null;
}

/**
 * On "Close the guide": keep the flag, put a status line for screen readers in place of the Guide, so its space
 * collapses and no box is left (bug fix, Dec 3, 2026), and move focus to the main action below it. The removal runs inside
 * the click, so the browser counts no layout shift.
 */
export function bindGuide(doc: Document): void {
  doc.addEventListener("click", (e) => {
    const t = e.target instanceof Element ? e.target.closest("#guide-close") : null;
    const guide = t === null ? null : doc.getElementById("guide");
    if (guide === null) return;
    writeGuideClosed();
    const next = nextControl(guide);
    const line = doc.createElement("p");
    line.id = "guide-status";
    line.setAttribute("role", "status");
    const text = guide.getAttribute("data-closed-text") ?? "";
    guide.replaceWith(line);
    next?.focus({ preventScroll: true });
    // The text goes in after the empty live region is in place, so screen readers announce it.
    setTimeout(() => { line.textContent = text; }, 50);
  });
}

// ---------- Night reading (R47, D34, D35). ----------

/** Spec 08 R8.3: the Theme_Toggle names the set a press switches to, so its state shows in its words. */
function syncTheme(doc: Document): void {
  const night = doc.documentElement.dataset.theme === "night";
  const t = doc.getElementById("theme-toggle");
  if (t === null) return;
  // The 2 labels travel on the button, so the Help_Script of the Root_Page imports no Shell text.
  const label = t.getAttribute(night ? "data-label-day" : "data-label-night");
  if (label !== null) t.textContent = label;
  t.setAttribute("data-night", String(night));
}

/** Binds the Theme_Toggle. A press switches the set at once and keeps the choice for the tab. */
export function bindTheme(doc: Document): void {
  if (readTheme()) doc.documentElement.dataset.theme = "night";
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", () => syncTheme(doc));
  else syncTheme(doc);
  doc.addEventListener("click", (e) => {
    if (!(e.target instanceof Element) || e.target.closest("#theme-toggle") === null) return;
    const night = doc.documentElement.dataset.theme !== "night";
    if (night) doc.documentElement.dataset.theme = "night";
    else delete doc.documentElement.dataset.theme;
    writeTheme(night);
    syncTheme(doc);
  });
}