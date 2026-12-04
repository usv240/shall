// Spec 03, the DOM binding's event handlers (R2.2, R2.3, R2.8), with small fake elements in Node.
import fc from "fast-check";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadShell } from "../../browser/check-run.ts";
import { markLanded, onCheck, onEdit, onInput, onPrint, onSample, revealSummary, toDom, type DomLike, type ShellElements } from "../../browser/dom.ts";
import { STATUS_CHECKING, STATUS_READY } from "../../browser/shell-text.ts";
import type { IsoDate } from "../../src/types.ts";
import { arbAppConfig } from "../arbitraries-shell.ts";

interface FakeNode { tag?: string; text?: string; attrs: Record<string, string>; children: FakeNode[] }
const fakeDoc: DomLike = {
  createElement: (tag: string) => {
    const n: FakeNode & { setAttribute(k: string, v: string): void; appendChild(c: FakeNode): void } = {
      tag, attrs: {}, children: [],
      setAttribute(k, v) { n.attrs[k] = v; },
      appendChild(c) { n.children.push(c); },
    };
    return n as never;
  },
  createTextNode: (text: string) => ({ text, attrs: {}, children: [] }) as never,
};
function elements(): ShellElements & { focused: number; shown: FakeNode[][]; revealed: number; docShown: unknown[][]; modes: string[]; pasteFocused: number } {
  const e = {
    focused: 0,
    revealed: 0,
    pasteFocused: 0,
    showResults: () => void e.revealed++,
    shown: [] as FakeNode[][],
    docShown: [] as unknown[][],
    modes: [] as string[],
    setMode: (m: "edit" | "read") => void e.modes.push(m),
    document: { replaceChildren: (...n: unknown[]) => void e.docShown.push(n) },
    paste: { value: "", focus: () => void e.pasteFocused++ },
    check: { focus: () => void e.focused++ },
    status: { textContent: "" as string | null },
    results: { replaceChildren: (...n: unknown[]) => void e.shown.push(n as FakeNode[]) },
    // Revision 5 (R50.1): the Checklist the results column shows when it holds no results.
    checklist: () => CHECKLIST,
  };
  return e;
}
const config = fc.sample(arbAppConfig, { numRuns: 1, seed: 9 })[0]!;
/** Stands for the Checklist node in the fakes. */
const CHECKLIST = { tag: "section", attrs: { class: "checklist" }, children: [] } as unknown as FakeNode;
const state = loadShell(config, "2026-12-01" as IsoDate);

