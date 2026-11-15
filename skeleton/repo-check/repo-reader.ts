import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { RepoReader } from "./types.ts";

/** Reads from an in-memory map of repo-relative paths. Used by property tests. */
export function memoryRepoReader(files: ReadonlyMap<string, Uint8Array>): RepoReader {
  return {
    async read(path) {
      return files.get(path) ?? null;
    },
    async list(dir) {
      const prefix = dir.endsWith("/") ? dir : `${dir}/`;
      const names: string[] = [];
      for (const p of files.keys()) {
        if (p.startsWith(prefix)) {
          const rest = p.slice(prefix.length);
          if (rest !== "" && !rest.includes("/")) names.push(rest);
        }
      }
      return names.sort();
    },
  };
}

/** Reads from the real repository under `root`. */
export function nodeRepoReader(root: string): RepoReader {
  return {
    async read(path) {
      try {
        return new Uint8Array(await readFile(join(root, ...path.split("/"))));
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw e;
      }
    },
    async list(dir) {
      try {
        const entries = await readdir(join(root, ...dir.split("/")), { withFileTypes: true });
        return entries.filter((e) => e.isFile()).map((e) => e.name).sort();
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
        throw e;
      }
    },
  };
}
