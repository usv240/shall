// Spec 09 R1: the Check_API. No network: handleCheck is pure.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { config as funeral } from "../../apps/funeral/src/config.ts";
import { sampleDocument as funeralSample } from "../../apps/funeral/src/sample.ts";
import { config as payRange } from "../../apps/pay-range/src/config.ts";
import { sampleDocument as payRangeSample } from "../../apps/pay-range/src/sample.ts";
import { loadShell, runCheckRun } from "../../skeleton/browser/check-run.ts";
import type { IsoDate } from "../../skeleton/src/types.ts";
import { handleCheck, MAX_BODY_BYTES, type ApiApp } from "../src/check.ts";

const APPS: readonly ApiApp[] = [
  { name: "funeral", config: funeral },
  { name: "pay-range", config: payRange },
];
const TODAY = "2026-12-04" as IsoDate;
const call = (body: unknown) => handleCheck(typeof body === "string" ? body : JSON.stringify(body), APPS, TODAY);

describe("Check_API", () => {
  it("R1.1: the funeral sample gives the page's result, 1 possible violation and 3 pass", () => {
    const { response, log } = call({ app: "funeral", text: funeralSample });
    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.outcome).toEqual(JSON.parse(JSON.stringify(runCheckRun(loadShell(funeral, TODAY), funeralSample))));
    expect(body.outcome.screen.summary).toBe("1 possible violation, 3 pass");
    expect(log).toEqual({ route: "check", status: 200, app: "funeral", cards: 4 });
  });

  it("R1.1, R1.6: every card quotes its clause with its citation and retrieval date", () => {
    const body = JSON.parse(call({ app: "pay-range", text: payRangeSample }).response.body);
    const cards = body.outcome.screen.sections.flatMap((s: { cards: unknown[] }) => s.cards);
    expect(cards.length).toBeGreaterThan(0);
    const clauses = new Map(payRange.packs.flatMap(({ pack }) => pack.clauses.map((c) => [c.citation, c.quotedText] as const)));
    for (const c of cards) for (const k of c.clauses) expect(clauses.get(k.citation)).toBe(k.quotedText);
    expect(body.outcome.screen.disclaimer).toBe("This is information, not legal advice.");
  });

  it("R1.2: pack runs one pack only, and an unknown pack lists the App's packs", () => {
    const ids = payRange.packs.map(({ pack }) => pack.id);
    const one = JSON.parse(call({ app: "pay-range", pack: ids[0], text: payRangeSample }).response.body);
    expect(one.packs).toEqual([ids[0]]);
    expect(one.outcome.screen.sections).toHaveLength(1);
    const bad = call({ app: "pay-range", pack: "no-such-pack", text: "x" }).response;
    expect(bad.statusCode).toBe(400);
    expect(JSON.parse(bad.body).packs).toEqual(ids);
  });

  it("R1.3: a body that is not JSON, an unknown App or a missing text gives 400 with what to send", () => {
    for (const body of ["{not json", "[]", { app: "tax", text: "x" }, { app: "funeral" }, { app: "funeral", text: 3 }]) {
      const r = call(body).response;
      expect(r.statusCode).toBe(400);
      expect(JSON.parse(r.body).error).toMatch(/Give|Send|must be/u);
    }
  });

  it("R1.4: a body over 262,144 bytes gives 413 and runs no check", () => {
    const r = call({ app: "funeral", text: "a".repeat(MAX_BODY_BYTES) });
    expect(r.response.statusCode).toBe(413);
    expect(r.log.cards).toBe(0);
  });

  it("P1 (spec 09): for any text, the Check_API's outcome equals the page's own runCheckRun", () => {
    fc.assert(
      fc.property(fc.constantFrom(...APPS), fc.string({ maxLength: 400 }), (app, text) => {
        const r = call({ app: app.name, text });
        const page = runCheckRun(loadShell(app.config, TODAY), text);
        if (page.kind === "message") return r.response.statusCode === 400;
        return r.response.statusCode === 200 && JSON.stringify(JSON.parse(r.response.body).outcome) === JSON.stringify(page);
      }),
    );
  });

  it("P2 (spec 09): the log of a request never holds any of the document's text", () => {
    fc.assert(
      fc.property(fc.constantFrom("funeral", "pay-range"), fc.stringMatching(/^[A-Za-z]{12,30}$/u), (app, marker) => {
        const { log } = call({ app, text: `${funeralSample}\n${marker}\n${payRangeSample}` });
        const logged = JSON.stringify(log);
        return !logged.includes(marker) && Object.keys(log).sort().join() === "app,cards,route,status";
      }),
    );
  });
});