describe("The DOM binding", () => {
  afterEach(() => vi.useRealTimers());
  it("R2.2: the sample button fills the box and moves focus to Check", () => {
    const e = elements();
    e.paste.value = "old text";
    onSample(e, config);
    expect(e.paste.value).toBe(config.sampleDocument);
    expect(e.focused).toBe(1);
    expect(e.shown.at(-1)).toEqual([CHECKLIST]);
  });
  it("R2.3: editing the box after a run clears the results", () => {
    vi.useFakeTimers();
    const e = elements();
    e.paste.value = config.sampleDocument;
    onCheck(e, state, fakeDoc);
    vi.runAllTimers();
    expect(e.shown.at(-1)!.length).toBe(1);
    onInput(e);
    expect(e.shown.at(-1)).toEqual([CHECKLIST]);
    expect(e.status.textContent).toBe("");
  });
  it("R2.8: the live region says Checking, then Results are ready", () => {
    vi.useFakeTimers();
    const e = elements();
    e.paste.value = config.sampleDocument;
    onCheck(e, state, fakeDoc);
    expect(e.status.textContent).toBe(STATUS_CHECKING);
    expect(e.shown).toEqual([]);
    vi.runAllTimers();
    expect(e.status.textContent).toBe(STATUS_READY);
    const empty = elements();
    onCheck(empty, state, fakeDoc);
    vi.runAllTimers();
    expect(empty.status.textContent).toBe("Paste the text of a document first.");
  });
  it("R2.6: toDom builds elements and text nodes, never HTML", () => {
    const n = toDom({ tag: "p", attrs: { class: "x" }, children: ["<b>not html</b>"] }, fakeDoc) as unknown as FakeNode;
    expect(n).toMatchObject({ tag: "p", attrs: { class: "x" }, children: [{ text: "<b>not html</b>" }] });
  });
});
describe("The DOM binding, revision 2", () => {
  afterEach(() => vi.useRealTimers());
  it("R24.2: after Check the page scrolls to the Summary_Line and moves focus to it", () => {
    vi.useFakeTimers();
    const e = elements();
    e.paste.value = config.sampleDocument;
    onCheck(e, state, fakeDoc);
    expect(e.revealed).toBe(0);
    vi.runAllTimers();
    expect(e.revealed).toBe(1);
    const empty = elements();
    onCheck(empty, state, fakeDoc);
    vi.runAllTimers();
    expect(empty.revealed).toBe(0);
  });
});
describe("The DOM binding, revision 3", () => {
  afterEach(() => vi.useRealTimers());
  it("R36.1: after Check with results the Document_View is filled and shown in place of the paste box", () => {
    vi.useFakeTimers();
    const e = elements();
    e.paste.value = config.sampleDocument;
    onCheck(e, state, fakeDoc);
    expect(e.modes).toEqual([]);
    vi.runAllTimers();
    expect(e.modes).toEqual(["read"]);
    expect(e.docShown.at(-1)!.length).toBe(1);
    const empty = elements();
    onCheck(empty, state, fakeDoc);
    vi.runAllTimers();
    expect(empty.modes).toEqual(["edit"]);
    expect(empty.docShown.at(-1)).toEqual([]);
  });
  it("R36.6: Edit the text brings back the paste box with the text kept, clears the results, and moves focus to it", () => {
    vi.useFakeTimers();
    const e = elements();
    e.paste.value = config.sampleDocument;
    onCheck(e, state, fakeDoc);
    vi.runAllTimers();
    onEdit(e);
    expect(e.paste.value).toBe(config.sampleDocument);
    expect(e.modes.at(-1)).toBe("edit");
    expect(e.shown.at(-1)).toEqual([CHECKLIST]);
    expect(e.docShown.at(-1)).toEqual([]);
    expect(e.status.textContent).toBe("");
    expect(e.pasteFocused).toBe(1);
  });
});
describe("The DOM binding, revision 5", () => {
  afterEach(() => vi.useRealTimers());
  it("R50.1: clearing the results brings back the checklist", () => {
    vi.useFakeTimers();
    const e = elements();
    e.paste.value = config.sampleDocument;
    onCheck(e, state, fakeDoc);
    vi.runAllTimers();
    expect(e.shown.at(-1)).not.toEqual([CHECKLIST]);
    for (const clear of [() => onEdit(e), () => onInput(e), () => onSample(e, config)]) {
      onCheck(e, state, fakeDoc);
      vi.runAllTimers();
      clear();
      expect(e.shown.at(-1)).toEqual([CHECKLIST]);
    }
  });
});
describe("The DOM binding, revision 5: focus", () => {
  it("R52.4: wide, the summary takes focus without scrolling; narrow, it scrolls into view first", () => {
    const calls: string[] = [];
    const summary = {
      focus: (o?: FocusOptions) => void calls.push(`focus ${o?.preventScroll === true ? "no-scroll" : "scroll"}`),
      scrollIntoView: (o?: ScrollIntoViewOptions) => void calls.push(`scroll ${o?.block ?? ""}`),
    };
    revealSummary(summary, true);
    expect(calls).toEqual(["focus no-scroll"]);
    calls.length = 0;
    revealSummary(summary, false);
    expect(calls).toEqual(["scroll start", "focus no-scroll"]);
  });
});

