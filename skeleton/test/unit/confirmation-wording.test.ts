// Person confirmations on the test pack's real Check: R5.5, R12.3 to R12.7.
import { describe, expect, it } from "vitest";
import { askableFields, buildCheckInput, runPack } from "../../src/engine.ts";
import { confirmationLine } from "../../src/reasons.ts";
import { inlineRunner } from "../../src/runner.ts";
import type { Answers, CheckResult, Document, ExtractionResult } from "../../src/types.ts";
import { mustValidate } from "../arbitraries.ts";
import { LOCATION, PAY, SIZE, caPayScaleTestPack } from "../fixtures/packs/ca-432-3-test/index.ts";

const pack = mustValidate(caPayScaleTestPack);
const check = pack.checks[0]!;
const sizeConfirm = pack.fields.find((f) => f.id === SIZE)!.confirm!;
const text = "Software engineer in Oakland, California. Apply by Friday.";
const doc: Document = { origin: "pasted_text", text };
const at = (s: string) => ({ start: text.indexOf(s), end: text.indexOf(s) + s.length, text: s });
const base: ExtractionResult = {
  [PAY]: { status: "absent" },
  [SIZE]: { status: "absent" },
  [LOCATION]: { status: "found", value: "Oakland, California", passage: at("Oakland, California") },
};

function run(e: ExtractionResult, answers?: Answers): CheckResult {
  const r = runPack(pack, doc, e, answers === undefined ? { mode: "person", runner: inlineRunner() } : { mode: "person", answers, runner: inlineRunner() });
  if (!r.ok) throw new Error(r.errors.map((x) => x.code).join());
  return r.report.results[0]!;
}

describe("R12.3: a Person_Confirmation replaces its Field", () => {
  it("R12.3: a yes or no for an Askable_Field reaches the Check as { status: \"confirmed\", answer }", () => {
    expect(buildCheckInput(check, doc, base, { [SIZE]: "yes" }).fields[SIZE]).toEqual({ status: "confirmed", answer: "yes" });
    expect(buildCheckInput(check, doc, base, { [SIZE]: "no" }).fields[SIZE]).toEqual({ status: "confirmed", answer: "no" });
  });

  it("R12.3: a confirmed Field leaves no reason naming it and adds none", () => {
    const r = run(base, { [SIZE]: "yes" });
    expect(r.reasons.filter((x) => x.field === SIZE)).toEqual([]);
    expect(r.verdict).toBe("possible_violation");
  });
});

describe("R5.5, R12.5: results say what the person confirmed", () => {
  it("R5.5, R12.5: a possible violation that relies on a yes lists the confirmation and says \"You confirmed: <statement>\"", () => {
    const r = run(base, { [SIZE]: "yes" });
    expect(r.confirmations).toEqual([{ field: SIZE, answer: "yes", statement: sizeConfirm.yesStatement }]);
    expect(r.confirmations.map(confirmationLine)).toEqual([`You confirmed: ${sizeConfirm.yesStatement}`]);
  });

  it("R12.5: the possible-violation verdict line says it rests on what the person confirmed", () => {
    expect(run(base, { [SIZE]: "yes" }).verdictLine).toBe("Possible violation, based on what you confirmed");
  });

  it("R12.5: a possible violation without any confirmation keeps the plain verdict line", () => {
    const stated: ExtractionResult = { ...base };
    const t = `${text} Staff of 40 employees.`;
    const d: Document = { origin: "pasted_text", text: t };
    const sizeAt = { start: t.indexOf("Staff of 40 employees"), end: t.indexOf("Staff of 40 employees") + 21, text: "Staff of 40 employees" };
    const r = runPack(pack, d, { ...stated, [SIZE]: { status: "found", value: 40, passage: sizeAt } }, { mode: "person", runner: inlineRunner() });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.report.results[0]!.verdict).toBe("possible_violation");
      expect(r.report.results[0]!.verdictLine).toBe("Possible violation");
      expect(r.report.results[0]!.confirmations).toEqual([]);
    }
  });

  it("R5.5: a review result for a Check that reads a confirmed Field still lists the confirmation", () => {
    const r = run({ ...base, [PAY]: { status: "unsure" } }, { [SIZE]: "yes" });
    expect(r.verdict).toBe("needs_human_review");
    expect(r.confirmations).toEqual([{ field: SIZE, answer: "yes", statement: sizeConfirm.yesStatement }]);
  });
});

