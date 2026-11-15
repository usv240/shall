import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkPackSpecs, citedClauseIds, parseCriteria } from "../../repo-check/pack-spec.ts";
import { memoryRepoReader } from "../../repo-check/repo-reader.ts";
import type { ClauseId, FieldDecl } from "../../src/types.ts";
import { arbRepo, makeClause, utf8 } from "../arbitraries.ts";

const specFile = (specPath: string) => `${specPath}/requirements.md`;

describe("P14: module and spec cite the same clauses", () => {
  it("P14: for an accepted pack, cited ids equal module ids and every criterion cites one", async () => {
    await fc.assert(
      fc.asyncProperty(arbRepo, async (repo) => {
        expect(await checkPackSpecs(memoryRepoReader(repo.files), [repo.pack])).toEqual([]);
        expect([...citedClauseIds(repo.specText)].sort()).toEqual(repo.pack.clauses.map((c) => c.id as string).sort());
        for (const c of parseCriteria(repo.specText)) expect(c.clauseIds.length).toBeGreaterThan(0);
      }),
    );
  });

  it("P14: removing the citations from any criterion fails the check", async () => {
    await fc.assert(
      fc.asyncProperty(arbRepo, fc.nat(), async (repo, k) => {
        const criteria = parseCriteria(repo.specText);
        const target = criteria[k % criteria.length]!;
        const lines = repo.specText.split(repo.newline);
        lines[target.line] = lines[target.line]!.replace(/ ?\[clause:[^\]]*\]/g, "");
        const files = new Map(repo.files).set(specFile(repo.specPath), utf8(lines.join(repo.newline)));
        expect(await checkPackSpecs(memoryRepoReader(files), [repo.pack])).toContainEqual(
          expect.objectContaining({ code: "criterion_uncited" }),
        );
      }),
    );
  });

  it("P14: adding a Clause to the module without citing it fails the check", async () => {
    await fc.assert(
      fc.asyncProperty(arbRepo, fc.stringMatching(/^new[a-z0-9.-]{0,6}$/), async (repo, id) => {
        fc.pre(!repo.pack.clauses.some((c) => c.id === id));
        const first = repo.pack.clauses[0]!;
        const pack = { ...repo.pack, clauses: [...repo.pack.clauses, makeClause(id, first.kind, first.quotedText, first.sourcePath)] };
        expect(await checkPackSpecs(memoryRepoReader(repo.files), [pack])).toContainEqual(
          expect.objectContaining({ code: "clause_not_in_spec", item: id }),
        );
      }),
    );
  });

  it("P14: citing a Clause the module does not declare fails the check", async () => {
    await fc.assert(
      fc.asyncProperty(arbRepo, async (repo) => {
        const text = repo.specText.replace(/(\[clause:[^\]]*\])/, "$1 [clause:zz-unknown]");
        const files = new Map(repo.files).set(specFile(repo.specPath), utf8(text));
        expect(await checkPackSpecs(memoryRepoReader(files), [repo.pack])).toContainEqual(
          expect.objectContaining({ code: "spec_cites_unknown_clause", item: "zz-unknown" }),
        );
      }),
    );
  });

  it("P14: changing a Scope_Question in the module only fails the check", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbRepo.filter((r) => r.pack.fields.some((f) => f.confirm !== undefined)),
        async (repo) => {
          const fields: FieldDecl[] = repo.pack.fields.map((f, i) =>
            i === 0 && f.confirm ? { ...f, confirm: { ...f.confirm, question: `${f.confirm.question} Really zzq?` } } : f,
          );
          const pack = { ...repo.pack, fields };
          expect(await checkPackSpecs(memoryRepoReader(repo.files), [pack])).toContainEqual(
            expect.objectContaining({ code: "scope_question_not_in_spec", item: repo.pack.fields[0]!.id }),
          );
        },
      ),
    );
  });
});

describe("parseCriteria", () => {
  it("reads only numbered lines under Acceptance Criteria headings, with LF or CRLF", () => {
    const md = [
      "### Requirement 1: X",
      "1. Not a criterion, no heading yet. [clause:a]",
      "#### Acceptance Criteria",
      "",
      "1. First. [clause:a]",
      "2. Second. [clause:b] [clause:c]",
      "### Requirement 2: Y",
      "3. After the next heading, not a criterion.",
    ].join("\r\n");
    const got = parseCriteria(md).map((c) => [c.line, c.clauseIds]);
    expect(got).toEqual([
      [4, ["a"]],
      [5, ["b", "c"]],
    ]);
    expect([...citedClauseIds(md)].sort()).toEqual(["a" as ClauseId, "b", "c"]);
  });
});
