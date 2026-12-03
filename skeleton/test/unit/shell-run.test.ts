// Spec 03, the Check_Run (Requirement 3), on generated App_Configs.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { loadShell, localIsoDate, runCheckRun } from "../../browser/check-run.ts";
import { EMPTY_PASTE, LOAD_FAILED, PACK_INPUT_ERROR } from "../../browser/shell-text.ts";
import { runPack, type RunOptions } from "../../src/engine.ts";
import { intakeError } from "../../src/intake/intake-errors.ts";
import { MAX_DOCUMENT_CHARS, type Document, type IsoDate } from "../../src/types.ts";
import { arbAppConfig } from "../arbitraries-shell.ts";

const config = fc.sample(arbAppConfig.filter((c) => c.packs.length === 2), { numRuns: 1, seed: 11 })[0]!;
const TODAY = "2026-12-01" as IsoDate;
const ready = loadShell(config, TODAY);

describe("Check_Run", () => {
  it("R3.1: packs are validated with the local calendar date", () => {
    expect(localIsoDate(new Date(2026, 10, 30, 23, 59, 59))).toBe("2026-11-30");
    expect(localIsoDate(new Date(2026, 0, 1, 0, 0, 1))).toBe("2026-01-01");
    expect(localIsoDate(new Date(2026, 11, 1, 12))).toBe("2026-12-01");
    expect(ready.kind).toBe("ready");
  });
  it("R3.2: a failed validation gives load_failed and the load message", () => {
    const failed = loadShell(config, "2026-11-14" as IsoDate);
    expect(failed).toEqual({ kind: "load_failed" });
    expect(runCheckRun(failed, "some text")).toEqual({ kind: "message", text: LOAD_FAILED });
  });
  it("R3.3: the Text_Document is the paste unchanged, with CRLF, NBSP and BOM kept", () => {
    const docs: Document[] = [];
    const spy = (pack: Parameters<typeof runPack>[0], doc: Document, ex: Parameters<typeof runPack>[2], opts: RunOptions) => {
      docs.push(doc);
      return runPack(pack, doc, ex, opts);
    };
    const text = "\uFEFF  a\r\nb\u00A0c  \r\n";
    runCheckRun(ready, text, { runPack: spy });
    expect(docs).toHaveLength(2);
    for (const d of docs) expect(d).toEqual({ origin: "pasted_text", text });
  });
  it("R3.4: a paste of only whitespace shows the empty message and runs no Check", () => {
    let calls = 0;
    const spy: typeof runPack = (...a) => (calls++, runPack(...a));
    for (const t of ["", " ", "\n\t", "\u00A0\u3000", "\uFEFF"]) expect(runCheckRun(ready, t, { runPack: spy }), JSON.stringify(t)).toEqual({ kind: "message", text: EMPTY_PASTE });
    expect(calls).toBe(0);
    expect(runCheckRun(ready, "\u0085", { runPack: spy }).kind).toBe("results");
  });
  it("R3.5: a paste over the limit shows the document_too_long message", () => {
    expect(runCheckRun(ready, "a".repeat(MAX_DOCUMENT_CHARS + 1))).toEqual({ kind: "message", text: intakeError("document_too_long").message });
    expect(runCheckRun(ready, "a".repeat(MAX_DOCUMENT_CHARS)).kind).toBe("results");
  });
  it("R3.6: each pack runs once in person mode with no answers", () => {
    const seen: { id: string; opts: RunOptions }[] = [];
    const spy: typeof runPack = (pack, doc, ex, opts) => (seen.push({ id: pack.id, opts }), runPack(pack, doc, ex, opts));
    runCheckRun(ready, "Some text", { runPack: spy });
    expect(seen.map((s) => s.id)).toEqual(config.packs.map((p) => p.pack.id));
    for (const s of seen) expect(s.opts).toEqual({ mode: "person" });
  });
  it("R3.7: a pack with input errors shows the pack message and no cards", () => {
    const first = config.packs[0].pack.id;
    const spy: typeof runPack = (pack, doc, ex, opts) => (pack.id === first ? { ok: false, errors: [{ code: "field_status_missing", message: "x" }] } : runPack(pack, doc, ex, opts));
    const out = runCheckRun(ready, "Some text", { runPack: spy });
    expect(out.kind).toBe("results");
    if (out.kind !== "results") return;
    // Changed in revision 5 (R52.2): a section with an error comes last.
    expect(out.screen.sections.map((s) => s.packId)).toEqual([config.packs[1]!.pack.id, first]);
    expect(out.screen.sections[1]).toMatchObject({ error: PACK_INPUT_ERROR, cards: [] });
    expect(out.screen.sections[0]!.error).toBeNull();
    expect(out.screen.sections[0]!.cards.length).toBeGreaterThan(0);
  });
  it("R3.8: the same paste gives the same screen", () => {
    expect(runCheckRun(ready, config.sampleDocument)).toEqual(runCheckRun(ready, String(config.sampleDocument)));
  });
});