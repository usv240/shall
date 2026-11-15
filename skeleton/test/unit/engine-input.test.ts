import { describe, expect, it, vi } from "vitest";
import { checkInputs, runPack } from "../../src/engine.ts";
import type { Answers, Document, ExtractionResult, FieldStatus, ValidatedPack } from "../../src/types.ts";
import { MAX_DOCUMENT_CHARS } from "../../src/types.ts";
import { validatePack } from "../../src/validator.ts";
import { TODAY, ocrDoc } from "../arbitraries.ts";
import { LOCATION, PAY, SIZE, caPayScaleTestPack } from "../fixtures/packs/ca-432-3-test/index.ts";

function validated(): ValidatedPack {
  const r = validatePack(caPayScaleTestPack, TODAY);
  if (!r.ok) throw new Error("test pack must validate");
  return r.pack;
}
const pack = validated();
const doc: Document = { origin: "pasted_text", text: "Software engineer in Oakland, California. Staff of 40 employees." };
const sizePassage = { start: doc.text.indexOf("Staff"), end: doc.text.length - 1, text: "Staff of 40 employees" };
const allAbsent: ExtractionResult = { [PAY]: { status: "absent" }, [SIZE]: { status: "absent" }, [LOCATION]: { status: "absent" } };
const codes = (d: Document, e: ExtractionResult, answers?: Answers, mode: "person" | "headline_scan" = "person") =>
  checkInputs(pack, d, e, answers === undefined ? { mode } : { mode, answers }).map((x) => x.code);

describe("Check_Engine input checks", () => {
  it("valid inputs give no errors", () => {
    expect(codes(doc, allAbsent)).toEqual([]);
    expect(codes(doc, allAbsent, { [SIZE]: "yes" })).toEqual([]);
  });

  it("R3.6: a Document over 200,000 characters is an input error; exactly 200,000 is accepted", () => {
    expect(codes({ origin: "html", text: "a".repeat(MAX_DOCUMENT_CHARS) }, allAbsent)).toEqual([]);
    expect(codes({ origin: "html", text: "a".repeat(MAX_DOCUMENT_CHARS + 1) }, allAbsent)).toEqual(["document_too_long"]);
  });

  it("R3.3: every declared Field needs exactly one valid status", () => {
    const { [PAY]: _drop, ...missing } = allAbsent;
    expect(codes(doc, missing)).toEqual(["field_status_missing"]);
    expect(codes(doc, { ...allAbsent, extra: { status: "absent" } })).toEqual(["field_status_extra"]);
    expect(codes(doc, { ...allAbsent, [PAY]: { status: "maybe" } as unknown as FieldStatus })).toEqual(["field_status_malformed"]);
    expect(codes(doc, { ...allAbsent, [PAY]: null as unknown as FieldStatus })).toEqual(["field_status_malformed"]);
  });

  it("R3.4: a found Field without a value or passage is not an input error (the engine treats it as unsure)", () => {
    expect(codes(doc, { ...allAbsent, [PAY]: { status: "found" } as unknown as FieldStatus })).toEqual([]);
  });

  it("R3.1: OCR words must be in order, not overlap, and lie inside the text", () => {
    const good = ocrDoc(["Pay", "range"], [99, 99]);
    expect(codes(good, allAbsent)).toEqual([]);
    const [a, b] = good.words;
    expect(codes({ ...good, words: [b!, a!] }, allAbsent)).toEqual(["ocr_words_invalid"]);
    expect(codes({ ...good, words: [a!, { ...b!, start: 2 }] }, allAbsent)).toEqual(["ocr_words_invalid"]);
    expect(codes({ ...good, words: [a!, { ...b!, end: 99 }] }, allAbsent)).toEqual(["ocr_words_invalid"]);
    expect(codes({ ...good, words: [{ ...a!, confidence: 101 }, b!] }, allAbsent)).toEqual(["ocr_words_invalid"]);
  });

  it("R3.1: non-whitespace text outside every OCR word is an input error", () => {
    const good = ocrDoc(["Pay", "range"], [99, 99]);
    expect(codes({ ...good, text: `${good.text} extra` }, allAbsent)).toEqual(["text_outside_words"]);
    expect(codes({ ...good, text: `${good.text} \n ` }, allAbsent)).toEqual([]);
  });

  it("R12.2: an Answer is accepted only for a Confirmable_Scope_Field, with yes, no or don't know", () => {
    expect(codes(doc, allAbsent, { [PAY]: "yes" })).toEqual(["answer_not_confirmable"]);
    expect(codes(doc, allAbsent, { [LOCATION]: "no" })).toEqual(["answer_not_confirmable"]);
    expect(codes(doc, allAbsent, { nope: "yes" })).toEqual(["answer_not_confirmable"]);
    expect(codes(doc, allAbsent, { [SIZE]: "maybe" as never })).toEqual(["answer_malformed"]);
    expect(codes(doc, allAbsent, { [SIZE]: "dont_know" })).toEqual([]);
  });

  it("R12.2: a yes or no for a Field the Document states with an accepted passage is an input error", () => {
    const stated: ExtractionResult = { ...allAbsent, [SIZE]: { status: "found", value: 40, passage: sizePassage } };
    expect(codes(doc, stated, { [SIZE]: "yes" })).toEqual(["answer_for_documented_field"]);
    expect(codes(doc, stated, { [SIZE]: "no" })).toEqual(["answer_for_documented_field"]);
    expect(codes(doc, stated, { [SIZE]: "dont_know" })).toEqual([]);
    const badPassage: ExtractionResult = { ...allAbsent, [SIZE]: { status: "found", value: 40, passage: { ...sizePassage, text: "Staff of 400 employees" } } };
    expect(codes(doc, badPassage, { [SIZE]: "yes" })).toEqual([]);
    expect(codes(doc, { ...allAbsent, [SIZE]: { status: "unsure" } }, { [SIZE]: "no" })).toEqual([]);
  });

  it("R10.7: any Answer in a Headline_Scan is an input error", () => {
    expect(codes(doc, allAbsent, { [SIZE]: "yes" }, "headline_scan")).toEqual(["answers_in_headline_scan"]);
    expect(codes(doc, allAbsent, { [SIZE]: "dont_know" }, "headline_scan")).toEqual(["answers_in_headline_scan"]);
    expect(codes(doc, allAbsent, {}, "headline_scan")).toEqual([]);
  });

  it("errors name codes and ids only, never Document text or Field values", () => {
    const secret = "SECRET-POSTING-TEXT";
    const errors = checkInputs(pack, { origin: "html", text: `${secret} `.repeat(20_000) }, { ...allAbsent, [PAY]: { status: "maybe" } as unknown as FieldStatus }, { mode: "person" });
    expect(errors.length).toBeGreaterThan(0);
    expect(JSON.stringify(errors)).not.toContain(secret);
  });

  it("runPack returns the input errors and runs no Check", () => {
    const spy = vi.fn(caPayScaleTestPack.checks[0]!.run);
    const spied = { ...pack, checks: [{ ...pack.checks[0]!, run: spy }] } as ValidatedPack;
    const r = runPack(spied, { origin: "html", text: "a".repeat(MAX_DOCUMENT_CHARS + 1) }, allAbsent, { mode: "person" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.map((e) => e.code)).toEqual(["document_too_long"]);
    expect(spy).not.toHaveBeenCalled();
  });
});
