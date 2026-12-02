// P15 and the confirmation part of P5. See requirements.md (revision 3) and design.md, Check_Engine steps 2, 5, 6 and 10.
//
// Mapping:
//   P15 (R6.3, R8.1, R8.4, R12.3, R12.4): "P15: ..." tests below, on generated packs and on every pack from loadPacksForTests.
//   P5, confirmation part (R6.3): "P5 (confirmation part): ..." tests below.
import fc from "fast-check";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadPacksForTests } from "../../repo-check/registry.ts";
import { runPack } from "../../src/engine.ts";
import { inlineRunner } from "../../src/runner.ts";
import type { CheckResult, Report, ReviewReason, RulePack } from "../../src/types.ts";
import {
  arbAnswersFor,
  arbConfirmationCase,
  arbConfirmationFor,
  arbRealCase,
  askableOracle,
  frozenRealCase,
  mustValidate,
  runCase,
  type ConfirmationCase,
} from "../arbitraries.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const realPacks = (await loadPacksForTests(ROOT)).map(mustValidate);

const key = (r: ReviewReason): string => `${r.code}|${r.field ?? ""}`;

function expectP15(c: ConfirmationCase): void {
  const before: Report = runCase(c, c.others);
  const after: Report = runCase(c, { ...c.others, [c.field]: c.answer });
  if (c.answer === "dont_know") {
    expect(after).toEqual(before);
    return;
  }
  before.results.forEach((b, i) => {
    const a = after.results[i]!;
    const beforeKeys = new Set(b.reasons.map(key));
    const afterKeys = new Set(a.reasons.map(key));
    // Never adds a reason.
    for (const k of afterKeys) expect(beforeKeys.has(k), `added reason ${k} on ${b.checkId}`).toBe(true);
    // Never removes a reason that does not name F.
    for (const r of b.reasons) if (r.field !== c.field) expect(afterKeys.has(key(r)), `removed reason ${key(r)} on ${b.checkId}`).toBe(true);
    // Removes every reason that names F. A "yes" cannot support Not_Applicable, so a confirmation item for F keeps
    // "missing or invalid evidence" naming F; nothing else naming F may remain.
    const remaining = a.reasons.filter((r) => r.field === c.field);
    if (c.answer === "no") expect(remaining, `reasons naming ${c.field} remain on ${b.checkId}`).toEqual([]);
    else expect(remaining.every((r) => r.code === "missing_or_invalid_evidence"), `reasons naming ${c.field} remain on ${b.checkId}`).toBe(true);
  });
}

/** Not_Applicable carries an accepted passage, or a "no" for one of the Check's Confirmable_Scope_Fields. */
function expectNaEvidence(pack: RulePack, results: readonly CheckResult[]): void {
  results.forEach((r, i) => {
    if (r.verdict !== "not_applicable") return;
    const check = pack.checks[i]!;
    const confirmable = new Set(pack.fields.filter((f) => f.confirm !== undefined).map((f) => f.id as string));
    const passages = r.evidence.filter((e) => e.type === "passage").length;
    const nos = r.confirmations.filter((x) => x.answer === "no" && check.scopeFields.includes(x.field) && confirmable.has(x.field)).length;
    expect(passages + nos).toBeGreaterThan(0);
  });
}

const arbNoCase = arbConfirmationCase.filter((c) => c.answer === "no");

function expectNoRemovesNaReason(c: ConfirmationCase): void {
  const after = runCase(c, { ...c.others, [c.field]: "no" });
  c.pack.checks.forEach((check, i) => {
    const o = c.outcomes.get(check.id)!;
    if (!o.ok || o.proposal.verdict !== "not_applicable" || !o.proposal.evidence.some((e) => e.type === "confirmation" && e.field === c.field)) return;
    // Only well-formed proposals rest on F. A confirmation item for a Field the Check does not scope on, or any
    // other rule broken in design step 1, gives check_error, and step 10 lists confirmations only for read Fields.
    if (!check.scopeFields.includes(c.field)) return;
    if (after.results[i]!.reasons.some((r) => r.code === "check_error")) return;
    expect(after.results[i]!.reasons).not.toContainEqual({ code: "missing_or_invalid_evidence", field: c.field });
    expect(after.results[i]!.confirmations).toContainEqual(expect.objectContaining({ field: c.field, answer: "no" }));
  });
}

describe("P15: a confirmation removes only reasons that name its Field", () => {
  it("P15: on generated packs, a yes or no for an Askable_Field F removes every reason naming F, adds none and keeps the rest", () => {
    fc.assert(fc.property(arbConfirmationCase.filter((c) => c.answer !== "dont_know"), expectP15));
  });

  it("P15: an Answer of \"I don't know\" changes nothing", () => {
    fc.assert(fc.property(arbConfirmationCase.map((c) => ({ ...c, answer: "dont_know" as const })), expectP15));
  });

  it("P15: a \"no\" for F removes the missing or invalid evidence reason of a Not_Applicable proposal resting on F", () => {
    fc.assert(fc.property(arbNoCase, expectNoRemovesNaReason));
  });

  it("P15: kept counterexample (seed -515033385, path 60:0:0), a not_applicable proposal citing a Field its Check does not scope on is not covered", () => {
    // Shrunk counterexample from an earlier run, kept as an example test per the testing steering.
    fc.assert(fc.property(arbNoCase, expectNoRemovesNaReason), { seed: -515033385, path: "60:0:0" });
  });

  it("P15: the same holds for the frozen proposals of the real Checks of every registered pack", () => {
    // A pack with no Confirmable_Scope_Field has no Askable_Field, so no confirmation case exists for it
    // and P15 holds with nothing to check. The filter below would then never find a case and fast-check
    // would loop, so such packs are left out here. At least one registered pack has one.
    const withConfirm = realPacks.filter((p) => p.fields.some((f) => f.confirm !== undefined));
    expect(withConfirm.length).toBeGreaterThan(0);
    for (const pack of withConfirm) {
      const arb = arbRealCase(pack)
        .map(({ doc, extraction }) => frozenRealCase(pack, doc, extraction))
        .chain(arbConfirmationFor)
        .filter((x): x is ConfirmationCase => x !== null);
      fc.assert(fc.property(arb, expectP15));
    }
  });
});

describe("P5 (confirmation part): Not_Applicable rests on a passage or a no", () => {
  it("P5 (confirmation part): with Answers, every Not_Applicable on generated packs carries an accepted passage or a no for a Confirmable_Scope_Field of its Check", () => {
    fc.assert(
      fc.property(arbConfirmationCase, (c) => {
        expectNaEvidence(c.pack, runCase(c, { ...c.others, [c.field]: c.answer }).results);
      }),
    );
  });

  it("P5 (confirmation part): the same holds for the real Checks of every registered pack, with Answers", () => {
    for (const pack of realPacks) {
      const arb = arbRealCase(pack).chain(({ doc, extraction }) =>
        arbAnswersFor(askableOracle(pack, doc, extraction)).map((answers) => ({ doc, extraction, answers })),
      );
      fc.assert(
        fc.property(arb, ({ doc, extraction, answers }) => {
          const r = runPack(pack, doc, extraction, { mode: "person", answers, runner: inlineRunner() });
          expect(r.ok).toBe(true);
          if (r.ok) expectNaEvidence(pack, r.report.results);
        }),
      );
    }
  });
});
