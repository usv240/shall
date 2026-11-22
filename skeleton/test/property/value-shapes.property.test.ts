// Property tests for P15, "Value shapes admit no conversion" (requirements.md R11 with D9 and D68;
// design.md, "Property 15"). Task 13.1 of tasks.md.
//
// | Property | Test | Validates |
// |---|---|---|
// | P15 | "P15: for every value type and every generated value, fitsShape agrees with the R11 oracle" | R11.1 to R11.7 |
// | P15 | "P15: a numeric string, "true", a bare number, a string, a value with an extra key or a value of another type never fits a type whose rules it breaks" | R11.1 to R11.7 |
//
// **Validates: Requirements 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7**
//
// The oracle below is written from the words of R11.1 to R11.6, criterion by criterion. It shares no
// code with the design or with the oracle in arbitraries-intake.test.ts. The state codes are read
// from requirements.md, "State codes", by ../state-codes.ts. The length limit is MAX_DOCUMENT_CHARS
// from limits.ts. Both properties use the default run count.
//
// This file holds no literal U+2013, U+2014 or U+2212 character (D52).

import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { MAX_DOCUMENT_CHARS } from "../../src/intake/limits.ts";
import { fitsShape } from "../../src/intake/value-shapes.ts";
import type { FieldType } from "../../src/types.ts";
import { arbNearValue, arbNumericString, arbValueFor, arbWithExtraKey, type ObjectFieldType } from "../arbitraries.ts";
import { STATE_CODES } from "../state-codes.ts";

const FIELD_TYPES: readonly FieldType[] = ["text", "money", "money_range", "number", "boolean", "list", "location"];
const OBJECT_TYPES: readonly ObjectFieldType[] = ["money", "money_range", "location"];

// ---------- The R11 oracle ----------

/** R11.6: "an object" is a value that is not null and not an array. */
function isObject(v: unknown): v is Record<string, unknown> {
  if (v === null) return false;
  if (Array.isArray(v)) return false;
  return typeof v === "object";
}

/** Whether the object has this key. A key whose value is null is present (R11.6). */
const has = (o: Record<string, unknown>, key: string): boolean => Object.prototype.hasOwnProperty.call(o, key);

/** The object has every required key, and no key that is neither required nor optional. */
function hasKeys(o: Record<string, unknown>, required: readonly string[], optional: readonly string[]): boolean {
  for (const key of required) if (!has(o, key)) return false;
  for (const key of Object.keys(o)) if (!required.includes(key) && !optional.includes(key)) return false;
  return true;
}

/** A character with the Unicode White_Space property. */
const isWhiteSpaceChar = (c: string): boolean => /^\p{White_Space}$/u.test(c);

/** R11.1: a string of at most MAX_DOCUMENT_CHARS UTF-16 code units with a character outside White_Space. */
function oracleText(v: unknown): boolean {
  if (typeof v !== "string") return false;
  if (v.length > MAX_DOCUMENT_CHARS) return false;
  for (const c of v) if (!isWhiteSpaceChar(c)) return true;
  return false;
}

/** R11.2: exactly the keys amount and currency; amount finite, 0 or more, not -0; currency "USD". */
function oracleMoney(v: unknown): boolean {
  if (!isObject(v)) return false;
  if (!hasKeys(v, ["amount", "currency"], [])) return false;
  const amount = v.amount;
  if (typeof amount !== "number") return false;
  if (!Number.isFinite(amount)) return false;
  if (amount < 0) return false;
  if (Object.is(amount, -0)) return false;
  return v.currency === "USD";
}

/** The 6 strings R11.3 allows for period. */
const PERIODS = ["hour", "day", "week", "month", "year", "once"];

/** R11.3: keys min and max, optional period, no other key; min and max fit money; min.amount no more than max.amount. */
function oracleMoneyRange(v: unknown): boolean {
  if (!isObject(v)) return false;
  if (!hasKeys(v, ["min", "max"], ["period"])) return false;
  if (!oracleMoney(v.min) || !oracleMoney(v.max)) return false;
  const min = (v.min as { amount: number }).amount;
  const max = (v.max as { amount: number }).amount;
  if (min > max) return false;
  if (has(v, "period")) return typeof v.period === "string" && PERIODS.includes(v.period);
  return true;
}

