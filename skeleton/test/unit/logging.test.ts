// R10.5: the Check_Engine logs counts, timings and fixed names only. No Document text, OCR_Words,
// Field values, Evidence_Passages or Answers reach the logger (steering legal.md, "Privacy").
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadPacksForTests } from "../../repo-check/registry.ts";
import { runPack, type CountLogger } from "../../src/engine.ts";
import type { Answers, CheckDecl, Document, ExtractionResult, FieldId, Span, ValidatedPack } from "../../src/types.ts";
import { mustValidate, ocrDoc } from "../arbitraries.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const pack = (await loadPacksForTests(ROOT)).map(mustValidate).find((p) => p.id === "test-ca-432-3")!;

type LogEvent = Parameters<CountLogger["log"]>[0];

// Distinctive strings, one per kind of private data.
const DOC_TEXT = "Zqxdoctextsentinel";
const OCR_WORD = "Zqxocrwordsentinel";
const PASSAGE = "Zqxpassagesentinel";
const PAY_VALUE = "Zqxpayvaluesentinel";
const LOCATION_VALUE = "Zqxlocationvaluesentinel";
const THROWN = "Zqxthrownsentinel";
const SENTINELS = [DOC_TEXT, OCR_WORD, PASSAGE, PAY_VALUE, LOCATION_VALUE, THROWN];
const ANSWER_WORDS = ["yes", "no", "dont_know"];
const VERDICT_KEYS = ["needs_human_review", "not_applicable", "pass", "possible_violation"];

const PAY = "pay_scale" as FieldId;
const SIZE = "employer_size" as FieldId;
const LOCATION = "work_location" as FieldId;

/** An OCR Document whose every word is a sentinel or ordinary text, with one low-confidence word. */
const words = ["Job", DOC_TEXT, "pay", PASSAGE, "$50", "located", "California", OCR_WORD];
const doc = ocrDoc(words, [99, 99, 99, 99, 99, 99, 99, 40]);
const spanOf = (w: string): Span => {
  const start = doc.text.indexOf(w);
  return { start, end: start + w.length, text: w };
};

const extraction: ExtractionResult = {
  [PAY]: { status: "found", value: { min: PAY_VALUE, max: PAY_VALUE }, passage: spanOf(`${PASSAGE} $50`) },
  [SIZE]: { status: "unsure" },
  [LOCATION]: { status: "found", value: `California ${LOCATION_VALUE}`, passage: spanOf("California") },
};

function capture(): { logger: CountLogger; events: LogEvent[] } {
  const events: LogEvent[] = [];
  return { logger: { log: (e) => events.push(structuredClone(e)) }, events };
}

let consoleCalls: unknown[][] = [];
beforeEach(() => {
  consoleCalls = [];
  for (const m of ["log", "info", "warn", "error", "debug", "trace"] as const) {
    vi.spyOn(console, m).mockImplementation((...args: unknown[]) => {
      consoleCalls.push(args);
    });
  }
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** The design shape: { name: EngineEvent; checks: number; verdicts: Record<Verdict, number>; ms: number }. */
function expectCountsOnly(e: LogEvent): void {
  expect(Object.keys(e).sort()).toEqual(["checks", "ms", "name", "verdicts"]);
  expect(typeof e.name).toBe("string");
  expect(e.name).toMatch(/^[a-z][a-z_]*$/);
  expect(ANSWER_WORDS).not.toContain(e.name);
  expect(Number.isInteger(e.checks) && e.checks >= 0).toBe(true);
  expect(Object.keys(e.verdicts).sort()).toEqual(VERDICT_KEYS);
  for (const n of Object.values(e.verdicts)) expect(Number.isInteger(n) && n >= 0).toBe(true);
  expect(Object.values(e.verdicts).reduce((a, b) => a + b, 0)).toBe(e.checks);
  expect(Number.isFinite(e.ms) && e.ms >= 0).toBe(true);
}

function expectNoPrivateData(events: readonly LogEvent[]): void {
  const logged = JSON.stringify(events) + JSON.stringify(consoleCalls.map((args) => args.map(String)));
  for (const s of SENTINELS) expect(logged, s).not.toContain(s);
  for (const e of events) expectCountsOnly(e);
}

function run(p: ValidatedPack, d: Document, x: ExtractionResult, answers: Answers, logger: CountLogger) {
  return runPack(p, d, x, { mode: "person", answers, logger });
}

describe("R10.5: the logger receives counts only", () => {
  it("R10.5: a run with Document text, OCR words, Field values, a passage and an Answer logs counts and timings, with none of them", () => {
    for (const answer of ["yes", "no", "dont_know"] as const) {
      const { logger, events } = capture();
      const r = run(pack, doc, extraction, { [SIZE]: answer }, logger);
      expect(r.ok).toBe(true);
      expect(events.length, `answer ${answer}`).toBeGreaterThan(0);
      expect(events.some((e) => e.checks === pack.checks.length)).toBe(true);
      expectNoPrivateData(events);
    }
  });

  it("R10.5: the logged verdict counts match the Report", () => {
    const { logger, events } = capture();
    const r = run(pack, doc, extraction, { [SIZE]: "no" }, logger);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const counts = Object.fromEntries(VERDICT_KEYS.map((v) => [v, r.report.results.filter((x) => x.verdict === v).length]));
    expect(events.some((e) => e.checks === r.report.results.length && JSON.stringify(Object.fromEntries(VERDICT_KEYS.map((v) => [v, e.verdicts[v as keyof typeof e.verdicts]]))) === JSON.stringify(counts))).toBe(true);
    expectNoPrivateData(events);
  });

  it("R10.5: a Check that throws an error holding Document text does not pass that text to the logger", () => {
    const leaky: CheckDecl = {
      ...pack.checks[0]!,
      run: (input) => {
        throw new Error(`${THROWN} ${input.document.text}`);
      },
    };
    const leakyPack = mustValidate({ ...pack, checks: [leaky] });
    const { logger, events } = capture();
    const r = run(leakyPack, doc, extraction, {}, logger);
    expect(r.ok).toBe(true);
    expect(events.length).toBeGreaterThan(0);
    expectNoPrivateData(events);
  });

  it("R10.5: a run rejected for its input logs no private data", () => {
    const tooLong: Document = { origin: "pasted_text", text: `${DOC_TEXT} `.repeat(20_000) };
    const { logger, events } = capture();
    const r = run(pack, tooLong, extraction, { [SIZE]: "yes" }, logger);
    expect(r.ok).toBe(false);
    expectNoPrivateData(events);
  });
});
