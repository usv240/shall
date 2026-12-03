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
      // Changed in revision 4 (D29) and revision 5 (D35): prefs.ts may name sessionStorage for the 2 flags only; R42.5 checks how.
      const src = f.replaceAll("\\", "/").endsWith("skeleton/browser/prefs.ts") ? read(f).replace(/\bwindow\.sessionStorage\b/g, "") : read(f);
      expect(src, f).not.toMatch(/localStorage|sessionStorage|indexedDB|\.cookie\b|window\.location|document\.location|\blocation\.(href|assign|replace|search|hash)|\bhistory\.|\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|innerHTML|outerHTML|insertAdjacentHTML/);
    }
  });
  it("R42.5: only prefs.ts names browser storage, and only for the Guide flag and the Theme_Flag", () => {
    // Changed in revision 5 (D35): the file is prefs.ts, and it keeps 2 flags.
    const src = read("skeleton/browser/prefs.ts");
    const uses = [...src.matchAll(/window\.sessionStorage\.(\w+)\(([^)]*)\)/g)].map((m) => `${m[1]}(${m[2]})`);
    expect(uses.sort()).toEqual(["getItem(GUIDE_KEY)", "getItem(THEME_KEY)", "removeItem(THEME_KEY)", "setItem(GUIDE_KEY, GUIDE_CLOSED)", "setItem(THEME_KEY, NIGHT)"]);
    expect(src).toMatch(/const GUIDE_KEY = "shall\.guide";/);
    expect(src).toMatch(/const GUIDE_CLOSED = "closed";/);
    expect(src).toMatch(/const THEME_KEY = "shall\.theme";/);
    expect(src).toMatch(/const NIGHT = "night";/);
    // Every use of storage sits in a try block, so a refused storage still lets the Guide close and the theme switch (R42.4, R47.4).
    const count = (src.match(/sessionStorage/g) ?? []).length;
    const inTry = [...src.matchAll(/try \{([^}]*)\} catch/g)].reduce((n, m) => n + (m[1]!.match(/sessionStorage/g) ?? []).length, 0);
    expect(count).toBe(5);
    expect(inTry).toBe(count);
    for (const f of [...shellFiles, ...appFiles].filter((x) => !x.replaceAll("\\", "/").endsWith("skeleton/browser/prefs.ts"))) expect(read(f), f).not.toMatch(/sessionStorage|localStorage|indexedDB/);
  });
  it("R8.5: no Shell or App source calls console", () => {
    for (const f of [...shellFiles, ...appFiles]) expect(read(f), f).not.toMatch(/\bconsole\s*\./);
  });
});
