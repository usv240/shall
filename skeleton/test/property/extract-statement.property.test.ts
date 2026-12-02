// Spec 03 P9: a Quote_Form makes its statement found, and its absence makes it absent.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { extractFields } from "../../src/extract/extract.ts";
import { verbatimEqual } from "../../src/normalize.ts";
import { arbFillerLine, arbPackText, arbShippedOrPlanned } from "../arbitraries-shell.ts";

const expands = (s: string) => [...s].some((c) => c.normalize("NFKC").length > 1);

describe("P9", () => {
  it("P9: a Quote_Form makes its statement found, and its absence makes it absent", async () => {
    const arb = (await arbShippedOrPlanned()).filter((s) => Object.values(s.plan.rules).some((r) => r.kind === "statement"));
    fc.assert(
      fc.property(
        arb.chain((s) => fc.tuple(fc.constant(s), arbPackText(s), fc.nat(), fc.nat(), fc.array(arbFillerLine, { maxLength: 20 }))),
        ([s, text, pickField, pickForm, filler]) => {
          fc.pre(!expands(text));
          const stmts = s.pack.fields.filter((f) => s.plan.rules[f.id]!.kind === "statement");
          const f = stmts[pickField % stmts.length]!;
          const rule = s.plan.rules[f.id]!;
          if (rule.kind !== "statement") return;
          const form = rule.quoteForms[pickForm % rule.quoteForms.length]!;
          const withForm = `${text}\n${form}`;
          const r = extractFields({ origin: "pasted_text", text: withForm }, s.pack, s.plan)[f.id]!;
          expect(r.status).toBe("found");
          if (r.status === "found") expect(rule.quoteForms.some((q) => verbatimEqual(r.passage.text, q))).toBe(true);
          const plain = extractFields({ origin: "pasted_text", text: filler.join("\n") }, s.pack, s.plan)[f.id]!;
          expect(plain.status).toBe("absent");
        },
      ),
    );
  });
});