describe("The DOM binding, revision 5: print", () => {
  it("R49.3: print opens every details, prints and closes them again", () => {
    const d = [{ open: false }, { open: true }, { open: false }];
    const events: string[] = [];
    let after: (() => void) | undefined;
    const win = {
      print: () => void events.push(`print ${d.map((x) => x.open).join(",")}`),
      addEventListener: (type: string, f: () => void) => {
        events.push(`listen ${type}`);
        after = f;
      },
    };
    onPrint({ querySelectorAll: (s: string) => (events.push(`query ${s}`), d) }, win);
    expect(events).toEqual(["query #results details, #document details", "listen afterprint", "print true,true,true"]);
    after!();
    expect(d.map((x) => x.open)).toEqual([false, true, false]);
  });
});
describe("The DOM binding, revision 5: quiet status", () => {
  afterEach(() => vi.useRealTimers());
  it("R53.4: the live region hides only Checking and Results are ready", () => {
    vi.useFakeTimers();
    const quiet: boolean[] = [];
    const e = elements();
    const status = { textContent: "" as string | null, toggleAttribute: (name: string, on: boolean) => void (name === "data-quiet" && quiet.push(on)) };
    const els = { ...e, status };
    els.paste.value = config.sampleDocument;
    onCheck(els, state, fakeDoc);
    expect([status.textContent, quiet.at(-1)]).toEqual([STATUS_CHECKING, true]);
    vi.runAllTimers();
    expect([status.textContent, quiet.at(-1)]).toEqual([STATUS_READY, true]);
    els.paste.value = "  ";
    onCheck(els, state, fakeDoc);
    vi.runAllTimers();
    expect([status.textContent, quiet.at(-1)]).toEqual(["Paste the text of a document first.", false]);
  });
});
import { instantOpen } from "../../browser/toggletip.ts";
describe("The DOM binding, revision 5: motion", () => {
  afterEach(() => vi.useRealTimers());
  it("R56.5: a jump marks its target as landed for 400ms (spec 08 R15.1)", () => {
    vi.useFakeTimers();
    const attrs = new Map<string, string>();
    const target = { setAttribute: (k: string, v: string) => void attrs.set(k, v), removeAttribute: (k: string) => void attrs.delete(k) };
    markLanded(target);
    expect(attrs.has("data-landed")).toBe(true);
    vi.advanceTimersByTime(399);
    expect(attrs.has("data-landed")).toBe(true);
    vi.advanceTimersByTime(1);
    expect(attrs.has("data-landed")).toBe(false);
  });
  it("R56.3: a tip opened within 300ms of another closing opens at once", () => {
    expect(instantOpen(null, 1000)).toBe(false);
    expect(instantOpen(1000, 1200)).toBe(true);
    expect(instantOpen(1000, 1299)).toBe(true);
    expect(instantOpen(1000, 1300)).toBe(false);
  });
});
// Spec 08 R11.1, R11.2: the copy of the questions.
import { onCopy } from "../../browser/dom.ts";
import { COPIED, COPY_FALLBACK } from "../../browser/shell-text.ts";
describe("Spec 08: copying the questions", () => {
  it("R11.1: copies the text with the Clipboard API and says so", async () => {
    let got = "";
    const status = { textContent: "" as string | null };
    await onCopy({ innerText: " Q1\nQ2 " }, status, { writeText: async (t: string) => void (got = t) }, () => undefined);
    expect(got).toBe("Q1\nQ2");
    expect(status.textContent).toBe(COPIED);
  });
  it("R11.2: when copying fails or there is no clipboard, selects the text and says how to copy", async () => {
    for (const clip of [undefined, { writeText: () => Promise.reject(new Error("denied")) }]) {
      let selected = false;
      const status = { textContent: "" as string | null };
      await onCopy({ innerText: "Q1" }, status, clip, () => void (selected = true));
      expect(selected).toBe(true);
      expect(status.textContent).toBe(COPY_FALLBACK);
    }
  });
});
