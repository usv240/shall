// The New York pay range pack (N.Y. Lab. Law 194-b), Pack_Spec .kiro/specs/05-pay-range-ny-pack.
// Clause text is read from docs/sources/, never retyped.
//
// Coverage: R1.1 to R1.4 and R2.1 to R2.4 of the Pack_Spec, and P5 (toolbox).
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { containsVerbatim } from "../../../skeleton/src/normalize.ts";
import { nyLab194b } from "../packs/ny-lab-194-b/index.ts";
import { nyLab194bPlan } from "../packs/ny-lab-194-b/extraction-plan.ts";
import { runner } from "./pack-run.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const SOURCE = readFileSync(ROOT + "docs/sources/ny-lab-194-b_2026-11-15.txt", "utf8");
const SPEC = readFileSync(ROOT + ".kiro/specs/05-pay-range-ny-pack/requirements.md", "utf8");
const run = runner(nyLab194b, nyLab194bPlan);
const IN_NY = ["Company size: 250 employees", "Location: Albany, New York"];
const PAY = "Pay range: $78,000 - $96,000 per year";
const CHECK = "ny-compensation";
const one = (lines: string[]) => run(lines).get(CHECK)!;
const verdict = (lines: string[]) => one(lines).result.verdict;

describe("R1 and R2: the New York pack", () => {
  it("R1.0: the pack, plan and spec are where the task says", () => {
    expect(existsSync(ROOT + "apps/pay-range/packs/ny-lab-194-b/index.ts")).toBe(true);
    expect(existsSync(ROOT + "apps/pay-range/packs/ny-lab-194-b/extraction-plan.ts")).toBe(true);
    expect(nyLab194b.id).toBe("ny-lab-194-b");
    expect(nyLab194b.specPath).toBe(".kiro/specs/05-pay-range-ny-pack");
    expect(SPEC).toContain("[clause:ny-lab-194-b-1-a-i]");
    expect(nyLab194bPlan.packId).toBe(nyLab194b.id);
  });
  it("R1.0: 2 law clauses quoted from the source, no guidance, and one Check", () => {
    expect(nyLab194b.clauses.map((c) => [c.id, c.kind, c.citation, c.retrievalDate, c.sourcePath])).toEqual([
      ["ny-lab-194-b-1-a-i", "law", "N.Y. Lab. Law 194-b(1)(a)(i)", "2026-11-15", "docs/sources/ny-lab-194-b_2026-11-15.txt"],
      ["ny-lab-194-b-6-b-i", "law", "N.Y. Lab. Law 194-b(6)(b)(i)", "2026-11-15", "docs/sources/ny-lab-194-b_2026-11-15.txt"],
    ]);
    for (const c of nyLab194b.clauses) expect(containsVerbatim(SOURCE, c.quotedText), c.id).toBe(true);
    expect(nyLab194b.clauses[0]!.quotedText.startsWith("No employer, employment agency")).toBe(true);
    expect(nyLab194b.clauses[0]!.quotedText.endsWith("transfer opportunity; and")).toBe(true);
    expect(nyLab194b.clauses[1]!.quotedText).toContain("employing four or more employees");
    expect(nyLab194b.checks.map((c) => [c.id, c.scopeFields])).toEqual([[CHECK, ["employer_size", "work_location"]]]);
    expect(nyLab194b.checks[0]!.canPropose).not.toContain("not_applicable");
    for (const f of nyLab194b.fields) expect(f.confirm).toBeUndefined();
  });
  it("R1.1: a New York job, 4 or more employees and a stated range gives pass with the range as evidence", () => {
    const r = one([...IN_NY, PAY]);
    expect(r.result.verdict).toBe("pass");
    expect(r.result.evidence).toMatchObject([{ type: "passage", passage: { span: { text: "$78,000 - $96,000 per year" } } }]);
    expect(verdict(["Company size: 4 employees", "Location: Albany, New York", PAY])).toBe("pass");
  });
  it("R1.2: a New York job, 4 or more employees and no pay gives possible violation with an absence statement", () => {
    const r = one([...IN_NY, "About the role", "You will build reports."]);
    expect(r.result.verdict).toBe("possible_violation");
    expect(r.result.evidence).toEqual([{ type: "absence", field: "pay_range", fieldDescription: expect.any(String) }]);
    expect(r.card.reading).toBe("Missing");
  });
  it("R1.3: pay that is not one range gives needs human review", () => {
    for (const p of ["We pay $25 per hour.", "Pay range: $85k-$120k", "$10 - $20 per hour or $10 - $25 per hour"]) {
      const r = one([...IN_NY, p]).result;
      expect(r.verdict, p).toBe("needs_human_review");
      expect(r.reason, p).toContain("A person needs to check it.");
    }
  });
  it("R1.4: a location in another state gives needs human review, not not applicable", () => {
    const r = one(["Company size: 250 employees", "Location: Portland, Oregon", PAY]).result;
    expect(r.verdict).toBe("needs_human_review");
    expect(r.reason).toContain("outside New York");
    expect(r.reason).toContain("supervisor, office, or other work site in New York");
  });
  it("R2.1: fewer than 4 employees gives needs human review, not not applicable", () => {
    const r = one(["Company size: 3 employees", "Location: Albany, New York", PAY]).result;
    expect(r.verdict).toBe("needs_human_review");
    expect(r.reason).toContain("employment agent or recruiter");
  });
  it("R2.2: a location with no state gives needs human review", () => {
    for (const loc of ["Location: Remote", "Location: Hybrid", "Location: Albany, NY"]) {
      const r = one(["Company size: 250 employees", loc, PAY]).result;
      expect([r.verdict, r.reason], loc).toEqual(["needs_human_review", "The text does not show whether the job is in New York."]);
    }
  });
  it("R2.3: a missing size or location gives needs human review", () => {
    expect(verdict(["Location: Albany, New York", PAY])).toBe("needs_human_review");
    expect(verdict(["Company size: 250 employees", PAY])).toBe("needs_human_review");
    expect(verdict([PAY])).toBe("needs_human_review");
  });
  it("R2.4: the plan uses the pay range and label rules", () => {
    expect(nyLab194bPlan.rules.pay_range).toEqual({ kind: "pay_range" });
    expect(nyLab194bPlan.rules.employer_size!.kind).toBe("label_line");
    expect(nyLab194bPlan.rules.work_location!.kind).toBe("label_line");
  });
});

