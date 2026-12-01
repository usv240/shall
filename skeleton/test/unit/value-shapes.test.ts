// Example tests for the Value_Shapes of spec 02-intake-and-extraction (requirements.md R11 with D9 and
// D68; design.md, "Value shapes (value-shapes.ts)"). Task 13.1 of tasks.md.
//
// Mapping:
// | Test | Covers |
// |---|---|
// | "R11.1: a text of only White_Space ..." | R11.1, whitespace-only text |
// | "R11.1: a text of MAX_DOCUMENT_CHARS + 1 UTF-16 code units ..." | R11.1, 200,001 units |
// | "R11.2: an amount of -0 ..." | R11.2, `-0` |
// | "R11.2: a currency other than "USD" ..." | R11.2, currency |
// | "R11.2: money with an extra key ..." | R11.2, extra key |
// | "R11.3: a min above the max ..." | R11.3, min above max |
// | "R11.3: a period of null ..." | R11.3 and R11.6, `period: null` |
// | "R11.3: the period "<p>" fits money_range" | R11.3, one test per period |
// | "R11.4: -0 does not fit number ..." | R11.4, `-0` |
// | "R11.4: NaN and the infinities ..." | R11.4, `NaN` |
// | "R11.4: only true and false fit boolean" | R11.4, boolean |
// | "R11.4: an empty list ..." | R11.4, empty list |
// | "R11.5: the State codes section ..." | R11.5, the list read from requirements.md (D68) |
// | "R11.5: a state in lower case ..." | R11.5, `state: "dc"` |
// | "R11.5: state "DC" fits location" | R11.5, "DC" |
// | "R11.5: state "<code>" fits location" | R11.5, one test per state code |
// | "R11.5: the product state code list equals the requirements.md list, in the same order" | R11.5, D68 |
// | "R11.6: null is not an object ..." | R11.6, null |
// | "R11.6: an array is not an object ..." | R11.6, arrays |
// | "R11.6: an optional key whose value is null ..." | R11.6, null optional key |
// | "R11.7: the numeric string "85000" ..." | R11.7, "85000" |
// | "R11.7: the string "true" ..." | R11.7, "true" |
// | "R11.7: a bare number does not fit money" | R11.7, bare number for `money` |
// | "R11.7: a string does not fit location" | R11.7, string for `location` |
//
// The state codes are read from requirements.md, "State codes", by ../state-codes.ts. The 6 periods
// are the 6 strings written in R11.3. The length limit is MAX_DOCUMENT_CHARS from limits.ts.
//
// This file holds no literal U+2013, U+2014 or U+2212 character (D52). Special characters are escapes.

import { describe, expect, it } from "vitest";
import { MAX_DOCUMENT_CHARS } from "../../src/intake/limits.ts";
import { fitsShape } from "../../src/intake/value-shapes.ts";
import type { FieldType } from "../../src/types.ts";
import { STATE_CODES } from "../state-codes.ts";

const FIELD_TYPES: readonly FieldType[] = ["text", "money", "money_range", "number", "boolean", "list", "location"];
const PERIODS = ["hour", "day", "week", "month", "year", "once"];
const usd = (amount: number) => ({ amount, currency: "USD" });

