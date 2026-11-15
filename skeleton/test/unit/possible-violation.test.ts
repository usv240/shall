// R6.4 and R7 on the test pack's real Check: a possible violation only with every proof in place.
import { describe, expect, it } from "vitest";
import { runPack } from "../../src/engine.ts";
import { inlineRunner } from "../../src/runner.ts";
import type { Document, ExtractionResult } from "../../src/types.ts";
import { mustValidate } from "../arbitraries.ts";
import { C3, LOCATION, M1, PAY, SIZE, caPayScaleTestPack } from "../fixtures/packs/ca-432-3-test/index.ts";

const pack = mustValidate(caPayScaleTestPack);
const text = "Software engineer in Oakland, California. Staff of 40 employees. Apply by Friday.";
const doc: Document = { origin: "pasted_text", text };
const at = (s: string) => ({ start: text.indexOf(s), end: text.indexOf(s) + s.length, text: s });
const stated: ExtractionResult = {
  [PAY]: { status: "absent" },
  [SIZE]: { status: "found", value: 40, passage: at("Staff of 40 employees") },
  [LOCATION]: { status: "found", value: "Oakland, California", passage: at("Oakland, California") },
};
const one = (d: Document, e: ExtractionResult) => {
  const r = runPack(pack, d, e, { mode: "person", runner: inlineRunner() });
  if (!r.ok) throw new Error(r.errors.map((x) => x.code).join());
  return r.report.results[0]!;
};

describe("R6.4: Possible_Violation only when Requirement 7 is met", () => {
  it("R6.4, R7.1, R7.5: no pay scale in a California posting by a 40-person employer is a possible violation with its clauses and absence", () => {
    const r = one(doc, stated);
    expect(r.verdict).toBe("possible_violation");
    expect(r.verdictLine).toBe("Possible violation");
    expect(r.clauses.map((c) => c.id)).toEqual([C3, M1]);
    expect(r.clauses[0]).toEqual(pack.clauses.find((c) => c.id === C3));
    expect(r.evidence).toEqual([{ type: "absence", field: PAY, fieldDescription: pack.fields.find((f) => f.id === PAY)!.description }]);
  });

  it("R7.6: a salary term in the posting contradicts the absence", () => {
    const t = `${text} Salary depends on experience.`;
    const r = one({ origin: "pasted_text", text: t }, stated);
    expect(r.verdict).toBe("needs_human_review");
    expect(r.reasons).toContainEqual({ code: "absence_contradicted", field: PAY });
  });

  it("R8.4: without the employer's size, the result is review with the scope reason naming the Field", () => {
    const r = one(doc, { ...stated, [SIZE]: { status: "absent" } });
    expect(r.verdict).toBe("needs_human_review");
    expect(r.reasons).toEqual([{ code: "scope_not_confirmed", field: SIZE }]);
  });

  it("R8.1: an unsure pay scale is review with the unsure reason naming the Field", () => {
    const r = one(doc, { ...stated, [PAY]: { status: "unsure" } });
    expect(r.verdict).toBe("needs_human_review");
    expect(r.reasons).toContainEqual({ code: "unsure_field", field: PAY });
  });

  it("R6.3: a posting placed outside California is not applicable, on the location passage", () => {
    const t = "Software engineer in Austin, Texas. Staff of 40 employees.";
    const pos = (s: string) => ({ start: t.indexOf(s), end: t.indexOf(s) + s.length, text: s });
    const r = one({ origin: "pasted_text", text: t }, {
      [PAY]: { status: "absent" },
      [SIZE]: { status: "found", value: 40, passage: pos("Staff of 40 employees") },
      [LOCATION]: { status: "found", value: "Austin, Texas", passage: pos("Austin, Texas") },
    });
    expect(r.verdict).toBe("not_applicable");
    expect(r.evidence).toHaveLength(1);
  });
});
