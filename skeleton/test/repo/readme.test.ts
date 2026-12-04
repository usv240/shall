// Spec 03, the root README (Requirement 21).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { containsForbiddenWord } from "../../src/words.ts";
import { ROOT, shipped } from "./shipped-packs.ts";

const README = existsSync(ROOT + "README.md") ? readFileSync(ROOT + "README.md", "utf8") : "";

describe("The root README", () => {
  it("R21.1: the README names Shall, the skeleton, both Apps, their packs and citations", () => {
    for (const s of ["# Shall", "skeleton/", "apps/funeral", "apps/pay-range", "Check_Engine", "pass", "possible violation", "needs human review", "not applicable"]) expect(README, s).toContain(s);
    expect(shipped.length).toBe(4); // spec 07 R4.1 adds the New York pack
    for (const { pack } of shipped) {
      expect(README, pack.name).toContain(pack.name);
      for (const c of pack.clauses.filter((x) => x.kind === "law")) expect(README, c.citation).toContain(c.citation);
    }
  });
  it("R21.2: the README gives install, test, build and open commands", () => {
    for (const s of ["npm install", "npx vitest --run", "npm run test:browser", "npm run build:funeral", "npm run build:pay-range", "npm run build:site", "npm run build", "npm run serve", "http://127.0.0.1:4173/"]) expect(README, s).toContain(s);
    expect(README).toContain("not from disk");
  });
  // Changed in spec 09 R6.3: the section is "## Next", in forward words.
  it("R21.3: the README lists every deferred item", () => {
    const deferred = README.slice(README.indexOf("## Next"));
    expect(README.indexOf("## Next")).toBeGreaterThan(0);
    for (const s of ["spec 02 tasks 14 to 38", "Next.js", "AWS Amplify", "Amazon Textract", "Amazon Bedrock", "server", "deeds", "scope questions", "New York State"]) expect(deferred, s).toContain(s);
  });
  it("R21.4: the README holds the disclaimer and follows the copy rules", () => {
    expect(README.split("This is information, not legal advice.").length - 1).toBe(1);
    expect(README).not.toMatch(/[\u2013\u2014\u2212!]|\p{Extended_Pictographic}/u);
    const outsideQuotes = README.replace(/"[^"\n]*"/g, "").replace(/`[^`\n]*`/g, "");
    expect(containsForbiddenWord(outsideQuotes)).toBe(false);
    expect(README).toContain("Apache-2.0");
  });
  it("R30.3: the README gives the GitHub Pages address, each App address and the repository address", () => {
    for (const s of ["https://usv240.github.io/shall/", "https://usv240.github.io/shall/funeral/", "https://usv240.github.io/shall/pay-range/", "https://github.com/usv240/shall"]) expect(README, s).toContain(s);
    expect(README).not.toContain("[GitHub Pages address]");
  });
});

// Revision 3 (Requirement 34).
const section = (title: string) => {
  const text = README.replace(/\r\n/g, "\n");
  const start = text.indexOf(`\n## ${title}\n`);
  if (start < 0) return "";
  const next = text.indexOf("\n## ", start + 1);
  return text.slice(start, next < 0 ? undefined : next);
};
const pkgDeps = (rel: string) => {
  const p = JSON.parse(readFileSync(ROOT + rel, "utf8")) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
  return [...Object.keys(p.dependencies ?? {}), ...Object.keys(p.devDependencies ?? {})].filter((n) => !n.startsWith("@shall/"));
};
const allDeps = () => [...new Set([...pkgDeps("package.json"), ...pkgDeps("skeleton/package.json"), ...pkgDeps("server/package.json")])];

describe("The root README, revision 3", () => {
  it("R34.1: Judges: try it is the first section and gives the addresses, the steps, the verdicts and the privacy line", () => {
    expect(README.match(/^## .+$/m)?.[0]).toBe("## Judges: try it");
    const s = section("Judges: try it");
    for (const x of ["https://usv240.github.io/shall/", "https://usv240.github.io/shall/funeral/", "https://usv240.github.io/shall/pay-range/", "no login", '"Use the sample"', '"Check the price list"', '"Check the posting"', "possible violation", "needs human review", "pass", "not applicable", "Nothing you paste leaves the page"]) expect(s, x).toContain(x);
  });
  it("R34.2: the third-party section lists every package, every source file, fonts and assets, and when the code was written", () => {
    const s = section("Third-party material and pre-existing work");
    for (const n of allDeps()) expect(s, n).toContain(`| \`${n}\` |`);
    for (const f of readdirSync(ROOT + "docs/sources")) expect(s, f).toContain(`\`${f}\``);
    for (const x of ["Fonts and assets", "Nov 15, 2026", "Oct 30 to Dec 4, 2026", "no pre-existing code"]) expect(s, x).toContain(x);
  });
  it("R34.3: each listed licence is the one the installed package names", () => {
    const s = section("Third-party material and pre-existing work");
    for (const n of allDeps()) {
      const installed = JSON.parse(readFileSync(`${ROOT}node_modules/${n}/package.json`, "utf8")) as { version: string; license: string };
      const row = s.split("\n").find((l) => l.startsWith(`| \`${n}\` |`)) ?? "";
      expect(row, n).toContain(`| ${installed.version} |`);
      expect(row, n).toContain(`| ${installed.license} |`);
    }
  });
  it("R34.4: How Kiro built this points to the specs, hooks, steering, agents and evidence log, one line each", () => {
    const lines = section("How Kiro built this").split("\n");
    for (const p of [".kiro/specs/", ".kiro/hooks/", ".kiro/steering/", ".kiro/agents/", ".kiro/EVIDENCE.md"]) expect(lines.filter((l) => l.startsWith(`- \`${p}\``)), p).toHaveLength(1);
  });
});