// P12. Deterministic, total and plain (R10.2, R10.3, R10.4).
// The scripted-runner part of the Check error rule is also in engine-report.property.test.ts. Here the
// Check error part runs through the real inline runner with an injected clock, so no real time passes.
import fc from "fast-check";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadPacksForTests } from "../../repo-check/registry.ts";
import { runPack } from "../../src/engine.ts";
import { CHECK_ERROR_TEXT, REASON_TEXT, VERDICT_LINE, VERDICT_LINE_CONFIRMED, confirmationLine } from "../../src/reasons.ts";
import { CHECK_TIME_LIMIT_MS, inlineRunner, type RunOutcome } from "../../src/runner.ts";
import type { Answer, CheckDecl, CheckProposal, Document, ExtractionResult, Report, RulePack, ValidatedPack } from "../../src/types.ts";
import {
  arbAnswersFor,
  arbEngineCase,
  arbExtractionFor,
  arbOutcomeFor,
  arbProposalFor,
  arbRealCase,
  arbValidPack,
  arbWord,
  askableOracle,
  mustValidate,
  ocrDoc,
  proposalIsValid,
  scriptedRunner,
} from "../arbitraries.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const realPacks = (await loadPacksForTests(ROOT)).map(mustValidate);

// ---------- Helpers ----------

function ok(r: ReturnType<typeof runPack>): Report {
  if (!r.ok) throw new Error(`unexpected input errors: ${r.errors.map((e) => e.code).join(", ")}`);
  return r.report;
}

/** Independent oracle for R10.4: case-insensitive, with Unicode hyphens read as "-". */
const FORBIDDEN = ["illegal", "unlawful", "violates", "breaks the law", "non-compliant"];
function hasForbidden(text: string): boolean {
  const t = text.normalize("NFKC").toLowerCase().replace(/[\u2010\u2011\u2013\u2014\u2212]/g, "-").replace(/\s+/g, " ");
  return FORBIDDEN.some((w) => t.includes(w));
}

/** Every text the engine puts in a Report, outside Quoted_Text and Evidence_Passages. */
function generatedTexts(report: Report): string[] {
  const out: string[] = [];
  for (const r of report.results) {
    out.push(r.verdictLine, r.reason);
    for (const x of r.reasons) out.push(REASON_TEXT[x.code], x.field ?? "");
    for (const c of r.confirmations) out.push(c.statement, confirmationLine(c));
    for (const e of r.evidence) if (e.type === "absence") out.push(e.fieldDescription);
    for (const c of [...r.clauses, ...r.guidance]) out.push(c.citation);
  }
  return out;
}

/** Words that mix forbidden words into ordinary ones, so passages and Field values may contain them. */
const arbLoadedWord = fc.oneof(
  { weight: 3, arbitrary: arbWord },
  { weight: 1, arbitrary: fc.constantFrom("illegal", "Unlawful", "VIOLATES", "breaks", "the", "law", "non-compliant", "non\u2010compliant") },
);
const arbLoadedDoc: fc.Arbitrary<Document> = fc.oneof(
  fc
    .tuple(fc.constantFrom("pasted_text" as const, "html" as const, "pdf_text_layer" as const), fc.array(arbLoadedWord, { minLength: 1, maxLength: 30 }))
    .map(([origin, words]) => ({ origin, text: words.join(" ") })),
  fc
    .array(fc.tuple(arbLoadedWord, fc.integer({ min: 0, max: 100 })), { minLength: 1, maxLength: 30 })
    .map((parts) => ocrDoc(parts.map((p) => p[0]), parts.map((p) => p[1]))),
);

const FORBIDDEN_REASONS = ["The posting is illegal.", "This looks UNLAWFUL.", "It violates the rule.", "The employer breaks  the law.", "Non\u2011compliant posting."];

/** A generated pack, a Document that may hold forbidden words, and outcomes whose reasons may hold them too. */
const arbLoadedCase = fc
  .tuple(arbValidPack, arbLoadedDoc)
  .chain(([raw, doc]) => {
    const pack = mustValidate(raw);
    const outcome = (check: CheckDecl) =>
      fc.tuple(arbOutcomeFor(pack, check, doc), fc.option(fc.constantFrom(...FORBIDDEN_REASONS), { nil: undefined })).map(([o, bad]): RunOutcome =>
        o.ok && bad !== undefined ? { ...o, proposal: { ...o.proposal, reason: bad } } : o,
      );
    return fc
      .tuple(arbExtractionFor(pack, doc), fc.tuple(...pack.checks.map(outcome)))
      .chain(([extraction, outs]) =>
        arbAnswersFor(askableOracle(pack, doc, extraction)).map((answers) => ({
          pack,
          doc,
          extraction,
          answers,
          outcomes: new Map(pack.checks.map((c, i) => [c.id as string, outs[i]!])),
        })),
      );
  });

// ---------- Behaviours for the inline runner with an injected clock ----------

type Behaviour =
  | { kind: "propose"; proposal: CheckProposal; advance: number }
  | { kind: "throw" }
  | { kind: "late"; advance: number };