describe("P5 (toolbox): the New York Check never proposes not applicable", () => {
  const size = fc.constantFrom<string | null>(null, "Company size: 0 employees", "Company size: 3 employees", "Company size: 4 employees", "Company size: 250 employees");
  const place = fc.constantFrom<string | null>(
    null, "Location: Albany, New York", "Location: Buffalo, New York", "Location: Portland, Oregon", "Location: Seattle, Washington",
    "Location: Remote", "Location: New York City", "Location: Newark, New Jersey", "Location: Austin, Texas",
  );
  const pay = fc.constantFrom<string | null>(null, PAY, "We pay $25 per hour.", "Pay range: $85k-$120k", "$10 - $20 per hour or $10 - $25 per hour");
  it("P5 (toolbox): never not applicable, and possible violation only for a New York location, 4 or more employees and no pay", () => {
    fc.assert(
      fc.property(size, place, pay, fc.boolean(), (s, p, m, shuffle) => {
        const lines = [s, p, m, "About the role", "You will build reports."].filter((x): x is string => x !== null);
        if (shuffle) lines.reverse();
        const r = one(lines).result;
        expect(r.proposed).not.toBe("not_applicable");
        expect(r.verdict).not.toBe("not_applicable");
        if (r.proposed === "possible_violation" || r.verdict === "possible_violation") {
          expect(p).toMatch(/New York( City)?$/);
          expect(s === "Company size: 4 employees" || s === "Company size: 250 employees").toBe(true);
          expect(m).toBeNull();
        }
      }),
    );
  });
});
