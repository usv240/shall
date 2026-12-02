// Finds the Apps and their Shipped_Packs for the spec 03 tests. The skeleton never imports an App;
// only the test suite does, the same way repo-check/registry.ts finds apps/*/packs/index.ts.
import { globSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { ExtractionPlan } from "../src/extract/plan.ts";
import type { RulePack } from "../src/types.ts";

export interface LoadedShippedPack {
  readonly pack: RulePack;
  readonly plan: ExtractionPlan;
}

/** Every `shipped` entry of every apps/<app>/packs/index.ts, in path order. Empty while there is none. */
export async function loadShippedPacks(root: string): Promise<LoadedShippedPack[]> {
  const out: LoadedShippedPack[] = [];
  for (const rel of globSync("apps/*/packs/index.ts", { cwd: root }).sort()) {
    const mod = (await import(pathToFileURL(join(root, rel)).href)) as { shipped?: unknown };
    if (!Array.isArray(mod.shipped)) throw new Error(`${rel} must export "shipped" as an array`);
    out.push(...(mod.shipped as LoadedShippedPack[]));
  }
  return out;
}
/** Every `config` of every apps/<app>/src/config.ts, in path order. Empty while there is none. */
export async function loadApps(root: string): Promise<import("../browser/app-config.ts").AppConfig[]> {
  const out: import("../browser/app-config.ts").AppConfig[] = [];
  for (const rel of globSync("apps/*/src/config.ts", { cwd: root }).sort()) {
    const mod = (await import(pathToFileURL(join(root, rel)).href)) as { config?: unknown };
    if (mod.config === undefined) throw new Error(`${rel} must export "config"`);
    out.push(mod.config as import("../browser/app-config.ts").AppConfig);
  }
  return out;
}