// Finds the packs every app registers in apps/<app>/packs/index.ts.
import { globSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { RulePack } from "../src/types.ts";

export const REGISTRY_GLOB = "apps/*/packs/index.ts";

export async function loadRegisteredPacks(root: string): Promise<RulePack[]> {
  const files = globSync(REGISTRY_GLOB, { cwd: root }).sort();
  const packs: RulePack[] = [];
  for (const rel of files) {
    const mod = (await import(pathToFileURL(join(root, rel)).href)) as { packs?: unknown };
    if (!Array.isArray(mod.packs)) {
      throw new Error(`${rel} must export "packs" as an array`);
    }
    packs.push(...(mod.packs as RulePack[]));
  }
  return packs;
}
