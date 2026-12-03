// Spec 03, steering and hooks (Requirement 22).
import { globSync, readFileSync } from "node:fs";
import { matchesGlob } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT, shipped } from "./shipped-packs.ts";

const read = (rel: string) => readFileSync(ROOT + rel, "utf8");
/** The fileMatchPattern list of a steering file's front matter. */
function patterns(rel: string): string[] {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(read(rel))![1]!;
  return JSON.parse(/fileMatchPattern:\s*(\[.*\])/.exec(fm)![1]!) as string[];
}
const matchesAny = (path: string, globs: string[]) => globs.some((g) => matchesGlob(path, g));
const HOOK = JSON.parse(read(".kiro/hooks/pack-spec-check-on-save.json")) as { hooks: { matcher: string; description: string }[] };
const MATCHER = new RegExp(HOOK.hooks[0]!.matcher);
const packPaths = () => {
  const paths: string[] = [];
  for (const { pack } of shipped) {
    const app = globSync(`apps/*/packs/${pack.id}/index.ts`, { cwd: ROOT }).map((p) => p.replaceAll("\\", "/"))[0]!;
    paths.push(app, app.replace(/index\.ts$/, "extraction-plan.ts"), `${pack.specPath}/requirements.md`);
  }
  paths.push(...globSync("apps/*/packs/index.ts", { cwd: ROOT }).map((p) => p.replaceAll("\\", "/")));
  paths.push("skeleton/test/fixtures/packs/ca-432-3-test/index.ts", "skeleton/test/fixtures/packs/ca-432-3-test/spec/requirements.md");
  return paths;
};

describe("Steering and hooks", () => {
  it("R22.1: design-system.md matches every Shell and App source file", () => {
    const globs = patterns(".kiro/steering/design-system.md");
    const files = [...globSync("skeleton/browser/**/*", { cwd: ROOT }), ...globSync("apps/{funeral,pay-range}/**/*.{ts,html,css}", { cwd: ROOT })]
      .map((p) => p.replaceAll("\\", "/"))
      .filter((p) => /\.\w+$/.test(p) && !p.includes("/dist/"));
    expect(files.length).toBeGreaterThan(10);
    for (const f of files) expect(matchesAny(f, globs), f).toBe(true);
  });
  it("R22.2: the pack-spec hook matches every pack, plan, registry and spec file", () => {
    const paths = packPaths();
    expect(paths.length).toBe(shipped.length * 3 + 2 + 2);
    for (const p of paths) expect(MATCHER.test(p), p).toBe(true);
    expect(HOOK.hooks[0]!.description).toContain("extraction-plan.ts");
    expect(MATCHER.test("skeleton/src/engine.ts")).toBe(false);
  });
  it("R22.3: the hook matcher accepts / and \\ for every registered pack", () => {
    for (const p of packPaths()) {
      expect(MATCHER.test(p.replaceAll("/", "\\")), p).toBe(true);
      expect(MATCHER.test(`C:\\repo\\${p.replaceAll("/", "\\")}`), p).toBe(true);
      expect(MATCHER.test(`/home/x/repo/${p}`), p).toBe(true);
    }
  });
  it("spec 07 R9.2: each steering file uses the inclusion mode the spec 07 design gives it", () => {
    const want: Record<string, string> = { "product.md": "always", "legal.md": "always", "copy.md": "always", "testing.md": "always", "design-system.md": "fileMatch", "aws.md": "fileMatch", "adversarial-documents.md": "manual" };
    const files = globSync(".kiro/steering/*.md", { cwd: ROOT }).map((p) => p.replaceAll("\\", "/").split("/").pop()!).sort();
    expect(files).toEqual(Object.keys(want).sort());
    const design = read(".kiro/specs/07-full-kiro-toolbox/design.md");
    for (const [f, mode] of Object.entries(want)) {
      expect(read(`.kiro/steering/${f}`), f).toMatch(new RegExp(`^---\\r?\\ninclusion: ${mode}\\r?\\n`));
      expect(design, f).toMatch(new RegExp(`\\| \`${f.replace(".", "\\.")}\` \\| ${mode} `));
    }
  });
  it("R22.4: product.md starts with the Shipped for Dec 4 block", () => {
    const text = read(".kiro/steering/product.md");
    const body = text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "").trimStart();
    expect(body.startsWith("## Shipped for Dec 4")).toBe(true);
    const block = body.slice(0, body.indexOf("\n# ") > 0 ? body.indexOf("\n# ") : body.length);
    for (const s of ["03-checks-on-pasted-text", "deeds", "Next.js", "AWS Amplify", "Amazon Textract", "Amazon Bedrock", "server", "later"]) expect(block, s).toContain(s);
    expect(text).toContain("# Product: Shall");
  });
});