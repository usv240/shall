// Finds the Apps and reads the saved sources for the MCP_Server (spec 07 R2.6). The skeleton imports
// no App: it finds apps/*/src/config.ts under the repository root at run time, the same way
// repo-check/registry.ts finds apps/*/packs/index.ts. Read only.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseManifest } from "../repo-check/manifest.ts";
import { MANIFEST_PATH } from "../repo-check/types.ts";
import type { AppConfig } from "../browser/app-config.ts";

export interface McpApp {
  /** The App's folder name under apps/, for example "funeral". */
  readonly name: string;
  readonly config: AppConfig;
}

export interface Sources {
  /** The text of a repo-relative file, or null when it cannot be read. */
  read(path: string): string | null;
  /** The SHA-256 that docs/sources.md lists for a repo-relative path, or null. */
  sha256(path: string): string | null;
}

export async function loadMcpApps(root: string): Promise<McpApp[]> {
  const out: McpApp[] = [];
  for (const rel of globSync("apps/*/src/config.ts", { cwd: root }).map((p) => p.replaceAll("\\", "/")).sort()) {
    const mod = (await import(pathToFileURL(join(root, rel)).href)) as { config?: AppConfig };
    if (mod.config === undefined) throw new Error(`${rel} must export "config"`);
    out.push({ name: rel.split("/")[1]!, config: mod.config });
  }
  return out;
}

export function repoSources(root: string): Sources {
  const read = (path: string): string | null => {
    try {
      return readFileSync(join(root, ...path.split("/")), "utf8");
    } catch {
      return null;
    }
  };
  let hashes: Map<string, string> | null = null;
  return {
    read,
    sha256(path) {
      if (hashes === null) hashes = new Map((parseManifest(read(MANIFEST_PATH) ?? "").entries).map((e) => [e.path, e.sha256]));
      return hashes.get(path) ?? null;
    },
  };
}
