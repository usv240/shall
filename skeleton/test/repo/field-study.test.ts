// Spec 08, the published Field_Study (R3). The figures in every place a person reads them equal the JSON the run
// wrote, and nothing of a Frame is committed.
//
// | Requirement | Test |
// |---|---|
// | R3.1 | "R3.1: docs/field-study.md gives" |
// | R3.2, R3.4 | "R3.4: every figure" |
// | R3.5 | "R3.5: no Frame" |
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROOT } from "./shipped-packs.ts";

const read = (p: string) => readFileSync(ROOT + p, "utf8");
const pay = JSON.parse(read("docs/field-study/pay-range.json"));
const fun = JSON.parse(read("docs/field-study/funeral.json"));
const doc = read("docs/field-study.md");
const pct = (n: number, d: number) => `${n} of ${d} (${Math.round((n * 100) / d)}%)`;
const read77 = fun.fetch_outcome.read as number;

/** The figures a reader sees for each study, as "n of m (p%)", with "needs a look" beside the found share. */
export const payFigures = () => ({ found: pct(pay.pay_range_field.found, pay.sample), absent: pct(pay.pay_range_field.absent, pay.sample), unsure: pct(pay.pay_range_field.unsure, pay.sample) });
export const funeralFigures = () => ({ found: pct(fun.embalming_statement_field.found, read77), absent: pct(fun.embalming_statement_field.absent, read77), unsure: pct(fun.embalming_statement_field.unsure, read77) });

describe("The Field_Study", () => {
  it("R3.1: docs/field-study.md gives the date, seed, sample sizes, requests and the rerun command", () => {
    for (const s of ["Dec 3, 2026", `seed ${pay.seed}`, "node scripts/field-study.mjs pay-range", "node scripts/field-study.mjs funeral", "node scripts/field-study.mjs clean", `${pay.requests} in all`, `${fun.requests} requests in all`, `${pay.boards.listed} public job boards`, `${fun.candidates} addresses`, "## Scope"]) expect(doc, s).toContain(s);
    expect(pay.date).toBe("2026-12-03");
    expect(fun.date).toBe("2026-12-03");
  });

  it("R3.4: every figure in docs/field-study.md equals the JSON, with needs a look beside each found share", () => {
    const p = payFigures();
    const f = funeralFigures();
    for (const s of [p.found, p.absent, p.unsure]) expect(doc).toContain(s);
    expect(doc).toContain(`${pay.washington_postings_found.toLocaleString("en-US")} Washington postings`);
    expect(doc).toContain(`${pay.employers_in_sample} employers`);
    expect(doc).toContain(`${pay.employer_size_in_text.shown} of ${pay.sample} postings stated the employer's size`);
    expect(doc).toContain(`${pay.wa_pay_range_verdict.needs_human_review} of ${pay.sample}`);
    for (const [k, n] of Object.entries(pay.unsure_by_pattern as Record<string, number>)) if (k !== "total" && n > 0) expect(doc, k).toContain(`${n} `);
    expect(doc).toContain(`${f.found.replace(` of ${read77}`, ` of ${read77} read`)}`);
    expect(doc).toContain(`${fun.fetch_outcome.total - read77} of ${fun.sample}`);
    expect(doc).toContain(`Shall read ${read77} (${fun.read_by_kind.pdf} PDFs, ${fun.read_by_kind.html} pages)`);
    expect(doc).toContain(`found word for word in ${fun.embalming_statement_field.found} (`);
    expect(doc).toContain(`not found in ${fun.embalming_statement_field.absent} (`);
    expect(doc).toContain(`close but not word for word in ${fun.embalming_statement_field.unsure} (`);
    const v = fun.embalming_verdict_of_read;
    expect(doc).toContain(`${v.pass} pass, ${v.possible_violation} possible violation, ${v.needs_human_review} needs human review`);
    expect(fun.embalming_statement_field.total).toBe(fun.sample);
    expect(pay.pay_range_field.total).toBe(pay.sample);
  });

  it("R4.4, R3.2: the README opens with the FTC figure and its source, and gives each study's figures with needs a look beside them", () => {
    const readme = read("README.md");
    const top = readme.slice(0, readme.indexOf("## Judges: try it"));
    expect(top.indexOf("**221 of 278**")).toBeLessThan(top.indexOf("Shall lets a person"));
    expect(top).toContain("https://www.ftc.gov/system/files/ftc_gov/pdf/staff-report_-calling-for-funeral-services.pdf");
    expect(read("docs/sources.md")).toContain("221 funeral providers");
    const p = payFigures();
    const f = funeralFigures();
    expect(top).toContain(`word for word in ${f.found} price lists`);
    expect(top).toContain(`needs a look in ${f.unsure}`);
    expect(top).toContain(`not found in ${f.absent}`);
    expect(top).toContain(`A pay range was found in ${p.found} public Washington job postings; needs a look in ${p.unsure}; no pay range found in ${p.absent}`);
  });

  it("R3.5: no Frame or raw download is tracked, and the JSON holds no address", () => {
    const tracked = execFileSync("git", ["ls-files", ".field-study"], { cwd: ROOT, encoding: "utf8" });
    expect(tracked.trim()).toBe("");
    for (const j of [read("docs/field-study/pay-range.json"), read("docs/field-study/funeral.json")]) {
      expect(j).not.toMatch(/https?:|www\.|\.com|\.org|@/i);
    }
    expect(read(".gitignore")).toContain(".field-study/");
  });
});