describe("R11: value shapes", () => {
  it("R11.1: a text of only White_Space does not fit text, and a text with one other character does", () => {
    for (const v of ["", " ", "\t\n\r", "\u00A0\u3000", "\u2028\u2029", "\u0085"]) expect(fitsShape("text", v), JSON.stringify(v)).toBe(false);
    expect(fitsShape("text", " a ")).toBe(true);
    // U+FEFF is not White_Space, so a text of only U+FEFF has a character outside White_Space.
    expect(fitsShape("text", "\uFEFF")).toBe(true);
  });

  it("R11.1: a text of MAX_DOCUMENT_CHARS + 1 UTF-16 code units does not fit text, and one of MAX_DOCUMENT_CHARS units does", () => {
    expect(fitsShape("text", "a".repeat(MAX_DOCUMENT_CHARS + 1))).toBe(false);
    expect(fitsShape("text", "a".repeat(MAX_DOCUMENT_CHARS))).toBe(true);
    // U+10400 is 2 UTF-16 code units, so this text has MAX_DOCUMENT_CHARS + 1 units.
    expect(fitsShape("text", `${"a".repeat(MAX_DOCUMENT_CHARS - 1)}\u{10400}`)).toBe(false);
  });

  it("R11.2: an amount of -0 does not fit money, and an amount of 0 does", () => {
    expect(fitsShape("money", { amount: -0, currency: "USD" })).toBe(false);
    expect(fitsShape("money", { amount: 0, currency: "USD" })).toBe(true);
    expect(fitsShape("money", { amount: 1200.5, currency: "USD" })).toBe(true);
    expect(fitsShape("money", { amount: -1, currency: "USD" })).toBe(false);
  });

  it('R11.2: a currency other than "USD" does not fit money', () => {
    for (const currency of ["usd", "EUR", "US$", "$", "", " USD", null, 840]) {
      expect(fitsShape("money", { amount: 1200, currency }), String(currency)).toBe(false);
    }
  });

  it("R11.2: money with an extra key does not fit, and money without currency does not either", () => {
    expect(fitsShape("money", { amount: 1200, currency: "USD", period: "year" })).toBe(false);
    expect(fitsShape("money", { amount: 1200, currency: "USD", note: null })).toBe(false);
    expect(fitsShape("money", { amount: 1200 })).toBe(false);
  });

  it("R11.3: a min above the max does not fit money_range, and a min equal to the max does", () => {
    expect(fitsShape("money_range", { min: usd(60000), max: usd(50000) })).toBe(false);
    expect(fitsShape("money_range", { min: usd(50000), max: usd(50000) })).toBe(true);
    expect(fitsShape("money_range", { min: usd(50000), max: usd(60000) })).toBe(true);
  });

  it("R11.3: a period of null, or a period outside the 6 strings, does not fit money_range", () => {
    expect(fitsShape("money_range", { min: usd(5), max: usd(6), period: null })).toBe(false);
    for (const period of ["yearly", "Year", "hourly", "", 1]) {
      expect(fitsShape("money_range", { min: usd(5), max: usd(6), period }), String(period)).toBe(false);
    }
  });

  it.each(PERIODS)('R11.3: the period "%s" fits money_range', (period) => {
    expect(fitsShape("money_range", { min: usd(50000), max: usd(60000), period })).toBe(true);
  });

  it("R11.4: -0 does not fit number, and 0 and negative numbers do", () => {
    expect(fitsShape("number", -0)).toBe(false);
    expect(fitsShape("number", 0)).toBe(true);
    expect(fitsShape("number", -5)).toBe(true);
  });

  it("R11.4: NaN and the infinities do not fit number", () => {
    for (const v of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) expect(fitsShape("number", v), String(v)).toBe(false);
  });

  it("R11.4: only true and false fit boolean", () => {
    expect(fitsShape("boolean", true)).toBe(true);
    expect(fitsShape("boolean", false)).toBe(true);
    for (const v of [0, 1, null, "false", "yes"]) expect(fitsShape("boolean", v), String(v)).toBe(false);
  });

  it("R11.4: an empty list does not fit list, and a list with a blank item does not either", () => {
    expect(fitsShape("list", [])).toBe(false);
    expect(fitsShape("list", ["Casket", " "])).toBe(false);
    expect(fitsShape("list", ["Casket", 5])).toBe(false);
    expect(fitsShape("list", ["Casket", "Urn"])).toBe(true);
  });

  it('R11.5: the State codes section of requirements.md lists 51 unique codes, ending with "DC"', () => {
    expect(STATE_CODES.length).toBe(51);
    expect(new Set(STATE_CODES).size).toBe(51);
    expect(STATE_CODES.at(-1)).toBe("DC");
    for (const code of STATE_CODES) expect(code, code).toMatch(/^[A-Z]{2}$/);
  });

  it('R11.5: a state in lower case, such as "dc", does not fit location', () => {
    expect(fitsShape("location", { text: "Washington, DC", state: "dc" })).toBe(false);
    for (const code of STATE_CODES) expect(fitsShape("location", { text: "Main office", state: code.toLowerCase() }), code).toBe(false);
    expect(fitsShape("location", { text: "Main office", state: "XX" })).toBe(false);
  });

  it('R11.5: state "DC" fits location, and so does a location with no state', () => {
    expect(fitsShape("location", { text: "Washington, DC", state: "DC" })).toBe(true);
    expect(fitsShape("location", { text: "Washington, DC" })).toBe(true);
  });

  it.each(STATE_CODES)('R11.5: state "%s" fits location', (state) => {
    expect(fitsShape("location", { text: "Main office", state })).toBe(true);
  });

  it("R11.5: the product state code list equals the requirements.md list, in the same order", async () => {
    // STATE_CODES is read from requirements.md by ../state-codes.ts. The product keeps its own copy
    // in skeleton/src/intake/value-shapes.ts, so it does not read that file in the browser.
    // This test catches an extra code, such as "PR", that the other tests miss (D68).
    const { STATE_CODES: PRODUCT_CODES } = await import("../../src/intake/value-shapes.ts");
    expect(Array.from(PRODUCT_CODES)).toEqual(STATE_CODES);
  });

  it("R11.6: null is not an object for money, money_range and location", () => {
    for (const t of ["money", "money_range", "location"] as const) expect(fitsShape(t, null), t).toBe(false);
  });

  it("R11.6: an array is not an object for money, money_range and location, even with the right keys", () => {
    expect(fitsShape("money", [1200, "USD"])).toBe(false);
    expect(fitsShape("money", Object.assign([], { amount: 1200, currency: "USD" }))).toBe(false);
    expect(fitsShape("money_range", Object.assign([], { min: usd(5), max: usd(6) }))).toBe(false);
    expect(fitsShape("location", Object.assign([], { text: "Seattle" }))).toBe(false);
    expect(fitsShape("location", ["Seattle", "WA"])).toBe(false);
  });

  it("R11.6: an optional key whose value is null is present and does not fit", () => {
    expect(fitsShape("location", { text: "Seattle", state: null })).toBe(false);
    expect(fitsShape("money_range", { min: usd(5), max: usd(6), period: null })).toBe(false);
  });

  it('R11.7: the numeric string "85000" fits text only, and no other type', () => {
    for (const t of FIELD_TYPES) expect(fitsShape(t, "85000"), t).toBe(t === "text");
  });

  it('R11.7: the string "true" does not fit boolean', () => {
    expect(fitsShape("boolean", "true")).toBe(false);
  });

  it("R11.7: a bare number does not fit money", () => {
    expect(fitsShape("money", 85000)).toBe(false);
    expect(fitsShape("money", 0)).toBe(false);
  });

  it("R11.7: a string does not fit location", () => {
    expect(fitsShape("location", "Seattle, WA")).toBe(false);
  });
});
