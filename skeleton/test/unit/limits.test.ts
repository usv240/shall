// Tests for the limit constants of spec 02-intake-and-extraction (tasks.md sub-task 6.1).
// The expected values are read from the "Limits" table in requirements.md, so no value is retyped here.
//
// Mapping:
// | Test | Covers |
// |---|---|
// | "Limits: limits.ts exports exactly the constants of the Limits table" | Limits table |
// | "Limits: <name> equals the Limits table" | Limits table, one test per row |
// | "Limits: MAX_IMAGE_BYTES is below TEXTRACT_SYNC_MAX_BYTES" | Limits, Textract source note (D2) |
// | "Limits: MAX_PHOTO_LONG_SIDE_PX is below the Textract pixel limit of 10,000" | Limits, Textract source note (D32) |

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as limits from "../../src/intake/limits.ts";

const REPO = fileURLToPath(new URL("../../../", import.meta.url));
const REQUIREMENTS = readFileSync(`${REPO}.kiro/specs/02-intake-and-extraction/requirements.md`, "utf8");

const limitsSection = REQUIREMENTS.slice(REQUIREMENTS.indexOf("## Limits"), REQUIREMENTS.indexOf("## Decisions"));

/** Rows of the Limits table: constant name and the Value cell, as written. */
const rows: readonly { name: string; value: string }[] = [
  ...limitsSection.matchAll(/^\| `([A-Z_]+)` \| (.+?) \| .+? \|\s*$/gm),
].map((m) => ({ name: m[1]!, value: m[2]! }));

const toNumber = (digits: string): number => Number(digits.replace(/,/g, ""));

/**
 * The expected value of one row. A byte size given in brackets, such as "4 MB (4,194,304 bytes)", is
 * the byte count. "80 for http, 443 for https" is the port map. Otherwise it is the first number.
 */
function expectedValue(value: string): unknown {
  const ports = [...value.matchAll(/(\d+) for (https?)\b/g)];
  if (ports.length > 0) return Object.fromEntries(ports.map((m) => [`${m[2]}:`, Number(m[1])]));
  const bytes = /\(([\d,]+) bytes\)/.exec(value);
  if (bytes) return toNumber(bytes[1]!);
  const first = /\d[\d,]*(?:\.\d+)?/.exec(value);
  if (!first) throw new Error(`no number in the Limits value "${value}"`);
  return toNumber(first[0]);
}

describe("Limits: the constants in limits.ts", () => {
  it("Limits: the Limits table in requirements.md has 15 rows", () => {
    expect(rows.length).toBe(15);
  });

  it("Limits: limits.ts exports exactly the constants of the Limits table", () => {
    expect(Object.keys(limits).sort()).toEqual(rows.map((r) => r.name).sort());
  });

  it.each(rows)("Limits: $name equals the Limits table", ({ name, value }) => {
    expect((limits as Record<string, unknown>)[name]).toEqual(expectedValue(value));
  });

  it("Limits: MAX_IMAGE_BYTES is below TEXTRACT_SYNC_MAX_BYTES", () => {
    expect(limits.MAX_IMAGE_BYTES).toBeLessThan(limits.TEXTRACT_SYNC_MAX_BYTES);
  });

  it("Limits: MAX_PHOTO_LONG_SIDE_PX is below the Textract pixel limit of 10,000", () => {
    // The pixel limit is read from the Textract source note under the Limits table.
    const note = /Images may be up to ([\d,]+) pixels on each side/.exec(limitsSection);
    expect(note).not.toBeNull();
    const pixelLimit = toNumber(note![1]!);
    expect(pixelLimit).toBe(10_000);
    expect(limits.MAX_PHOTO_LONG_SIDE_PX).toBeLessThan(pixelLimit);
  });
});
