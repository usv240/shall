// Spec 07 R9.1: every correctness property declared in every spec's design.md has a fast-check test
// whose title starts with "P<n>:" or "P<n> (", in the file this table names. Property IDs repeat
// across specs, so the table maps each spec's IDs to their own files. A property whose spec task is
// deferred is listed with that task, and the test checks the task's box is still open.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROOT } from "./shipped-packs.ts";

type Entry = { file: string; title?: RegExp } | { deferred: string };
const T = "skeleton/test/property/";

const MAP: Record<string, Record<string, Entry>> = {
  "01-rule-pack-format": {
    P1: { file: T + "engine-report.property.test.ts" },
    P2: { file: T + "possible-violation.property.test.ts" },
    P3: { file: T + "evidence-passage.property.test.ts" },
    P4: { file: T + "absence.property.test.ts" },
    P5: { file: T + "verdict-evidence.property.test.ts" },
    P6: { file: T + "review-triggers.property.test.ts" },
    P7: { file: T + "review-triggers.property.test.ts" },
    P8: { file: T + "downgrade.property.test.ts" },
    P9: { file: T + "review-reasons.property.test.ts" },
    P10: { file: T + "validator.property.test.ts" },
    P11: { file: T + "repo-sources.property.test.ts" },
    P12: { file: T + "engine-total.property.test.ts" },
    P13: { file: T + "normalize.property.test.ts" },
    P14: { file: T + "repo-pack-spec.property.test.ts" },
    P15: { file: T + "confirmation.property.test.ts" },
  },
  "02-intake-and-extraction": {
    P1: { file: T + "intake-total.property.test.ts" },
    P2: { file: T + "intake-paste.property.test.ts" },
    P3: { deferred: "16" },
    P4: { deferred: "20" },
    P5: { file: T + "address-policy.property.test.ts" },
    P6: { file: T + "fetch-limits.property.test.ts" },
    P7: { deferred: "14" },
    P8: { file: T + "resolve-found.property.test.ts" },
    P9: { deferred: "14" },
    P10: { deferred: "22" },
    P11: { deferred: "23" },
    P12: { file: T + "intake-errors.property.test.ts" },
    P13: { deferred: "22" },
    P14: { deferred: "30" },
    P15: { file: T + "value-shapes.property.test.ts" },
    P16: { deferred: "15" },
    P17: { file: T + "default-scheme.property.test.ts" },
    P18: { deferred: "17" },
    P19: { deferred: "34" },
    P20: { deferred: "25" },
  },
  "03-checks-on-pasted-text": {
    P1: { file: T + "shell-no-network.property.test.ts" },
    P2: { file: T + "shell-clause-text.property.test.ts" },
    P3: { file: T + "shell-unrelated-text.property.test.ts" },
    P4: { file: T + "shell-offsets.property.test.ts" },
    P5: { file: T + "shipped-packs-valid.property.test.ts" },
    P6: { file: T + "shell-card-wording.property.test.ts" },
    P7: { file: T + "shell-copy.property.test.ts" },
    P8: { file: T + "extract-proves.property.test.ts" },
    P9: { file: T + "extract-statement.property.test.ts" },
    P10: { file: T + "shell-unsure.property.test.ts" },
    P11: { file: T + "shell-disclaimer.property.test.ts" },
    P12: { file: T + "shell-deterministic.property.test.ts" },
    P13: { file: T + "shell-evidence-law.property.test.ts" },
    P14: { file: T + "shell-summary.property.test.ts" },
    P15: { file: T + "normalize-fast-path.property.test.ts" },
    P16: { file: T + "shell-headline.property.test.ts" },
    P17: { file: T + "shell-document-view.property.test.ts" },
    P18: { file: T + "shell-info.property.test.ts" },
    P19: { file: T + "toggletip.property.test.ts" },
    P20: { file: T + "shell-next-step.property.test.ts" },
    P21: { file: T + "shell-section-order.property.test.ts" },
    P22: { file: T + "shell-checklist.property.test.ts" },
  },
  "07-full-kiro-toolbox": {
    P1: { file: T + "mcp-parity.property.test.ts", title: /^P1 \(toolbox\):/ },
    P2: { file: T + "mcp-protocol.property.test.ts", title: /^P2 \(toolbox\):/ },
    P3: { file: T + "mcp-parity.property.test.ts", title: /^P3 \(toolbox\):/ },
    P4: { file: "scripts/test/hook-log.test.ts", title: /^P4 \(toolbox\):/ },
    P5: { file: "apps/pay-range/test/ny-lab-194-b.test.ts", title: /^P5 \(toolbox\):/ },
  },
  "08-field-study-and-two-products": {
    P1: { file: T + "honest-summary.property.test.ts", title: /^P1 \(spec 08\):/ },
    P2: { file: T + "honest-summary.property.test.ts", title: /^P2 \(spec 08\):/ },
    P3: { file: T + "honest-summary.property.test.ts", title: /^P3 \(spec 08\):/ },
    P4: { file: "scripts/test/field-study.test.ts", title: /^P4 \(spec 08\):/ },
    P5: { file: "scripts/test/field-study.test.ts", title: /^P5 \(spec 08\):/ },
    P6: { file: T + "shell-info.property.test.ts", title: /^P6 \(spec 08\):/ },
  },
  "09-public-api-and-hearing": {
    P1: { file: "api/test/check.test.ts", title: /^P1 \(spec 09\):/ },
    P2: { file: "api/test/check.test.ts", title: /^P2 \(spec 09\):/ },
    P3: { file: "api/test/keys.test.ts", title: /^P3 \(spec 09\):/ },
    P4: { file: "skeleton/test/unit/pdf-text.test.ts", title: /^P4 \(spec 09\):/ },
  },
};

const read = (rel: string) => readFileSync(ROOT + rel, "utf8");
/** The P<n> IDs a design declares: "### Property <n>:" headings, or "P<n>" in its property tables and lists. */
function declared(spec: string): Set<string> {
  const d = read(`.kiro/specs/${spec}/design.md`);
  const ids = new Set<string>();
  for (const m of d.matchAll(/^### Property (\d+):/gm)) ids.add(`P${m[1]}`);
  for (const m of d.matchAll(/\bP(\d+)\b/g)) ids.add(`P${m[1]}`);
  return ids;
}
/** Test titles in a file: the first string argument of it(...) or test(...). */
function titles(rel: string): string[] {
  return [...read(rel).matchAll(/\b(?:it|test)\(\s*[`"']([^`"']+)/g)].map((m) => m[1]!);
}

describe("R9.1: every property has a property test", () => {
  for (const [spec, map] of Object.entries(MAP)) {
    it(`R9.1: ${spec}: the table lists exactly the properties its design declares`, () => {
      expect(new Set(Object.keys(map))).toEqual(declared(spec));
    });
    it(`R9.1: ${spec}: each built property has a titled test in its file, and each deferred one an open task`, () => {
      const tasks = read(`.kiro/specs/${spec}/tasks.md`);
      for (const [p, e] of Object.entries(map)) {
        if ("deferred" in e) {
          expect(tasks, `${p} task ${e.deferred}`).toMatch(new RegExp(`^- \\[ \\] ${e.deferred}\\. `, "m"));
          continue;
        }
        const want = e.title ?? new RegExp(`^${p}(:| \\()`);
        expect(titles(e.file).some((t) => want.test(t)), `${spec} ${p} in ${e.file}`).toBe(true);
        expect(read(e.file), `${spec} ${p} in ${e.file} uses fast-check`).toMatch(/fc\.(assert|property)/);
      }
    });
  }
});
