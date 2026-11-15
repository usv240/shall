import type { RulePack } from "../src/types.ts";
import { checkManifest } from "./manifest.ts";
import { checkPackSpecs } from "./pack-spec.ts";
import { checkClauseSources } from "./sources.ts";
import type { RepoFailure, RepoReader } from "./types.ts";

export * from "./types.ts";
export * from "./repo-reader.ts";
export * from "./manifest.ts";
export * from "./sources.ts";
export * from "./pack-spec.ts";
export * from "./registry.ts";

/** All three parts of the Repository_Check. An empty list means pass. */
export async function checkRepository(reader: RepoReader, packs: readonly RulePack[]): Promise<RepoFailure[]> {
  return [
    ...(await checkManifest(reader)),
    ...(await checkClauseSources(reader, packs)),
    ...(await checkPackSpecs(reader, packs)),
  ];
}