/** R11.4, number: a finite number that is not negative zero. */
const oracleNumber = (v: unknown): boolean => typeof v === "number" && Number.isFinite(v) && !Object.is(v, -0);

/** R11.4, boolean: the value true or the value false. */
const oracleBoolean = (v: unknown): boolean => v === true || v === false;

/** R11.4, list: an array of 1 or more items, every item fitting text. */
function oracleList(v: unknown): boolean {
  if (!Array.isArray(v)) return false;
  if (v.length < 1) return false;
  for (let i = 0; i < v.length; i++) if (!oracleText(v[i])) return false;
  return true;
}

/** R11.5: key text, optional state, no other key; text fits text; state one of the 51 codes. */
function oracleLocation(v: unknown): boolean {
  if (!isObject(v)) return false;
  if (!hasKeys(v, ["text"], ["state"])) return false;
  if (!oracleText(v.text)) return false;
  if (has(v, "state")) return typeof v.state === "string" && STATE_CODES.includes(v.state);
  return true;
}

/** R11.7: the value is checked only against the shape of its own type, with no conversion. */
function oracle(type: FieldType, v: unknown): boolean {
  switch (type) {
    case "text":
      return oracleText(v);
    case "money":
      return oracleMoney(v);
    case "money_range":
      return oracleMoneyRange(v);
    case "number":
      return oracleNumber(v);
    case "boolean":
      return oracleBoolean(v);
    case "list":
      return oracleList(v);
    case "location":
      return oracleLocation(v);
  }
}

// ---------- Generators ----------

/** Values of every type, near misses of every type, numeric strings, extra keys and any value at all. */
const arbAnyValue: fc.Arbitrary<unknown> = fc.oneof(
  ...FIELD_TYPES.map((t) => arbValueFor(t)),
  ...FIELD_TYPES.map((t) => arbNearValue(t)),
  arbNumericString,
  ...OBJECT_TYPES.map((t) => arbWithExtraKey(t)),
  fc.constantFrom("true", "false"),
  fc.anything(),
);

const others = (t: FieldType): FieldType[] => FIELD_TYPES.filter((u) => u !== t);

/** A value and the types it must not fit, by the near misses R11.7 names and the rest of R11. */
const arbMustNotFit: fc.Arbitrary<{ readonly value: unknown; readonly types: readonly FieldType[] }> = fc.oneof(
  // A numeric string fits text, and no other type.
  arbNumericString.map((value) => ({ value, types: others("text") })),
  // "true" and "false" are strings, so they fit text, and not boolean or any other type.
  fc.constantFrom("true", "false").map((value) => ({ value, types: others("text") })),
  // A bare number fits number only, so not money, money_range or any other type.
  arbValueFor("number").map((value) => ({ value, types: others("number") })),
  // A string that fits text is not a location, money or any other type.
  arbValueFor("text").map((value) => ({ value, types: others("text") })),
  // A value of an object type with one key its shape does not allow fits no type.
  ...OBJECT_TYPES.map((t) => arbWithExtraKey(t).map((value) => ({ value, types: FIELD_TYPES }))),
  // A value that fits one type fits no other type: no two shapes of R11 share a value.
  fc.constantFrom(...FIELD_TYPES).chain((t) => arbValueFor(t).map((value) => ({ value, types: others(t) }))),
);

// ---------- Properties ----------

describe("P15: value shapes admit no conversion", () => {
  it("P15: for every value type and every generated value, fitsShape agrees with the R11 oracle", () => {
    fc.assert(
      fc.property(arbAnyValue, (v) => {
        for (const t of FIELD_TYPES) expect(fitsShape(t, v), t).toBe(oracle(t, v));
      }),
    );
  });

  it('P15: a numeric string, "true", a bare number, a string, a value with an extra key or a value of another type never fits a type whose rules it breaks', () => {
    fc.assert(
      fc.property(arbMustNotFit, ({ value, types }) => {
        for (const t of types) {
          // The oracle agrees, so this case is a rule of R11 and not a guess of the test.
          expect(oracle(t, value), `oracle ${t}`).toBe(false);
          expect(fitsShape(t, value), t).toBe(false);
        }
      }),
    );
  });
});
