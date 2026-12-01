// Value_Shapes (design.md, "Value shapes (value-shapes.ts)"; R11.1 to R11.7, D9, D68).
// Says whether a found value fits the shape of its Field's value type. No conversion runs first, so a
// numeric string is not a number and the string "true" is not a boolean (R11.7).
//
// This file holds no literal U+2013, U+2014 or U+2212 character (D52).

import type { FieldType } from "../types.ts";
import { MAX_DOCUMENT_CHARS } from "./limits.ts";

/**
 * The 51 values R11.5 accepts for `state`: the 50 US Postal Service state codes, then "DC".
 * This list is copied exactly, in the same order, from the one fenced code block in the section
 * "State codes" of .kiro/specs/02-intake-and-extraction/requirements.md (D68). Product code runs in
 * the browser and on the server, so it cannot read that file. The tests read the file and check
 * every code against this list.
 * Exported for test verification only (D68).
 */
export const STATE_CODES: ReadonlySet<string> = new Set([
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
  "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
  "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
  "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
  "DC",
]);

/** The 6 strings R11.3 accepts for `period`. */
const PERIODS: ReadonlySet<string> = new Set(["hour", "day", "week", "month", "year", "once"]);

/** A character outside the Unicode White_Space property. U+0085 is White_Space and U+FEFF is not. */
const NON_WHITE_SPACE = /[^\p{White_Space}]/u;

/** R11.6: an object is a value that is not null and not an array. */
function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * The object has every required key and no key outside the required and optional ones. Keys are read
 * with Object.keys, so key order does not matter. An optional key whose value is null is present (R11.6).
 */
function hasOnlyKeys(o: Record<string, unknown>, required: readonly string[], optional: readonly string[]): boolean {
  const keys = Object.keys(o);
  for (const key of required) if (!keys.includes(key)) return false;
  for (const key of keys) if (!required.includes(key) && !optional.includes(key)) return false;
  return true;
}

/** R11.1: a string of at most MAX_DOCUMENT_CHARS UTF-16 code units with a character outside White_Space. */
function fitsText(v: unknown): boolean {
  return typeof v === "string" && v.length <= MAX_DOCUMENT_CHARS && NON_WHITE_SPACE.test(v);
}

/** R11.4: a finite number that is not negative zero. */
function fitsNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && !Object.is(v, -0);
}

/** R11.2: exactly the keys amount and currency; amount finite, 0 or more, not -0; currency "USD". */
function fitsMoney(v: unknown): v is { amount: number; currency: "USD" } {
  if (!isPlainObject(v) || !hasOnlyKeys(v, ["amount", "currency"], [])) return false;
  return fitsNumber(v.amount) && v.amount >= 0 && v.currency === "USD";
}

/** R11.3: keys min and max, optional period, no other key; min.amount no more than max.amount. */
function fitsMoneyRange(v: unknown): boolean {
  if (!isPlainObject(v) || !hasOnlyKeys(v, ["min", "max"], ["period"])) return false;
  if (!fitsMoney(v.min) || !fitsMoney(v.max)) return false;
  if (v.min.amount > v.max.amount) return false;
  if (Object.keys(v).includes("period")) return typeof v.period === "string" && PERIODS.has(v.period);
  return true;
}

/** R11.4: an array of 1 or more items, each fitting text. */
function fitsList(v: unknown): boolean {
  return Array.isArray(v) && v.length >= 1 && v.every(fitsText);
}

/** R11.5: key text, optional state, no other key; text fits text; state is one of the 51 codes. */
function fitsLocation(v: unknown): boolean {
  if (!isPlainObject(v) || !hasOnlyKeys(v, ["text"], ["state"])) return false;
  if (!fitsText(v.text)) return false;
  if (Object.keys(v).includes("state")) return typeof v.state === "string" && STATE_CODES.has(v.state);
  return true;
}

/** Whether a found value fits the Value_Shape of the given type, with no conversion first (R11.7). */
export function fitsShape(type: FieldType, v: unknown): boolean {
  switch (type) {
    case "text":
      return fitsText(v);
    case "money":
      return fitsMoney(v);
    case "money_range":
      return fitsMoneyRange(v);
    case "number":
      return fitsNumber(v);
    case "boolean":
      return v === true || v === false;
    case "list":
      return fitsList(v);
    case "location":
      return fitsLocation(v);
  }
}
