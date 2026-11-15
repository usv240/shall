import { describe, expect, it } from "vitest";
import { buildCheckInput } from "../../src/engine.ts";
import type { CheckDecl, CheckId, Document, ExtractionResult, FieldId } from "../../src/types.ts";

describe("R3.5: a Check sees only the Fields it reads", () => {
  it("R3.5: Fields the Check does not read are not in its input", () => {
    const check = {
      id: "c" as CheckId,
      implements: ["l"],
      cites: [],
      reads: ["a" as FieldId, "c" as FieldId],
      scopeFields: [],
      canPropose: ["pass"],
      run: () => {
        throw new Error("unused");
      },
    } as unknown as CheckDecl;
    const doc: Document = { origin: "pasted_text", text: "x" };
    const extraction: ExtractionResult = { a: { status: "absent" }, b: { status: "unsure" }, c: { status: "absent" } };
    const input = buildCheckInput(check, doc, extraction, {});
    expect(Object.keys(input.fields).sort()).toEqual(["a", "c"]);
    expect(input.document).toEqual({ text: "x", origin: "pasted_text" });
  });

  it("R3.5: the input exposes text and origin only, not the OCR words", () => {
    const check = { id: "c", implements: ["l"], cites: [], reads: [], scopeFields: [], canPropose: ["pass"], run: () => ({}) } as unknown as CheckDecl;
    const input = buildCheckInput(check, { origin: "ocr", text: "a", words: [] }, {}, {});
    expect(Object.keys(input.document).sort()).toEqual(["origin", "text"]);
  });
});
