// Spec 03 revision 4: the principles table of the design (R43.1) and the judge audit (R45.3).
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const read = (rel: string) => readFileSync(ROOT + rel, "utf8").replace(/\r\n/g, "\n");

/** The rows of the table under "### Principles and their tests (R43)" in the design. */
function principleRows(): { principle: string; tests: { file: string; title: string }[] }[] {
  const design = read(".kiro/specs/03-checks-on-pasted-text/design.md");
  const at = design.indexOf("### Principles and their tests (R43)");
  expect(at).toBeGreaterThan(-1);
  const section = design.slice(at, design.indexOf("\n### ", at + 1));
  const lines = section.split("\n").filter((l) => l.startsWith("| ")).slice(1);
  return lines.map((l) => {
    const cells = l.split(" | ");
    const test = cells.at(-1)!.replace(/ \|$/, "");
    return { principle: cells[0]!.slice(2), tests: [...test.matchAll(/`([^`]+)` "([^"]+)"/g)].map((m) => ({ file: m[1]!, title: m[2]! })) };
  });
}

describe("R43: principles and their tests", () => {
  it("R43.1: every test the principles table names exists", () => {
    const rows = principleRows();
    const names = rows.map((r) => r.principle).join("\n");
    for (const p of ["visibility of system status", "match with the real world", "recognition rather than recall", "error prevention", "recover from errors", "help and documentation", "2.5.8 target size", "2.4.11 focus not obscured", "contrast", "1.4.10 reflow", "One primary action", "Plain-language results first"]) {
      expect(names, p).toContain(p);
    }
    for (const r of rows) {
      expect(r.tests.length, r.principle).toBeGreaterThan(0);
      for (const t of r.tests) {
        expect(existsSync(ROOT + t.file), t.file).toBe(true);
        expect(read(t.file), `${t.file}: ${t.title}`).toContain(t.title);
      }
    }
  });
});