// Whole milliseconds, so the fake clock's sums and differences are exact. With doubles, a start of 1000 plus
// 2000.0000000000002 minus 1000 rounds to 2000, which is not late (shrunk counterexample from the first run).
// The sub-millisecond boundary (2000 vs 2000.001) is covered in unit/runner.test.ts.
const arbOverLimit = fc.integer({ min: CHECK_TIME_LIMIT_MS + 1, max: 10_000_000 });

function arbBehaviourFor(pack: RulePack, check: CheckDecl, doc: Document): fc.Arbitrary<Behaviour> {
  return fc.oneof(
    {
      weight: 3,
      // On time includes exactly 2 seconds, which is not late (R10.3 says "more than 2 seconds").
      arbitrary: fc
        .tuple(arbProposalFor(pack, check, doc), fc.oneof(fc.constant(CHECK_TIME_LIMIT_MS), fc.integer({ min: 0, max: CHECK_TIME_LIMIT_MS })))
        .map(([proposal, advance]) => ({ kind: "propose", proposal, advance }) as const),
    },
    { weight: 1, arbitrary: fc.constant({ kind: "throw" } as const) },
    { weight: 1, arbitrary: arbOverLimit.map((advance) => ({ kind: "late", advance }) as const) },
  );
}

/** A fake clock. A Check "takes" time by moving it forward; nothing waits. */
function fakeClock() {
  let t = 1000;
  return { now: () => t, advance: (ms: number) => (t += ms) };
}

function withBehaviours(pack: ValidatedPack, behaviours: readonly (Behaviour | null)[], clock: ReturnType<typeof fakeClock>): ValidatedPack {
  const checks = pack.checks.map((check, i): CheckDecl => {
    const b = behaviours[i];
    if (b === null || b === undefined) return check;
    return {
      ...check,
      run: (input) => {
        if (b.kind === "throw") throw new Error("scripted failure");
        if (b.kind === "late") {
          const p = check.run(input);
          clock.advance(b.advance);
          return p;
        }
        clock.advance(b.advance);
        return b.proposal;
      },
    };
  });
  return mustValidate({ ...pack, checks });
}

const isFailure = (b: Behaviour | null | undefined) => b?.kind === "throw" || b?.kind === "late";

function expectCheckError(result: Report["results"][number]): void {
  expect(result.verdict).toBe("needs_human_review");
  expect(result.reasons).toContainEqual({ code: "check_error" });
  // Only the Document-level OCR reason of R7.9 may join it.
  for (const r of result.reasons) expect([{ code: "check_error" }, { code: "low_ocr_confidence" }]).toContainEqual(r);
}

// ---------- Determinism (R10.2) ----------

describe("P12: deterministic", () => {
  it("P12: two runs on the same generated pack, Document, extraction and Answers give deep-equal Reports", () => {
    fc.assert(
      fc.property(
        arbEngineCase.chain((c) => arbAnswersFor(askableOracle(c.pack, c.doc, c.extraction)).map((answers) => ({ c, answers }))),
        ({ c, answers }) => {
          const first = ok(runPack(c.pack, c.doc, c.extraction, { mode: "person", answers, runner: scriptedRunner(c.outcomes) }));
          // Copies of the inputs, so the second run cannot depend on object identity or on a mutation by the first.
          const second = ok(
            runPack(c.pack, structuredClone(c.doc), structuredClone(c.extraction), { mode: "person", answers: structuredClone(answers), runner: scriptedRunner(new Map(c.outcomes)) }),
          );
          expect(second).toEqual(first);
          expect(JSON.stringify(second)).toBe(JSON.stringify(first));
        },
      ),
    );
  });

  it("P12: two runs of the real Checks of every registered pack give deep-equal Reports", () => {
    expect(realPacks.length).toBeGreaterThan(0);
    for (const pack of realPacks) {
      fc.assert(
        fc.property(
          arbRealCase(pack).chain(({ doc, extraction }) => arbAnswersFor(askableOracle(pack, doc, extraction)).map((answers) => ({ doc, extraction, answers }))),
          ({ doc, extraction, answers }) => {
            const first = ok(runPack(pack, doc, extraction, { mode: "person", answers, runner: inlineRunner() }));
            const second = ok(runPack(pack, structuredClone(doc), structuredClone(extraction), { mode: "person", answers: structuredClone(answers), runner: inlineRunner() }));
            expect(second).toEqual(first);
          },
        ),
      );
    }
  });
});

// ---------- Total (R10.3) ----------

