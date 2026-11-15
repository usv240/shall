import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkManifest, parseManifest } from "../../repo-check/manifest.ts";
import { memoryRepoReader } from "../../repo-check/repo-reader.ts";
import { checkClauseSources } from "../../repo-check/sources.ts";
import type { Clause, RulePack } from "../../src/types.ts";
import { arbRepo, utf8 } from "../arbitraries.ts";

const codes = (fs: readonly { code: string }[]) => fs.map((f) => f.code);

function withClause(pack: RulePack, index: number, change: (c: Clause) => Clause): RulePack {
  return { ...pack, clauses: pack.clauses.map((c, i) => (i === index ? change(c) : c)) };
}

describe("P11: clause text matches its source, and sources are unchanged", () => {
  it("P11: an accepted generated repo has no failures", async () => {
    await fc.assert(
      fc.asyncProperty(arbRepo, async (repo) => {
        const reader = memoryRepoReader(repo.files);
        expect(await checkManifest(reader)).toEqual([]);
        expect(await checkClauseSources(reader, [repo.pack])).toEqual([]);
      }),
    );
  });

  it("P11: changing one letter of a Quoted_Text fails the check", async () => {
    await fc.assert(
      fc.asyncProperty(arbRepo, fc.nat(), fc.nat(), fc.constantFrom(..."abcdefghijklmnopqrstuvwxyz"), async (repo, ci, li, letter) => {
        const index = ci % repo.pack.clauses.length;
        const clause = repo.pack.clauses[index]!;
        const positions = [...clause.quotedText].flatMap((ch, i) => (/[a-z]/.test(ch) ? [i] : []));
        const pos = positions[li % positions.length]!;
        fc.pre(clause.quotedText[pos] !== letter);
        const mutated = clause.quotedText.slice(0, pos) + letter + clause.quotedText.slice(pos + 1);
        const source = repo.sources.find((s) => s.path === clause.sourcePath)!;
        fc.pre(!source.text.includes(mutated));
        const failures = await checkClauseSources(memoryRepoReader(repo.files), [
          withClause(repo.pack, index, (c) => ({ ...c, quotedText: mutated })),
        ]);
        expect(failures).toContainEqual(expect.objectContaining({ code: "quote_not_in_source", item: clause.id }));
      }),
    );
  });

  it("P11: a Clause whose Kind does not match its file name fails the check", async () => {
    await fc.assert(
      fc.asyncProperty(arbRepo, fc.nat(), async (repo, ci) => {
        const index = ci % repo.pack.clauses.length;
        const flipped = withClause(repo.pack, index, (c) => ({ ...c, kind: c.kind === "law" ? "guidance" : "law" }));
        const expected = repo.pack.clauses[index]!.kind === "law" ? "guidance_clause_from_law" : "law_clause_from_guidance";
        expect(codes(await checkClauseSources(memoryRepoReader(repo.files), [flipped]))).toContain(expected);
      }),
    );
  });

  it("P11: changing any one byte of a listed source file fails the check", async () => {
    await fc.assert(
      fc.asyncProperty(arbRepo, fc.nat(), fc.nat(), fc.integer({ min: 1, max: 255 }), async (repo, si, bi, x) => {
        const source = repo.sources[si % repo.sources.length]!;
        const bytes = new Uint8Array(repo.files.get(source.path)!);
        const at = bi % bytes.length;
        bytes[at] = bytes[at]! ^ x;
        const files = new Map(repo.files).set(source.path, bytes);
        expect(await checkManifest(memoryRepoReader(files))).toContainEqual(
          expect.objectContaining({ code: "hash_mismatch", path: source.path }),
        );
      }),
    );
  });

  it("P11: deleting a listed source file fails the check", async () => {
    await fc.assert(
      fc.asyncProperty(arbRepo, fc.nat(), async (repo, si) => {
        const source = repo.sources[si % repo.sources.length]!;
        const files = new Map(repo.files);
        files.delete(source.path);
        expect(await checkManifest(memoryRepoReader(files))).toContainEqual(
          expect.objectContaining({ code: "missing_source", path: source.path }),
        );
      }),
    );
  });

  it("P11: adding an unlisted file to docs/sources fails the check", async () => {
    await fc.assert(
      fc.asyncProperty(arbRepo, fc.stringMatching(/^[a-z]{1,8}\.(txt|pdf|html)$/), async (repo, name) => {
        const path = `docs/sources/zz-${name}`;
        const files = new Map(repo.files).set(path, utf8("new"));
        expect(await checkManifest(memoryRepoReader(files))).toContainEqual(
          expect.objectContaining({ code: "unlisted_source", path }),
        );
      }),
    );
  });

  it("P11: the manifest parses the same with LF and CRLF line endings", () => {
    fc.assert(
      fc.property(arbRepo, (repo) => {
        const md = new TextDecoder().decode(repo.files.get("docs/sources.md")!);
        const lf = md.replace(/\r\n/g, "\n");
        expect(parseManifest(lf.replace(/\n/g, "\r\n"))).toEqual(parseManifest(lf));
      }),
    );
  });
});
