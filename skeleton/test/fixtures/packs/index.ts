// Test-only pack registry. loadPacksForTests() adds these to the app packs. No app imports this file.
import type { RulePack } from "../../../src/types.ts";
import { caPayScaleTestPack } from "./ca-432-3-test/index.ts";

export const packs: RulePack[] = [caPayScaleTestPack];
