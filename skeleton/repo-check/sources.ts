// Clause sources: quoted text and Kind against the saved files (R2.2, R2.5).
import { containsVerbatim } from "../src/normalize.ts";
import type { RulePack } from "../src/types.ts";
import { readManifest } from "./manifest.ts";
import type { RepoFailure, RepoReader } from "./types.ts";

const GUIDANCE_PREFIX = "guidance-";

function fileName(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

export async function checkClauseSources(reader: RepoReader, packs: readonly RulePack[]): Promise<RepoFailure[]> {
  const failures: RepoFailure[] = [];
  const manifest = await readManifest(reader);
  const listed = new Set(manifest?.entries.map((e) => e.path) ?? []);
  const texts = new Map<string, string | null>();
  const textOf = async (path: string) => {
    if (!texts.has(path)) {
      const bytes = await reader.read(path);
      texts.set(path, bytes === null ? null : new TextDecoder("utf-8").decode(bytes));
    }
    return texts.get(path) ?? null;
  };

  for (const pack of packs) {
    for (const clause of pack.clauses) {
      const item = clause.id as string;
      const path = clause.sourcePath;
      const isGuidanceFile = fileName(path).startsWith(GUIDANCE_PREFIX);
      if (clause.kind === "law" && isGuidanceFile) {
        failures.push({ code: "law_clause_from_guidance", path, item, message: `pack ${pack.id}: law clause from a guidance file` });
      }
      if (clause.kind === "guidance" && !isGuidanceFile) {
        failures.push({ code: "guidance_clause_from_law", path, item, message: `pack ${pack.id}: guidance clause from a non-guidance file` });
      }
      if (!listed.has(path)) {
        failures.push({ code: "source_not_in_manifest", path, item, message: `pack ${pack.id}: source not listed in docs/sources.md` });
        continue;
      }
      const text = await textOf(path);
      if (text === null || !containsVerbatim(text, clause.quotedText)) {
        failures.push({ code: "quote_not_in_source", path, item, message: `pack ${pack.id}: quoted text not found verbatim in the source` });
      }
    }
  }
  return failures;
}
