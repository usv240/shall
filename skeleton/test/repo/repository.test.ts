// The Repository_Check on the real repository. `npm run check:repo` runs this file.
// `npm run check:pack-spec` runs only the test whose name contains "pack spec".
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkClauseSources, checkManifest, checkPackSpecs, loadRegisteredPacks, nodeRepoReader, readManifest } from "../../repo-check/index.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const reader = nodeRepoReader(ROOT);

describe("Repository_Check on this repository", () => {
  it("R2.6, R2.7: every file in docs/sources matches its SHA-256 in docs/sources.md", async () => {
    const manifest = await readManifest(reader);
    expect(manifest?.entries.length).toBe((await reader.list("docs/sources")).length);
    expect(manifest?.entries.length).toBeGreaterThan(0);
    expect(await checkManifest(reader)).toEqual([]);
  });

  it("R2.2, R2.5: every registered Clause quotes its saved source and has the right Kind", async () => {
    expect(await checkClauseSources(reader, await loadRegisteredPacks(ROOT))).toEqual([]);
  });

  it("R11: pack spec and pack module cite the same clauses for every registered pack", async () => {
    expect(await checkPackSpecs(reader, await loadRegisteredPacks(ROOT))).toEqual([]);
  });
});
