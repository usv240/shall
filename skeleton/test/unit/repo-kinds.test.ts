import { describe, expect, it } from "vitest";
import { memoryRepoReader } from "../../repo-check/repo-reader.ts";
import { checkClauseSources } from "../../repo-check/sources.ts";
import { makeClause, makePack, manifestText, utf8 } from "../arbitraries.ts";

const LAW = "docs/sources/law-x_2026-11-15.txt";
const GUIDE = "docs/sources/guidance-faq_2026-11-15.txt";

function repo(extra: [string, Uint8Array][] = []) {
  const files = new Map<string, Uint8Array>([
    [LAW, utf8("The employer shall include the pay scale.")],
    [GUIDE, utf8("The office reads this to cover remote jobs.")],
    ...extra,
  ]);
  files.set("docs/sources.md", utf8(manifestText(files, "\n")));
  return memoryRepoReader(files);
}

const pack = (...clauses: ReturnType<typeof makeClause>[]) => makePack({ id: "p", specPath: ".kiro/specs/x", clauses });
const codes = async (p: ReturnType<typeof pack>) => (await checkClauseSources(repo(), [p])).map((f) => f.code);

describe("R2.5: a Clause's Kind matches its source file name", () => {
  it("R2.5: law from a law file and guidance from a guidance file pass", async () => {
    expect(
      await codes(pack(makeClause("a", "law", "include the pay scale", LAW), makeClause("b", "guidance", "cover remote jobs", GUIDE))),
    ).toEqual([]);
  });

  it("R2.5: a law Clause from a guidance- file fails", async () => {
    expect(await codes(pack(makeClause("a", "law", "cover remote jobs", GUIDE)))).toEqual(["law_clause_from_guidance"]);
  });

  it("R2.5: a guidance Clause from a file without the guidance- prefix fails", async () => {
    expect(await codes(pack(makeClause("a", "guidance", "include the pay scale", LAW)))).toEqual(["guidance_clause_from_law"]);
  });

  it("R2.2: a source that is not in the manifest fails", async () => {
    expect(await codes(pack(makeClause("a", "law", "x", "docs/sources/missing.txt")))).toContain("source_not_in_manifest");
  });

  it("R2.2: a quote that matches only after normalization passes", async () => {
    const path = "docs/sources/hyphen_2026-11-15.txt";
    const reader = repo([[path, utf8("the \u201Cregu-\nlation\u201D applies")]]);
    const p = pack(makeClause("a", "law", '"regulation" applies', path));
    expect(await checkClauseSources(reader, [p])).toEqual([]);
  });
});
