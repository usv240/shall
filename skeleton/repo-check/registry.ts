// Finds the packs every app registers in apps/<app>/packs/index.ts.
import { globSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { RulePack } from "../src/types.ts";

export const REGISTRY_GLOB = "apps/*/packs/index.ts";
/** Test-only packs. No app imports them. */
export const TEST_REGISTRY = "skeleton/test/fixtures/packs/index.ts";

async function packsFrom(root: string, rel: string): Promise<RulePack[]> {
  const mod = (await import(pathToFileURL(join(root, rel)).href)) as { packs?: unknown };
  if (!Array.isArray(mod.packs)) {
    throw new Error(`${rel} must export "packs" as an array`);
  }
  return mod.packs as RulePack[];
}

export async function loadRegisteredPacks(root: string): Promise<RulePack[]> {
  const packs: RulePack[] = [];
  for (const rel of globSync(REGISTRY_GLOB, { cwd: root }).sort()) packs.push(...(await packsFrom(root, rel)));
  return packs;
}

/** The app packs plus the test-only packs, for the test suite only. */
export async function loadPacksForTests(root: string): Promise<RulePack[]> {
  return [...(await loadRegisteredPacks(root)), ...(await packsFrom(root, TEST_REGISTRY))];
}
