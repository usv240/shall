// Spec 03, the root README (Requirement 21).
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { containsForbiddenWord } from "../../src/words.ts";
import { ROOT, shipped } from "./shipped-packs.ts";

const README = existsSync(ROOT + "README.md") ? readFileSync(ROOT + "README.md", "utf8") : "";

describe("The root README", () => {
  it("R21.1: the README names Shall, the skeleton, both Apps, their packs and citations", () => {
    for (const s of ["# Shall", "skeleton/", "apps/funeral", "apps/pay-range", "Check_Engine", "pass", "possible violation", "needs human review", "not applicable"]) expect(README, s).toContain(s);
    expect(shipped.length).toBe(3);
    for (const { pack } of shipped) {
      expect(README, pack.name).toContain(pack.name);
      for (const c of pack.clauses.filter((x) => x.kind === "law")) expect(README, c.citation).toContain(c.citation);
    }
  });
  it("R21.2: the README gives install, test, build and open commands", () => {
    for (const s of ["npm install", "npx vitest --run", "npm run test:browser", "npm run build:funeral", "npm run build:pay-range", "npm run build:site", "npm run build", "npm run serve", "http://127.0.0.1:4173/"]) expect(README, s).toContain(s);
    expect(README).toContain("not from disk");
  });
  it("R21.3: the README lists every deferred item", () => {
    const deferred = README.slice(README.indexOf("## Deferred"));
    expect(README.indexOf("## Deferred")).toBeGreaterThan(0);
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