describe("P12: total", () => {
  it("P12: on generated packs, a Check that throws or returns after more than 2 seconds (injected clock) gives check_error, and every other Check's result is unchanged", () => {
    const arbCase = fc.tuple(arbValidPack, fc.oneof(arbLoadedDoc, arbEngineCase.map((c) => c.doc))).chain(([raw, doc]) => {
      const pack = mustValidate(raw);
      return fc
        .tuple(arbExtractionFor(pack, doc), fc.tuple(...pack.checks.map((c) => arbBehaviourFor(pack, c, doc))))
        .map(([extraction, behaviours]) => ({ pack, doc, extraction, behaviours }));
    });
    fc.assert(
      fc.property(arbCase, ({ pack, doc, extraction, behaviours }) => {
        const clock = fakeClock();
        const report = ok(runPack(withBehaviours(pack, behaviours, clock), doc, extraction, { mode: "person", runner: inlineRunner(clock.now) }));
        expect(report.results.map((r) => r.checkId)).toEqual(pack.checks.map((c) => c.id));

        // Baseline: the failing Checks replaced by a plain on-time proposal. The other Checks must not notice.
        const calm: Behaviour = { kind: "propose", advance: 0, proposal: { verdict: "needs_human_review", clauseIds: [], evidence: [], reason: "Plain reason.", modelJudgment: false } };
        const baseClock = fakeClock();
        const baseline = ok(
          runPack(withBehaviours(pack, behaviours.map((b) => (isFailure(b) ? calm : b)), baseClock), doc, extraction, { mode: "person", runner: inlineRunner(baseClock.now) }),
        );

        pack.checks.forEach((check, i) => {
          const b = behaviours[i]!;
          const result = report.results[i]!;
          if (isFailure(b)) {
            expectCheckError(result);
            expect(result.proposed).toBeNull();
            expect(result.reason).toBe(CHECK_ERROR_TEXT);
          } else {
            expect(result).toEqual(baseline.results[i]);
            if (b.kind === "propose" && proposalIsValid(pack, check, b.proposal)) expect(result.reasons.map((r) => r.code)).not.toContain("check_error");
          }
        });
      }),
    );
  });

  it("P12: for every registered pack, real Checks made to throw or run late (injected clock) give check_error, and the rest keep their real results", () => {
    for (const pack of realPacks) {
      const arbCase = arbRealCase(pack).chain(({ doc, extraction }) =>
        fc
          .tuple(...pack.checks.map(() => fc.oneof(fc.constant(null), fc.constant({ kind: "throw" } as const), arbOverLimit.map((advance) => ({ kind: "late", advance }) as const))))
          .map((behaviours) => ({ doc, extraction, behaviours: behaviours as (Behaviour | null)[] })),
      );
      fc.assert(
        fc.property(arbCase, ({ doc, extraction, behaviours }) => {
          const clock = fakeClock();
          const report = ok(runPack(withBehaviours(pack, behaviours, clock), doc, extraction, { mode: "person", runner: inlineRunner(clock.now) }));
          const baseline = ok(runPack(pack, doc, extraction, { mode: "person", runner: inlineRunner() }));
          expect(report.results.length).toBe(pack.checks.length);
          pack.checks.forEach((_, i) => {
            if (isFailure(behaviours[i])) expectCheckError(report.results[i]!);
            else expect(report.results[i]).toEqual(baseline.results[i]);
          });
        }),
      );
    }
  });
});

// ---------- Plain (R10.4) ----------

describe("P12: plain", () => {
  it("P12: the fixed verdict lines, reason texts and Check error text hold no forbidden word", () => {
    const fixed = [...Object.values(VERDICT_LINE), ...Object.values(REASON_TEXT), VERDICT_LINE_CONFIRMED, CHECK_ERROR_TEXT];
    for (const t of fixed) expect(hasForbidden(t), t).toBe(false);
  });

  it("P12: on generated packs, no generated text outside Quoted_Text and Evidence_Passages holds a forbidden word, even when the Document and the Check's reason do", () => {
    fc.assert(
      fc.property(arbLoadedCase, (c) => {
        const report = ok(runPack(c.pack, c.doc, c.extraction, { mode: "person", answers: c.answers as Record<string, Answer>, runner: scriptedRunner(c.outcomes) }));
        for (const t of generatedTexts(report)) expect(hasForbidden(t), t).toBe(false);
        // A Check reason with a forbidden word never reaches the Report; that Check gets check_error.
        c.pack.checks.forEach((check, i) => {
          const o = c.outcomes.get(check.id)!;
          if (o.ok && hasForbidden(o.proposal.reason)) expectCheckError(report.results[i]!);
        });
      }),
    );
  });

  it("P12: for every registered pack, the real Checks on Documents that hold forbidden words generate no text with a forbidden word", () => {
    for (const pack of realPacks) {
      const arbCase = arbLoadedDoc.chain((doc) =>
        arbExtractionFor(pack, doc).chain((extraction) =>
          arbAnswersFor(askableOracle(pack, doc, extraction)).map((answers) => ({ doc, extraction: extraction as ExtractionResult, answers })),
        ),
      );
      fc.assert(
        fc.property(arbCase, ({ doc, extraction, answers }) => {
          const report = ok(runPack(pack, doc, extraction, { mode: "person", answers, runner: inlineRunner() }));
          for (const t of generatedTexts(report)) expect(hasForbidden(t), t).toBe(false);
        }),
      );
    }
  });
});
