// State names (spec 03 design, "State names"; R11.5, D6). Only a full state name sets a state.
import { foldForSearch } from "../normalize.ts";

export const US_STATES: readonly (readonly [name: string, code: string])[] = [
  ["Alabama", "AL"], ["Alaska", "AK"], ["Arizona", "AZ"], ["Arkansas", "AR"], ["California", "CA"],
  ["Colorado", "CO"], ["Connecticut", "CT"], ["Delaware", "DE"], ["Florida", "FL"], ["Georgia", "GA"],
  ["Hawaii", "HI"], ["Idaho", "ID"], ["Illinois", "IL"], ["Indiana", "IN"], ["Iowa", "IA"],
  ["Kansas", "KS"], ["Kentucky", "KY"], ["Louisiana", "LA"], ["Maine", "ME"], ["Maryland", "MD"],
  ["Massachusetts", "MA"], ["Michigan", "MI"], ["Minnesota", "MN"], ["Mississippi", "MS"], ["Missouri", "MO"],
  ["Montana", "MT"], ["Nebraska", "NE"], ["Nevada", "NV"], ["New Hampshire", "NH"], ["New Jersey", "NJ"],
  ["New Mexico", "NM"], ["New York", "NY"], ["North Carolina", "NC"], ["North Dakota", "ND"], ["Ohio", "OH"],
  ["Oklahoma", "OK"], ["Oregon", "OR"], ["Pennsylvania", "PA"], ["Rhode Island", "RI"], ["South Carolina", "SC"],
  ["South Dakota", "SD"], ["Tennessee", "TN"], ["Texas", "TX"], ["Utah", "UT"], ["Vermont", "VT"],
  ["Virginia", "VA"], ["Washington", "WA"], ["West Virginia", "WV"], ["Wisconsin", "WI"], ["Wyoming", "WY"],
];

const WORD_CHAR = /[\p{L}\p{N}]/u;
const DC_NAMES = ["dc", "d.c.", "d.c", "district of columbia"];

/** Every start of `needle` in `hay` as a whole word: no letter or digit just before or just after. */
function wholeWordStarts(hay: string, needle: string): number[] {
  const out: number[] = [];
  for (let k = hay.indexOf(needle); k >= 0; k = hay.indexOf(needle, k + 1)) {
    const before = k === 0 ? "" : hay[k - 1]!;
    const after = hay[k + needle.length] ?? "";
    if (!WORD_CHAR.test(before) && !WORD_CHAR.test(after)) out.push(k);
  }
  return out;
}

const FOLDED = US_STATES.map(([name, code]) => ({ name: foldForSearch(name), code }));

export function stateOf(locationText: string): string | undefined {
  const f = foldForSearch(locationText);
  if (DC_NAMES.some((n) => wholeWordStarts(f, n).length > 0)) return undefined;
  const hits = FOLDED.flatMap(({ name, code }) => wholeWordStarts(f, name).map((start) => ({ start, end: start + name.length, code })));
  const kept = hits.filter((h) => !hits.some((o) => o.code !== h.code && o.end - o.start > h.end - h.start && o.start <= h.start && h.end <= o.end));
  const codes = new Set(kept.map((h) => h.code));
  return codes.size === 1 ? [...codes][0] : undefined;
}