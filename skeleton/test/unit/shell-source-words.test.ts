// Spec 03, source scans of the Shell and the Apps (R1.6, R8.4, R8.5).
import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const read = (rel: string) => readFileSync(ROOT + rel, "utf8");
const shellFiles = globSync("skeleton/browser/**/*.{ts,css}", { cwd: ROOT });
const appFiles = globSync("apps/*/src/**/*.ts", { cwd: ROOT });

describe("Source scans", () => {
  it("R1.6: no file under skeleton/browser holds an app word", () => {
    expect(shellFiles.length).toBeGreaterThan(5);
    for (const f of shellFiles) expect(read(f), f).not.toMatch(/funeral|casket|embalm|posting|employer|salary|wage/i);
  });
  it("R8.4: no Shell or App source touches storage, cookies, location or history", () => {
    for (const f of [...shellFiles, ...appFiles]) {
      expect(read(f), f).not.toMatch(/localStorage|sessionStorage|indexedDB|\.cookie\b|window\.location|document\.location|\blocation\.(href|assign|replace|search|hash)|\bhistory\.|\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|innerHTML|outerHTML|insertAdjacentHTML/);
    }
  });
  it("R8.5: no Shell or App source calls console", () => {
    for (const f of [...shellFiles, ...appFiles]) expect(read(f), f).not.toMatch(/\bconsole\s*\./);
  });
});