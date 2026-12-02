// The Washington pay range pack (spec 03, Requirement 16). Clause text is read from docs/sources/.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { containsVerbatim } from "../../../skeleton/src/normalize.ts";
import { waRcw4958110 } from "../packs/wa-rcw-49-58-110/index.ts";
import { waRcw4958110Plan } from "../packs/wa-rcw-49-58-110/extraction-plan.ts";
import { runner } from "./pack-run.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const SOURCE = readFileSync(ROOT + "docs/sources/wa-rcw-49.58.110_2026-11-15.txt", "utf8");
const run = runner(waRcw4958110, waRcw4958110Plan);
const IN_WA = ["Company size: 250 employees", "Location: Seattle, Washington"];
const PAY = "Pay range: $78,000 - $96,000 per year";
const v = (lines: string[]) => Object.fromEntries([...run(lines)].map(([k, x]) => [k, x.result.verdict]));

describe("R16: the Washington pack", () => {
  it("R16.1: the pack, plan and spec are where D13 says", () => {
    expect(existsSync(ROOT + "apps/pay-range/packs/wa-rcw-49-58-110/index.ts")).toBe(true);
    expect(existsSync(ROOT + "apps/pay-range/packs/wa-rcw-49-58-110/extraction-plan.ts")).toBe(true);
    expect(waRcw4958110.specPath).toBe(".kiro/specs/05-pay-range-wa-pack");
    expect(existsSync(ROOT + ".kiro/specs/05-pay-range-wa-pack/requirements.md")).toBe(true);
    expect(waRcw4958110Plan.packId).toBe(waRcw4958110.id);
  });
  it("R16.2: 3 law clauses quoted from the source and no guidance", () => {
    expect(waRcw4958110.clauses.map((c) => [c.kind, c.citation, c.retrievalDate, c.sourcePath])).toEqual(
      ["RCW 49.58.110(1)(a)(i)", "RCW 49.58.110(1)(a)(ii)", "RCW 49.58.110(3)"].map((c) => ["law", c, "2026-11-15", "docs/sources/wa-rcw-49.58.110_2026-11-15.txt"]),
    );
    for (const c of waRcw4958110.clauses) expect(containsVerbatim(SOURCE, c.quotedText), c.id).toBe(true);
    expect(waRcw4958110.clauses[2]!.quotedText).toBe(SOURCE.split(/\r?\n/).find((l) => l.startsWith("This section only applies"))!);
  });
  it("R16.3: a pay Check and a benefits Check, each scoped on size and location", () => {
    expect(waRcw4958110.checks.map((c) => [c.id, c.implements, c.scopeFields])).toEqual([
      ["wa-pay-range", ["wa-rcw-49.58.110-1-a-i", "wa-rcw-49.58.110-3"], ["employer_size", "work_location"]],
      ["wa-benefits", ["wa-rcw-49.58.110-1-a-ii", "wa-rcw-49.58.110-3"], ["employer_size", "work_location"]],
    ]);
    for (const f of waRcw4958110.fields) expect(f.confirm).toBeUndefined();
    expect(v(["Location: Seattle, Washington", PAY])).toEqual({ "wa-pay-range": "needs_human_review", "wa-benefits": "needs_human_review" });
  });
  it("R16.4: fewer than 15 employees, or another state, gives Not applicable with that line", () => {
    const small = run(["Company size: 12 employees", "Location: Seattle, Washington"]);
    for (const x of small.values()) expect(x.result).toMatchObject({ verdict: "not_applicable", evidence: [{ passage: { span: { text: "Company size: 12 employees" } } }] });
    const oregon = run(["Company size: 250 employees", "Location: Portland, Oregon"]);
    for (const x of oregon.values()) expect(x.result).toMatchObject({ verdict: "not_applicable", evidence: [{ passage: { span: { text: "Location: Portland, Oregon" } } }] });
  });
  it("R16.5: a location with no state gives Needs human review", () => {
    for (const loc of ["Location: Remote", "Location: Washington, DC", "Location: Seattle, WA"]) {
      for (const x of run(["Company size: 250 employees", loc, PAY]).values()) {
        expect([x.result.verdict, x.result.reason], loc).toEqual(["needs_human_review", "The text does not show whether the job is in Washington."]);
      }
    }
  });
  it("R16.6: a stated range gives Pass, and no pay gives Possible violation", () => {
    const pass = run([...IN_WA, PAY]).get("wa-pay-range")!;
    expect(pass.result.verdict).toBe("pass");
    expect(pass.result.evidence).toMatchObject([{ type: "passage", passage: { span: { text: "$78,000 - $96,000 per year" } } }]);
    const pv = run([...IN_WA, "About the role", "You will build reports."]).get("wa-pay-range")!;
    expect(pv.result.verdict).toBe("possible_violation");
    expect(pv.card.reading).toBe("Missing");
  });
  it("R16.7: a single, shorthand or second amount gives Needs human review", () => {
    for (const p of ["We pay $25 per hour.", "Pay range: $85k-$120k", "$10 - $20 per hour or $10 - $25 per hour"]) {
      const r = run([...IN_WA, p]).get("wa-pay-range")!.result;
      expect(r.verdict, p).toBe("needs_human_review");
      expect(r.reason, p).toContain("A person needs to check it.");
    }
  });
  it("R16.8: no benefit words gives Possible violation, and any benefit word gives Needs human review", () => {
    const pv = run([...IN_WA, PAY]).get("wa-benefits")!;
    expect(pv.result.verdict).toBe("possible_violation");
    expect(pv.result.evidence).toEqual([{ type: "absence", field: "benefits", fieldDescription: expect.any(String) }]);
    const nhr = run([...IN_WA, PAY, "We offer health insurance."]).get("wa-benefits")!.result;
    expect([nhr.verdict, nhr.proposed]).toEqual(["needs_human_review", "needs_human_review"]);
    expect(nhr.reason).toContain("all of the benefits and other compensation");
  });
  it("R16.9: the plan uses the pay range, search only and label rules", () => {
    expect(waRcw4958110Plan.rules.pay_range).toEqual({ kind: "pay_range" });
    expect(waRcw4958110Plan.rules.benefits).toEqual({ kind: "search_only" });
    expect(waRcw4958110Plan.rules.employer_size!.kind).toBe("label_line");
    expect(waRcw4958110Plan.rules.work_location!.kind).toBe("label_line");
  });
});