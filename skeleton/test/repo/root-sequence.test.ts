// Spec 08 R12 and R14: the Root_Sequence is read from the repository's files, and the Negative_Control's counts are
// the ones its script writes, the same on every run with the same seed.
//
// | Requirement | Test |
// |---|---|
// | R12.1, R12.2 | "R12.2: each step equals its file", "R12.2: a missing text fails the build" |
// | R12.3 | e2e/spec08.spec.ts, and "R12.3: the steps" in skeleton/test/unit/shell-css.test.ts style checks below |
// | R14.1, R14.2 | "R14.2: the same seed gives the same counts" |
// | R14.3 | "R14.3: the Root_Page shows the counts" |
// | R4.3, R3.4 | "R4.3: each App's Lead_Figure equals its Field_Study" |
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { controlData, sequenceData } from "../../../scripts/build-site.mjs";
import { negativeControl } from "../../../scripts/negative-control.mjs";
import { renderRootPage } from "../../browser/root-page.ts";
import { toHtml } from "../../browser/view.ts";
import { loadApps } from "../apps.ts";
import { ROOT } from "./shipped-packs.ts";

const apps = await loadApps(ROOT);
const byName = { funeral: apps.find((a) => a.packs[0].pack.id === "ftc-funeral-rule")!, "pay-range": apps.find((a) => a.packs[0].pack.id === "ca-lab-432-3")! };
const read = (p: string) => readFileSync(ROOT + p, "utf8");

describe("The Root_Sequence and the Negative_Control", () => {
  it("R12.2: each step equals its file: the clause, the EARS criterion, the pack lines and the card of the example", async () => {
    const { sequence } = (await sequenceData(byName)) as { sequence: { clause: { text: string; path: string }; ears: { text: string; path: string }; code: { lines: string[]; path: string }; card: { verdict: string; reading: string }; example: string } };
    expect(read(sequence.clause.path)).toContain(sequence.clause.text);
    expect(sequence.clause.text).toMatch(/\bshall\b/);
    expect(read(sequence.ears.path)).toContain(sequence.ears.text);
    expect(sequence.ears.text).toContain("SHALL");
    expect(sequence.ears.text).toContain("[clause:ca-lab-432.3-c3]");
    const code = read(sequence.code.path);
    for (const l of sequence.code.lines) expect(code).toContain(l);
    expect(sequence.card).toMatchObject({ verdict: "possible_violation", reading: "Missing" });
    expect(sequence.example.split("\n")[0]).toBe("Synthetic example, not a real business");
  });

  it("R12.2: a missing text fails the build", async () => {
    const broken = { ...byName, "pay-range": { ...byName["pay-range"], sequence: { ...byName["pay-range"].sequence!, clauseId: "no-such-clause" } } };
    await expect(sequenceData(broken)).rejects.toThrow(/Root_Sequence/);
    const noShall = { ...byName, "pay-range": { ...byName["pay-range"], sequence: { ...byName["pay-range"].sequence!, clauseId: "ca-lab-432.3-m1" } } };
    await expect(sequenceData(noShall)).rejects.toThrow(/Root_Sequence/);
  });

  it("R14.2: the same seed gives the same counts, and none of the 3 counted things happens", async () => {
    const a = await negativeControl({ seed: 7, runs: 40 });
    const b = await negativeControl({ seed: 7, runs: 40 });
    expect(a).toEqual(b);
    expect(a.documents).toBeGreaterThanOrEqual(80);
    expect(a.unsupported_possible_violations).toBe(0);
    expect(a.forbidden_words).toBe(0);
    expect(a.reworded_possible_violations).toBe(0);
  }, 120_000);

  it("R14.3: the Root_Page shows the counts of docs/negative-control.json, with synthetic documents named", () => {
    const j = JSON.parse(read("docs/negative-control.json"));
    expect(j.seed).toBe(20261203);
    const { control } = controlData() as { control: { documents: number; packs: number; unsupported: number; forbidden: number; reworded: number } };
    expect(control).toEqual({ documents: j.documents, packs: j.packs, unsupported: j.unsupported_possible_violations, forbidden: j.forbidden_words, reworded: j.reworded_possible_violations });
    const html = toHtml(renderRootPage({ apps: [], shared: { extractor: 1, engine: 1, shell: 1 }, control }));
    expect(html).toContain(`On ${j.documents.toLocaleString("en-US")} synthetic documents generated for the ${j.packs} rule packs`);
    expect(html).toContain("npm run negative-control");
  });

  it("R4.3, R3.4: each App's Lead_Figure equals its Field_Study, with the needs a look share beside it", () => {
    const pay = JSON.parse(read("docs/field-study/pay-range.json"));
    const fun = JSON.parse(read("docs/field-study/funeral.json"));
    const pct = (n: number, d: number) => `${n} of ${d} (${Math.round((n * 100) / d)}%)`;
    const p = byName["pay-range"].lead!;
    expect(p.figure).toBe(`${pay.pay_range_field.found} of ${pay.sample}`);
    expect(p.beside).toContain(`Needs a look: ${pct(pay.pay_range_field.unsure, pay.sample)}`);
    expect(p.beside).toContain(`No pay range found: ${pct(pay.pay_range_field.absent, pay.sample)}`);
    expect(byName["pay-range"].fact!.text).toContain(`${pay.employer_size_in_text.shown} of those ${pay.sample} postings`);
    const read77 = fun.fetch_outcome.read;
    const f = byName.funeral.lead!;
    expect(f.figure).toBe(`${fun.embalming_statement_field.found} of ${read77}`);
    expect(f.beside).toContain(`Needs a look: ${pct(fun.embalming_statement_field.unsure, read77)}`);
    expect(f.beside).toContain(`Not found: ${pct(fun.embalming_statement_field.absent, read77)}`);
    for (const l of [p, f]) expect(l.sourceHref).toBe("https://github.com/usv240/shall/blob/main/docs/field-study.md");
  });
});
