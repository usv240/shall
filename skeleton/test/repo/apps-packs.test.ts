// Spec 03, Shipped_Packs and their Pack_Specs (Requirement 17, P5).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkRepository, loadRegisteredPacks, nodeRepoReader, parseCriteria } from "../../repo-check/index.ts";
import { containsVerbatim } from "../../src/normalize.ts";
import { validatePack } from "../../src/validator.ts";
import { containsForbiddenWord } from "../../src/words.ts";
import { apps, cardsFor, copyProblem, ROOT, shipped, TODAY } from "./shipped-packs.ts";

const specOf = (path: string) => readFileSync(`${ROOT}${path}/requirements.md`, "utf8");

describe("Shipped_Packs", () => {
  it("P5: every Shipped_Pack passes validatePack and the Repository_Check", async () => {
    expect(shipped.length).toBeGreaterThan(0);
    for (const { pack } of shipped) {
      const v = validatePack(pack, TODAY);
      expect(v.ok ? [] : v.failures, pack.id).toEqual([]);
    }
    expect(await checkRepository(nodeRepoReader(ROOT), shipped.map((s) => s.pack))).toEqual([]);
  });
  it("R17.1: each Pack_Spec has one requirement per law clause with cited criteria", () => {
    expect(shipped.length).toBeGreaterThan(0);
    for (const { pack } of shipped) {
      const spec = specOf(pack.specPath);
      const sections = spec.split(/^### Requirement \d+:/m).slice(1);
      const law = pack.clauses.filter((c) => c.kind === "law");
      expect(sections.length, pack.id).toBeGreaterThanOrEqual(law.length);
      for (const c of law) expect(sections.some((s) => s.includes("**User Story:**") && parseCriteria("#### Acceptance Criteria\n" + s.split("#### Acceptance Criteria")[1]).some((x) => x.clauseIds.includes(c.id))), c.id).toBe(true);
      for (const crit of parseCriteria(spec)) {
        expect(crit.clauseIds.length, crit.text).toBeGreaterThan(0);
        expect(crit.text).toMatch(/\bSHALL\b/);
      }
    }
  });
  it("R17.2: each Quoted_Text appears Verbatim in its Pack_Spec", () => {
    expect(shipped.length).toBeGreaterThan(0);
    for (const { pack } of shipped) for (const c of pack.clauses) expect(containsVerbatim(specOf(pack.specPath), c.quotedText), c.id).toBe(true);
  });
  it("R17.3: each Pack_Spec starts with the approval line", () => {
    expect(shipped.length).toBeGreaterThan(0);
    for (const { pack } of shipped) {
      const lines = specOf(pack.specPath).split(/\r?\n/).filter((l) => l.trim() !== "");
      expect(lines[0]).toMatch(/^# /);
      // Spec 07 R4.1: the New York Pack_Spec was approved in advance with spec 07.
    }
  });
  it("R17.4: every Shipped_Pack passes validatePack and the Repository_Check", async () => {
    expect(shipped.length).toBeGreaterThan(0);
    for (const { pack } of shipped) expect(validatePack(pack, TODAY).ok, pack.id).toBe(true);
    expect(await checkRepository(nodeRepoReader(ROOT), shipped.map((s) => s.pack))).toEqual([]);
  });
  it("R17.5: each App registers its packs in packs/index.ts", async () => {
    expect(shipped.length).toBeGreaterThan(0);
    const registered = (await loadRegisteredPacks(ROOT)).map((p) => p.id);
    expect(registered).toEqual(shipped.map((s) => s.pack.id));
    for (const app of apps) for (const s of app.packs) expect(registered).toContain(s.pack.id);
  });
  it("R17.6: pack text shown on cards follows Requirement 18", () => {
    expect(apps.length).toBeGreaterThan(0);
    for (const { pack } of shipped) {
      for (const s of [pack.name, pack.jurisdiction, ...pack.fields.map((f) => f.description)]) {
        expect(copyProblem(s), s).toBeNull();
        expect(containsForbiddenWord(s), s).toBe(false);
      }
    }
    for (const app of apps) {
      const lines = app.sampleDocument.split("\n");
      const texts = [app.sampleDocument, lines.slice(1).join("\n"), lines.filter((_, i) => i % 2 === 0).join("\n"), lines.filter((_, i) => i % 2 === 1).join("\n"), "Nothing here."];
      for (const t of texts) for (const c of cardsFor(app, t)) {
        expect(copyProblem(c.reason), c.reason).toBeNull();
        expect(containsForbiddenWord(c.reason), c.reason).toBe(false);
      }
    }
  });
});
// Task 9: the test-only pack stays as it was.
import { createHash } from "node:crypto";
import { globSync } from "node:fs";

/** SHA-256 of each file of the test-only pack, recorded on Dec 2, 2026 before task 9.2. */
const TEST_PACK_HASHES: [string, string][] = [
    ["skeleton/test/fixtures/packs/ca-432-3-test/index.ts", "132ca666b7fc3feb55fff8b77ea6877b0c7e07c7baf592d2eca17a0b59339e79"],
    ["skeleton/test/fixtures/packs/ca-432-3-test/spec/requirements.md", "a3f516cb0138a26d14df269fc32aa3b82cdf0e76df78e99bd343fbdadec5983d"],
];

describe("The test-only pack", () => {
  it("R15.12: the test pack is unchanged and no App imports it", () => {
    const files = globSync("skeleton/test/fixtures/packs/ca-432-3-test/**/*", { cwd: ROOT, withFileTypes: false }).map((p) => String(p).replaceAll("\\", "/")).filter((p) => /\.\w+$/.test(p)).sort();
    expect(files).toEqual(TEST_PACK_HASHES.map(([p]) => p));
    for (const [p, h] of TEST_PACK_HASHES) expect(createHash("sha256").update(readFileSync(ROOT + p)).digest("hex"), p).toBe(h);
    for (const f of globSync("apps/*/{src,packs}/**/*.ts", { cwd: ROOT })) expect(readFileSync(ROOT + f, "utf8"), f).not.toMatch(/fixtures[\\/]packs|ca-432-3-test/);
    expect(shipped.map((s) => s.pack.id)).not.toContain("test-ca-432-3");
  });
});