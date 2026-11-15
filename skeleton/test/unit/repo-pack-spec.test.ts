import { describe, expect, it } from "vitest";
import { checkPackSpecs } from "../../repo-check/pack-spec.ts";
import { memoryRepoReader } from "../../repo-check/repo-reader.ts";
import { makeClause, makePack, specFor, utf8 } from "../arbitraries.ts";

describe("R11.1: a pack's spec must have requirements.md", () => {
  it("R11.1: a missing requirements.md fails the check", async () => {
    const pack = makePack({ id: "p", specPath: ".kiro/specs/77-none", clauses: [makeClause("a", "law", "x", "docs/sources/a.txt")] });
    const failures = await checkPackSpecs(memoryRepoReader(new Map()), [pack]);
    expect(failures).toEqual([expect.objectContaining({ code: "spec_missing", path: ".kiro/specs/77-none/requirements.md" })]);
  });

  it("R11.1: a present requirements.md that cites every clause passes", async () => {
    const pack = makePack({ id: "p", specPath: ".kiro/specs/78-ok", clauses: [makeClause("a", "law", "x", "docs/sources/a.txt")] });
    const files = new Map([[".kiro/specs/78-ok/requirements.md", utf8(specFor([{ text: "do a", clauseIds: ["a"] }], [], "\n"))]]);
    expect(await checkPackSpecs(memoryRepoReader(files), [pack])).toEqual([]);
  });
});
