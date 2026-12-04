// The California pay scale pack (spec 03, Requirement 15). Clause text is read from docs/sources/.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { containsVerbatim } from "../../../skeleton/src/normalize.ts";
import { caPayScaleTestPack } from "../../../skeleton/test/fixtures/packs/ca-432-3-test/index.ts";
import { caLab4323 } from "../packs/ca-lab-432-3/index.ts";
import { caLab4323Plan } from "../packs/ca-lab-432-3/extraction-plan.ts";
import { runner } from "./pack-run.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const run = runner(caLab4323, caLab4323Plan);
const one = (lines: string[]) => run(lines).get("pay-scale-in-posting")!;
const IN_CA = ["Company size: 250 employees", "Location: Sacramento, California"];
const PAY = "Pay range: $78,000 - $96,000 per year";

describe("R15: the California pack", () => {
  it("R15.1: the pack, plan and spec are where D13 says", () => {
    expect(existsSync(ROOT + "apps/pay-range/packs/ca-lab-432-3/index.ts")).toBe(true);
    expect(existsSync(ROOT + "apps/pay-range/packs/ca-lab-432-3/extraction-plan.ts")).toBe(true);
    expect(caLab4323.specPath).toBe(".kiro/specs/05-pay-range-ca-pack");
    expect(existsSync(ROOT + ".kiro/specs/05-pay-range-ca-pack/requirements.md")).toBe(true);
    expect(caLab4323Plan.packId).toBe(caLab4323.id);
  });
  it("R15.2: 2 law and 2 guidance clauses, equal to the test pack's and quoted from the sources", () => {
    expect(caLab4323.clauses).toEqual(caPayScaleTestPack.clauses);
    expect(caLab4323.clauses.map((c) => c.kind)).toEqual(["law", "law", "guidance", "guidance"]);
    for (const c of caLab4323.clauses) {
      expect(c.retrievalDate).toBe("2026-11-15");
      expect(containsVerbatim(readFileSync(ROOT + c.sourcePath, "utf8"), c.quotedText), c.id).toBe(true);
    }
    expect(caLab4323.clauses[0]!.sourcePath).toBe("docs/sources/ca-lab-432.3_2026-11-15.txt");
    expect(caLab4323.clauses[2]!.sourcePath).toBe("docs/sources/guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt");
  });
  it("R15.3: one Check on both law clauses, scoped on size and location, with no scope question", () => {
    expect(caLab4323.checks).toHaveLength(1);
    expect(caLab4323.checks[0]!.implements).toEqual(["ca-lab-432.3-c3", "ca-lab-432.3-m1"]);
    expect(caLab4323.checks[0]!.scopeFields).toEqual(["employer_size", "work_location"]);
    for (const f of caLab4323.fields) expect(f.confirm).toBeUndefined();
    const noSize = one(["Location: Sacramento, California", PAY]).result;
    expect([noSize.verdict, noSize.proposed]).toEqual(["needs_human_review", "needs_human_review"]);
    expect(noSize.reason).toBe("The text does not show the employer's size and where the job is, so a person needs to check whether this rule applies.");
  });
  it("R15.4: fewer than 15 employees gives Not applicable with the size line", () => {
    const r = one(["Company size: 12 employees", "Location: Sacramento, California", PAY]).result;
    expect(r.verdict).toBe("not_applicable");
    expect(r.evidence).toMatchObject([{ type: "passage", passage: { span: { text: "Company size: 12 employees" } } }]);
  });
  it("R15.5: a state other than California gives Not applicable with the location line", () => {
    const r = one(["Company size: 250 employees", "Location: Seattle, Washington"]).result;
    expect(r.verdict).toBe("not_applicable");
    expect(r.evidence).toMatchObject([{ type: "passage", passage: { span: { text: "Location: Seattle, Washington" } } }]);
  });
  it("R15.6: a remote job with no state gives Needs human review and quotes the FAQ as guidance", () => {
    const { result, card } = one(["Company size: 250 employees", "Location: Remote", PAY]);
    expect(result.verdict).toBe("needs_human_review");
    expect(result.reason).toContain("That is guidance, not law");
    expect(result.guidance.map((c) => c.id)).toEqual(["ca-dlse-faq-remote"]);
    expect(card.reading).toBe("Needs a look");
    expect(card.guidance[0]!.citation).toContain("Pay Transparency FAQ");
  });
  it("R15.7: a location with no state and no remote gives Needs human review", () => {
    const r = one(["Company size: 250 employees", "Location: Toronto, Canada", PAY]).result;
    expect([r.verdict, r.reason]).toEqual(["needs_human_review", "The text does not show whether the job is in California."]);
    expect(one(["Company size: 250 employees", "Location: San Jose, CA", PAY]).result.reason).toBe("The text does not show whether the job is in California.");
  });
  it("R15.8: a stated pay scale in California gives Pass with the range", () => {
    const { result, card } = one([...IN_CA, PAY]);
    expect(result.verdict).toBe("pass");
    expect(result.evidence).toMatchObject([{ type: "passage", passage: { span: { text: "$78,000 - $96,000 per year" } } }]);
    expect(card.reading).toBe("Found");
  });
  it("R15.9: no pay scale in California gives Possible violation with an absence", () => {
    const { result, card } = one([...IN_CA, "About the role", "You will build reports."]);
    expect(result.verdict).toBe("possible_violation");
    expect(result.evidence).toEqual([{ type: "absence", field: "pay_scale", fieldDescription: expect.any(String) }]);
    expect(card.reading).toBe("Missing");
  });
  it("R15.10: a pay that cannot be read as one range gives Needs human review with both FAQ clauses", () => {
    for (const p of ["We pay $25 per hour.", "Pay range: $85k-$120k", "$10 - $20 per hour or $10 - $25 per hour"]) {
      const r = one([...IN_CA, p]).result;
      expect(r.verdict, p).toBe("needs_human_review");
      expect(r.guidance.map((c) => c.id), p).toEqual(["ca-dlse-faq-remote", "ca-dlse-faq-link"]);
    }
  });
  it("R15.11: the plan uses the pay range rule and label rules", () => {
    expect(caLab4323Plan.rules.pay_scale).toEqual({ kind: "pay_range" });
    expect(caLab4323Plan.rules.employer_size!.kind).toBe("label_line");
    expect(caLab4323Plan.rules.work_location!.kind).toBe("label_line");
  });
});