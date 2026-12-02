// Static build of the two Apps (spec 03, Requirement 20, and R8.2, R8.3).
// Task 1 adds R20.1. Task 10 adds the build tests.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const json = (rel: string) => JSON.parse(readFileSync(ROOT + rel, "utf8")) as Record<string, Record<string, string> | undefined>;

/** The dependency lists before spec 03, held here so an addition shows up. */
const BEFORE: Record<string, { dependencies: string[]; devDependencies: string[] }> = {
  "package.json": { dependencies: [], devDependencies: ["@types/node", "fast-check", "typescript", "vitest"] },
  "skeleton/package.json": { dependencies: ["parse5"], devDependencies: [] },
  "server/package.json": {
    dependencies: ["@aws-sdk/client-bedrock-runtime", "@aws-sdk/client-textract", "@shall/skeleton", "pdf-lib", "pdfjs-dist", "server-only"],
    devDependencies: [],
  },
};

describe("R20: static build", () => {
  it("R20.1: esbuild is the only new dev dependency, pinned exactly", () => {
    for (const [file, before] of Object.entries(BEFORE)) {
      const pkg = json(file);
      const deps = Object.keys(pkg.dependencies ?? {}).sort();
      const dev = Object.keys(pkg.devDependencies ?? {}).sort();
      expect(deps, `${file} dependencies`).toEqual([...before.dependencies].sort());
      const expectedDev = file === "package.json" ? [...before.devDependencies, "esbuild"].sort() : [...before.devDependencies].sort();
      expect(dev, `${file} devDependencies`).toEqual(expectedDev);
    }
    expect(json("package.json").devDependencies?.esbuild).toBe("0.28.2");
  });
});