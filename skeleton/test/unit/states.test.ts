// Spec 03, state names (design.md, "State names"). R11.5, D6.
import { describe, expect, it } from "vitest";
import { stateOf, US_STATES } from "../../src/extract/states.ts";
import { STATE_CODES } from "../state-codes.ts";

describe("State names", () => {
  it("R11.5: a full state name sets the state in any case", () => {
    expect(stateOf("Seattle, Washington")).toBe("WA");
    expect(stateOf("san francisco, CALIFORNIA")).toBe("CA");
    expect(stateOf("new york")).toBe("NY");
    expect(stateOf("Remote")).toBeUndefined();
    expect(stateOf("Californian")).toBeUndefined();
  });
  it("R11.5: West Virginia names one state, WV", () => {
    expect(stateOf("Charleston, West Virginia")).toBe("WV");
    expect(stateOf("West\n  Virginia")).toBe("WV");
    expect(stateOf("Richmond, Virginia")).toBe("VA");
  });
  it("R11.5: Virginia and West Virginia name two states and set none", () => {
    expect(stateOf("Virginia and West Virginia")).toBeUndefined();
  });
  it("R11.5: Washington, DC and D.C. set no state", () => {
    for (const s of ["Washington, DC", "Washington, D.C.", "Washington, D.C", "Washington, District of Columbia", "dc"]) expect(stateOf(s), s).toBeUndefined();
  });
  it("R11.5: CA and WA alone set no state", () => {
    expect(stateOf("San Jose, CA")).toBeUndefined();
    expect(stateOf("Seattle, WA")).toBeUndefined();
  });
  it("R11.5: Kansas City, Missouri names two states and sets none", () => {
    expect(stateOf("Kansas City, Missouri")).toBeUndefined();
  });
  it("R11.5: the 50 names map to the 50 state codes of spec 02", () => {
    expect(US_STATES).toHaveLength(50);
    expect(US_STATES.map(([, c]) => c).sort()).toEqual(STATE_CODES.filter((c) => c !== "DC").sort());
    for (const [name, code] of US_STATES) expect(stateOf(`City, ${name}`), name).toBe(code);
  });
});