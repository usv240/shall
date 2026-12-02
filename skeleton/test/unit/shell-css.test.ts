// Spec 03, the styles (R2.7, R2.9, R2.10).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "../../browser/app-config.ts";

const CSS = readFileSync(new URL("../../browser/shell.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const rules = [...CSS.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => ({ sel: m[1]!.trim(), decls: m[2]!.split(";").map((d) => d.trim()).filter(Boolean) }));
const expand = (hex: string) => (hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join("")}` : hex);

describe("Styles", () => {
  it("R2.7: body text is 16px or more with line height 1.5 or more", () => {
    const body = rules.find((r) => r.sel === "body")!;
    expect(body.decls).toContain("font-size: 1rem");
    expect(body.decls).toContain("line-height: 1.5");
    for (const r of rules) {
      for (const d of r.decls) {
        const fs = /^font-size:\s*([0-9.]+)(rem|em|px)$/.exec(d);
        if (fs) expect(fs[2] === "px" ? Number(fs[1]) >= 16 : Number(fs[1]) >= 1, `${r.sel} ${d}`).toBe(true);
        else if (d.startsWith("font-size")) throw new Error(`font-size in an unknown unit: ${d}`);
        const lh = /^line-height:\s*([0-9.]+)$/.exec(d);
        if (lh) expect(Number(lh[1]), `${r.sel} ${d}`).toBeGreaterThanOrEqual(1.5);
        else if (d.startsWith("line-height")) throw new Error(`line-height not unitless: ${d}`);
      }
    }
  });
  it("R2.9: every text colour meets 4.5 to 1 and every border colour 3 to 1", () => {
    let checked = 0;
    for (const r of rules) {
      const onAccent = r.decls.some((d) => /^background(-color)?:\s*var\(--accent\)/.test(d));
      for (const d of r.decls) {
        for (const hex of d.match(/#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b/g) ?? []) {
          const h = expand(hex);
          if (/^color:/.test(d)) {
            checked++;
            if (onAccent) expect(h.toUpperCase(), r.sel).toBe("#FFFFFF");
            else expect(contrastRatio(h, "#FFFFFF"), `${r.sel} ${d}`).toBeGreaterThanOrEqual(4.5);
          } else if (/^(border|outline)/.test(d)) {
            checked++;
            expect(contrastRatio(h, "#FFFFFF"), `${r.sel} ${d}`).toBeGreaterThanOrEqual(3);
          } else if (/^background/.test(d)) {
            expect(h.toUpperCase(), `${r.sel} ${d}`).toBe("#FFFFFF");
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(5);
  });
  it("R2.10: the styles hold no animation or transition", () => {
    expect(CSS).not.toMatch(/transition|animation|@keyframes/i);
  });
});