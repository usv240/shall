// The test pack's own location logic. Guidance (the Labor Commissioner FAQ) may only lead to review,
// never to a possible violation, even inside a Check (steering legal.md; third review, item 5).
import { describe, expect, it } from "vitest";
import { runPack } from "../../src/engine.ts";
import { inlineRunner } from "../../src/runner.ts";
import type { ExtractionResult } from "../../src/types.ts";
import { mustValidate } from "../arbitraries.ts";
import { C3, FAQ_REMOTE, LOCATION, PAY, SIZE, caPayScaleTestPack } from "../fixtures/packs/ca-432-3-test/index.ts";

const pack = mustValidate(caPayScaleTestPack);

function resultFor(location: string) {
  const text = `Software engineer. Location: ${location}. Staff of 40 employees. Apply by Friday.`;
  const at = (s: string) => ({ start: text.indexOf(s), end: text.indexOf(s) + s.length, text: s });
  const extraction: ExtractionResult = {
    [PAY]: { status: "absent" },
    [SIZE]: { status: "found", value: 40, passage: at("Staff of 40 employees") },
    [LOCATION]: { status: "found", value: location, passage: at(location) },
  };
  const r = runPack(pack, { origin: "pasted_text", text }, extraction, { mode: "person", runner: inlineRunner() });
  if (!r.ok) throw new Error(r.errors.map((e) => e.code).join());
  return r.report.results[0]!;
}

describe("test pack: payScaleInPosting and work location", () => {
  it("a location that names California is in scope", () => {
    for (const loc of ["Oakland, California", "Remote within California", "SAN DIEGO, CALIFORNIA"]) {
      const r = resultFor(loc);
      expect(r.verdict, loc).toBe("possible_violation");
      expect(r.clauses.map((c) => c.id)).toContain(C3);
    }
  });

  it("a remote location that does not name California proposes review, citing the FAQ as guidance, not law", () => {
    for (const loc of ["Remote", "Remote (US)", "Fully remote"]) {
      const r = resultFor(loc);
      expect(r.proposed, loc).toBe("needs_human_review");
      expect(r.verdict, loc).toBe("needs_human_review");
      expect(r.guidance.map((g) => g.id), loc).toEqual([FAQ_REMOTE]);
      expect(r.reason).toMatch(/remote jobs that may be filled in California/);
      expect(r.reason).toMatch(/guidance, not law/);
    }
  });

  it("an abbreviation like \", CA\" is not read as California, because it can also mean Canada", () => {
    const r = resultFor("Toronto, CA");
    expect(r.verdict).toBe("needs_human_review");
    expect(r.proposed).toBe("needs_human_review");
    expect(r.proposed).not.toBe("not_applicable");
  });

  it("a location outside California that is not remote is not applicable, on the location passage", () => {
    const r = resultFor("Austin, Texas");
    expect(r.verdict).toBe("not_applicable");
    expect(r.evidence).toHaveLength(1);
  });
});
