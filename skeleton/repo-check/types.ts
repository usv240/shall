// Repository_Check types. See design.md, "Repository_Check".

export interface RepoReader {
  /** Repo-relative path with forward slashes. Null when the file does not exist. */
  read(path: string): Promise<Uint8Array | null>;
  /** File names directly inside a repo-relative directory. Empty when it does not exist. */
  list(dir: string): Promise<string[]>;
}

export type RepoFailureCode =
  | "manifest_missing"
  | "manifest_block_missing"
  | "manifest_block_duplicate"
  | "bad_manifest_line"
  | "duplicate_manifest_path"
  | "missing_source"
  | "hash_mismatch"
  | "unlisted_source"
  | "source_not_in_manifest"
  | "quote_not_in_source"
  | "law_clause_from_guidance"
  | "guidance_clause_from_law"
  | "spec_missing"
  | "criterion_uncited"
  | "clause_not_in_spec"
  | "spec_cites_unknown_clause"
  | "scope_question_not_in_spec";

/** Names paths, items and codes only. Never document or clause text. */
export interface RepoFailure {
  readonly code: RepoFailureCode;
  readonly path: string;
  readonly item?: string;
  readonly message: string;
}

export interface ManifestEntry {
  readonly sha256: string;
  readonly path: string;
}

export interface ParsedManifest {
  readonly entries: readonly ManifestEntry[];
  readonly failures: readonly RepoFailure[];
}

export const SOURCES_DIR = "docs/sources";
export const MANIFEST_PATH = "docs/sources.md";
