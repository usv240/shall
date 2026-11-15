// Source_Manifest: the sha256 block in docs/sources.md (R2.6, R2.7).
import { createHash } from "node:crypto";
import { MANIFEST_PATH, SOURCES_DIR, type ManifestEntry, type ParsedManifest, type RepoFailure, type RepoReader } from "./types.ts";

const FENCE_OPEN = /^```sha256\s*$/;
const FENCE_CLOSE = /^```\s*$/;
const ENTRY = /^([0-9a-f]{64}) {2}(\S(?:.*\S)?)$/;

/** Accepts LF and CRLF line endings. */
export function parseManifest(sourcesMd: string): ParsedManifest {
  const lines = sourcesMd.split(/\r?\n/);
  const failures: RepoFailure[] = [];
  const entries: ManifestEntry[] = [];
  const seen = new Set<string>();
  let blocks = 0;
  for (let i = 0; i < lines.length; i++) {
    if (!FENCE_OPEN.test(lines[i]!)) continue;
    blocks++;
    if (blocks > 1) {
      failures.push({ code: "manifest_block_duplicate", path: MANIFEST_PATH, message: `second sha256 block at line ${i + 1}` });
    }
    for (i = i + 1; i < lines.length && !FENCE_CLOSE.test(lines[i]!); i++) {
      if (blocks > 1) continue;
      const line = lines[i]!;
      if (line.trim() === "") continue;
      const m = ENTRY.exec(line);
      if (m === null) {
        failures.push({ code: "bad_manifest_line", path: MANIFEST_PATH, message: `line ${i + 1} is not "<sha256>  <path>"` });
        continue;
      }
      const path = m[2]!;
      if (seen.has(path)) {
        failures.push({ code: "duplicate_manifest_path", path, message: `listed twice, again at line ${i + 1}` });
        continue;
      }
      seen.add(path);
      entries.push({ sha256: m[1]!, path });
    }
  }
  if (blocks === 0) {
    failures.push({ code: "manifest_block_missing", path: MANIFEST_PATH, message: "no ```sha256 block" });
  }
  return { entries, failures };
}

export function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export async function readManifest(reader: RepoReader): Promise<ParsedManifest | null> {
  const bytes = await reader.read(MANIFEST_PATH);
  if (bytes === null) return null;
  return parseManifest(new TextDecoder("utf-8").decode(bytes));
}

export async function checkManifest(reader: RepoReader): Promise<RepoFailure[]> {
  const manifest = await readManifest(reader);
  if (manifest === null) {
    return [{ code: "manifest_missing", path: MANIFEST_PATH, message: "docs/sources.md not found" }];
  }
  const failures: RepoFailure[] = [...manifest.failures];
  const listed = new Set<string>();
  for (const entry of manifest.entries) {
    listed.add(entry.path);
    const bytes = await reader.read(entry.path);
    if (bytes === null) {
      failures.push({ code: "missing_source", path: entry.path, message: "listed in the manifest but not found" });
    } else if (sha256Hex(bytes) !== entry.sha256) {
      failures.push({ code: "hash_mismatch", path: entry.path, message: "SHA-256 differs from the manifest" });
    }
  }
  for (const name of await reader.list(SOURCES_DIR)) {
    const path = `${SOURCES_DIR}/${name}`;
    if (!listed.has(path)) {
      failures.push({ code: "unlisted_source", path, message: "in docs/sources but not in the manifest" });
    }
  }
  return failures;
}