describe("R12.6: Not_Applicable on a no is worded as what the person said", () => {
  it("R6.3, R12.6: a no to the size question gives not applicable, with the verdict line quoting the no statement", () => {
    const r = run(base, { [SIZE]: "no" });
    expect(r.verdict).toBe("not_applicable");
    expect(r.reasons).toEqual([]);
    expect(r.verdictLine).toBe(`Not applicable, because you said: ${sizeConfirm.noStatement}`);
    expect(r.confirmations).toEqual([{ field: SIZE, answer: "no", statement: sizeConfirm.noStatement }]);
    expect(r.confirmations.map(confirmationLine)).toEqual([`You confirmed: ${sizeConfirm.noStatement}`]);
  });

  it("R12.6: a not applicable on a document passage keeps the plain verdict line", () => {
    const t = "Software engineer in Austin, Texas.";
    const d: Document = { origin: "pasted_text", text: t };
    const r = runPack(pack, d, { ...base, [LOCATION]: { status: "found", value: "Austin, Texas", passage: { start: 21, end: 34, text: "Austin, Texas" } } }, { mode: "person", runner: inlineRunner() });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.report.results[0]!.verdict).toBe("not_applicable");
      expect(r.report.results[0]!.verdictLine).toBe("Not applicable");
    }
  });
});

describe("R12.4: \"I don't know\" is the same as no Answer", () => {
  it("R12.4: dont_know and no Answer give the same Report, with the scope reason naming the Field", () => {
    const none = run(base);
    const dontKnow = run(base, { [SIZE]: "dont_know" });
    expect(dontKnow).toEqual(none);
    expect(none.verdict).toBe("needs_human_review");
    expect(none.reasons).toContainEqual({ code: "scope_not_confirmed", field: SIZE });
    expect(none.confirmations).toEqual([]);
  });

  it("R12.4: dont_know leaves the Field as extracted in the Check input", () => {
    expect(buildCheckInput(check, doc, base, { [SIZE]: "dont_know" }).fields[SIZE]).toEqual({ status: "absent" });
  });
});

describe("R12.7: Scope_Questions only for Askable_Fields", () => {
  const ids = (e: ExtractionResult, d: Document = doc, mode: "person" | "headline_scan" = "person") => askableFields(pack, d, e, mode).map((f) => f.id);

  it("R12.7: an absent, unsure or badly sourced Confirmable_Scope_Field is askable", () => {
    expect(ids(base)).toEqual([SIZE]);
    expect(ids({ ...base, [SIZE]: { status: "unsure" } })).toEqual([SIZE]);
    expect(ids({ ...base, [SIZE]: { status: "found", value: 40, passage: { start: 0, end: 8, text: "Staff of" } } })).toEqual([SIZE]);
  });

  it("R12.7: a Field the Document states with an accepted passage is not askable, and a Field with no question never is", () => {
    const t = `${text} Staff of 40 employees.`;
    const d: Document = { origin: "pasted_text", text: t };
    const sizeAt = { start: t.indexOf("Staff of 40 employees"), end: t.indexOf("Staff of 40 employees") + 21, text: "Staff of 40 employees" };
    expect(ids({ ...base, [SIZE]: { status: "found", value: 40, passage: sizeAt } }, d)).toEqual([]);
    expect(ids({ ...base, [LOCATION]: { status: "absent" } })).not.toContain(LOCATION);
  });

  it("R12.7: a Headline_Scan offers no Scope_Question", () => {
    expect(ids(base, doc, "headline_scan")).toEqual([]);
    expect(ids({ ...base, [SIZE]: { status: "unsure" } }, doc, "headline_scan")).toEqual([]);
  });

  it("R12.7: each offered Field carries its Scope_Question", () => {
    expect(askableFields(pack, doc, base, "person").map((f) => f.confirm?.question)).toEqual([sizeConfirm.question]);
  });
});
