// P12 of spec 02-intake-and-extraction: error messages are plain (requirements.md revision 6,
// "Correctness properties"; design.md, "Property 12"; tasks.md sub-task 6.1).
// Spec 01 also has a P12. Every title here says "error message" so the two are not confused.
//
// Mapping:
// | Property | Tests | Validates |
// |---|---|---|
// | P12 | "P12: every error message, for each of the 24 codes and each named constant, is plain" | R12.1, R12.3, R12.4 |
// | P12 | "P12: error message counts are digits with comma groups, for any count" | R12.4 |
// | P12 | "P12: error message MB values are whole or rounded down to 1 decimal place, for any byte size" | R12.4 |
// | P12 | "P12: error message templates stay plain with any formatted limit filled in" | R12.1, R12.3, R12.4 |
//
// The Error_Message texts and the constant named for each code are read from the R12.1 table in
// requirements.md. The forbidden words come from spec 01's own checker in skeleton/src/words.ts.
// No shared generator in skeleton/test/arbitraries.ts gives codes or limit values, so this file
// builds its own from the R12.1 table. Every property uses the default run count.
//
// This file holds no literal U+2013, U+2014 or U+2212 character (D52). The em dash is built with an escape.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import * as limits from "../../src/intake/limits.ts";
import type { IntakeErrorCode, LimitKey } from "../../src/intake/ports.ts";
import { containsForbiddenWord } from "../../src/words.ts";
import { MESSAGES, formatCount, formatMb, intakeError } from "../../src/intake/intake-errors.ts";

const REPO = fileURLToPath(new URL("../../../", import.meta.url));
const REQUIREMENTS = readFileSync(`${REPO}.kiro/specs/02-intake-and-extraction/requirements.md`, "utf8");
const R12 = REQUIREMENTS.slice(REQUIREMENTS.indexOf("### Requirement 12"), REQUIREMENTS.indexOf("### Requirement 13"));

const EM_DASH = "\u2014";
const EMOJI = /\p{Extended_Pictographic}/u;
const COUNT_FORM = /^(?:0|[1-9]\d{0,2}(?:,\d{3})*)$/;
const MB_FORM = /^(?:0|[1-9]\d*)(?:\.\d)?$/;
const MB = 1_048_576;

interface Row {
  readonly code: IntakeErrorCode;
  readonly text: string;
  readonly keys: readonly LimitKey[];
}

const rows: readonly Row[] = [...R12.matchAll(/^\s*\| `([a-z_]+)` \| (.+?) \| (.+?) \|\s*$/gm)].map((m) => ({
  code: m[1] as IntakeErrorCode,
  text: m[2]!,
  keys: [...m[3]!.matchAll(/`([A-Z_]+)`/g)].map((k) => k[1] as LimitKey),
}));

/** A byte constant is written in MB; every other constant is a count (R12.4). */
const isBytes = (key: LimitKey) => key.endsWith("_BYTES");

/** Every (code, constant) pair the table allows, and each code with no constant on its own. */
const cases: readonly { code: IntakeErrorCode; key: LimitKey | undefined }[] = rows.flatMap<{ code: IntakeErrorCode; key: LimitKey | undefined }>((r) =>
  r.keys.length === 0 ? [{ code: r.code, key: undefined }] : r.keys.map((key) => ({ code: r.code, key })),
);

/** The plain-text rules every Error_Message keeps. */
function expectPlain(message: string): void {
  expect(message.includes(EM_DASH), "em dash").toBe(false);
  expect(message.includes("!"), "exclamation mark").toBe(false);
  expect(EMOJI.test(message), "emoji").toBe(false);
  expect(containsForbiddenWord(message), "forbidden word").toBe(false);
  expect(message.includes("<limit>"), "unfilled placeholder").toBe(false);
}

/** The oracle for R12.4 in MB: tenths of an MB, rounded down, in integer arithmetic. */
function expectMb(bytes: number, written: string): void {
  expect(written).toMatch(MB_FORM);
  if (bytes % MB === 0) {
    expect(written).toBe(String(bytes / MB));
  } else {
    const tenths = Math.floor((bytes * 10) / MB);
    expect(Math.round(Number(written) * 10)).toBe(tenths);
  }
}

describe("P12: error messages are plain", () => {
  it("P12: the R12.1 table read from requirements.md has 24 error message rows", () => {
    expect(rows.length).toBe(24);
    expect(Object.keys(MESSAGES).length).toBe(24);
  });

  it("P12: every error message, for each of the 24 codes and each named constant, is plain", () => {
    // **Validates: Requirements 12.1, 12.3, 12.4**
    fc.assert(
      fc.property(fc.constantFrom(...cases), ({ code, key }) => {
        const message = key === undefined ? intakeError(code).message : intakeError(code, key).message;
        expectPlain(message);
        const row = rows.find((r) => r.code === code)!;
        if (key === undefined) {
          expect(message).toBe(row.text);
          return;
        }
        const value = (limits as Record<string, unknown>)[key] as number;
        const written = isBytes(key) ? formatMb(value) : formatCount(value);
        if (isBytes(key)) expectMb(value, written);
        else expect(written).toMatch(COUNT_FORM);
        expect(message).toBe(row.text.replace("<limit>", written));
      }),
    );
  });

  it("P12: error message counts are digits with comma groups, for any count", () => {
    // **Validates: Requirements 12.4**
    fc.assert(
      fc.property(fc.maxSafeNat(), (n) => {
        const written = formatCount(n);
        expect(written).toMatch(COUNT_FORM);
        expect(written.replace(/,/g, "")).toBe(String(n));
      }),
    );
  });

  it("P12: error message MB values are whole or rounded down to 1 decimal place, for any byte size", () => {
    // **Validates: Requirements 12.4**
    // Sizes stay below 1,000 MB. R12.4 does not say whether an MB value of 1,000 or more takes comma
    // groups, and the byte constants are 4 MB and 5 MB.
    fc.assert(
      fc.property(fc.oneof(fc.integer({ min: 0, max: 1_000 * MB - 1 }), fc.integer({ min: 0, max: 999 }).map((n) => n * MB)), (bytes) => {
        expectMb(bytes, formatMb(bytes));
      }),
    );
  });

  it("P12: error message templates stay plain with any formatted limit filled in", () => {
    // **Validates: Requirements 12.1, 12.3, 12.4**
    const templated = rows.filter((r) => r.keys.length > 0);
    const arbCase = fc.constantFrom(...templated).chain((row) =>
      fc.record({
        row: fc.constant(row),
        key: fc.constantFrom(...row.keys),
        count: fc.maxSafeNat(),
        bytes: fc.integer({ min: 0, max: 1_000 * MB - 1 }),
      }),
    );
    fc.assert(
      fc.property(arbCase, ({ row, key, count, bytes }) => {
        const written = isBytes(key) ? formatMb(bytes) : formatCount(count);
        const message = MESSAGES[row.code].replace("<limit>", written);
        expectPlain(message);
        expect(message.startsWith(row.text.slice(0, row.text.indexOf("<limit>")))).toBe(true);
      }),
    );
  });
});
