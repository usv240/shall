// R10.6: every registered Check runs in under CHECK_BUDGET_MS (200 ms) on a 200,000 character Document.
// The inline runner cannot stop a Check that never returns, so this budget keeps every Check far under
// the 2 second limit of R10.3 (design.md, "Check runner").
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadPacksForTests } from "../../repo-check/registry.ts";
import { buildCheckInput, runPack } from "../../src/engine.ts";
import { CHECK_BUDGET_MS, inlineRunner } from "../../src/runner.ts";
import { MAX_DOCUMENT_CHARS, type Document, type ExtractionResult, type ValidatedPack } from "../../src/types.ts";
import { mustValidate } from "../arbitraries.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const packs = (await loadPacksForTests(ROOT)).map(mustValidate);

const FILLER = ["the", "role", "works", "with", "a", "small", "team", "each", "day", "and", "reports", "to", "a", "manager"];

/** Exactly 200,000 characters: the pack's Absence_Search_Terms repeated between filler words. */
function budgetDocument(pack: ValidatedPack): Document {
  const terms = pack.fields.flatMap((f) => f.absenceSearchTerms);
  const parts: string[] = [];
  let length = 0;
  // The joined text is 1 shorter than `length` (no space after the last part), so loop until it reaches the
  // limit. Spec 07: with the New York terms the old condition stopped 1 character short.
  for (let i = 0; length - 1 < MAX_DOCUMENT_CHARS; i++) {
    const part = i % 3 === 0 ? terms[(i / 3) % terms.length]! : FILLER[i % FILLER.length]!;
    parts.push(part);
    length += part.length + 1;
  }
  return { origin: "pasted_text", text: parts.join(" ").slice(0, MAX_DOCUMENT_CHARS) };
}

function allFields(pack: ValidatedPack, status: "absent" | "unsure"): ExtractionResult {
  return Object.fromEntries(pack.fields.map((f) => [f.id, { status }]));
}

describe("R10.6: the 200 ms check budget", () => {
  it("R10.6: there is at least one registered pack, including the test pack", () => {
    expect(packs.map((p) => p.id)).toContain("test-ca-432-3");
  });

  for (const pack of packs) {
    const doc = budgetDocument(pack);

    it(`R10.6: the budget Document for ${pack.id} is 200,000 characters, holds every Absence_Search_Term and is accepted by the engine`, () => {
      expect(doc.text.length).toBe(MAX_DOCUMENT_CHARS);
      for (const term of pack.fields.flatMap((f) => f.absenceSearchTerms)) expect(doc.text).toContain(term);
      expect(runPack(pack, doc, allFields(pack, "absent"), { mode: "person" }).ok).toBe(true);
    });

    for (const status of ["absent", "unsure"] as const) {
      for (const check of pack.checks) {
        it(`R10.6: ${pack.id} check ${check.id} runs under ${CHECK_BUDGET_MS} ms with every Field ${status}`, () => {
          const extraction = allFields(pack, status);
          const outcome = inlineRunner().run(check, buildCheckInput(check, doc, extraction, {}));
          expect(outcome.ok, "the Check must return a proposal to be measured").toBe(true);
          expect(outcome.ms).toBeLessThan(CHECK_BUDGET_MS);
        });
      }
    }
  }
});
