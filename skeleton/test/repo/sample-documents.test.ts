// Spec 03, the Sample_Documents (Requirement 19, R18.1).
import { describe, expect, it } from "vitest";
import { REASON_LINES } from "../../browser/shell-text.ts";
import { apps, cardsFor, copyProblem, shipped } from "./shipped-packs.ts";

const appBy = (id: string) => apps.find((a) => a.packs.some((s) => s.pack.id === id));

describe("Sample_Documents", () => {
  it("R19.1: each sample starts with the Sample_Label", () => {
    expect(apps.length).toBeGreaterThan(0);
    for (const a of apps) expect(a.sampleDocument.split("\n")[0]).toBe("Sample document, not a real business");
  });
  it("R19.2: each sample gives a Found and a Missing card", () => {
    expect(apps.length).toBeGreaterThan(0);
    for (const a of apps) {
      const readings = cardsFor(a, a.sampleDocument).map((c) => c.reading);
      expect(readings, a.title).toContain("Found");
      expect(readings, a.title).toContain("Missing");
    }
  });
  it("R19.2: the funeral sample gives the expected cards", () => {
    const a = appBy("ftc-funeral-rule");
    expect(a).toBeDefined();
    const cards = Object.fromEntries(cardsFor(a!, a!.sampleDocument).map((c) => [c.checkId, c.reading]));
    expect(cards).toEqual({ "gpl-caption": "Found", "choose-only-statement": "Found", "alternative-container-statement": "Found", "embalming-statement": "Missing" });
    const pv = cardsFor(a!, a!.sampleDocument).find((c) => c.checkId === "embalming-statement")!;
    expect(pv.evidence).toContainEqual(expect.objectContaining({ kind: "passage", text: "Embalming: $795" }));
  });
  it("R19.3: samples use placeholders for names, addresses and contacts", () => {
    expect(apps.length).toBeGreaterThan(0);
    for (const a of apps) {
      expect(a.sampleDocument).toContain("[Business name]");
      for (const m of a.sampleDocument.matchAll(/\[([^\]]*)\]/g)) expect(m[1]).toMatch(/^[A-Z][a-z]+( [a-z]+)*$/);
    }
  });
  it("R19.4: no 7-digit run, @, http or www in a sample", () => {
    expect(apps.length).toBeGreaterThan(0);
    for (const a of apps) {
      expect(/[0-9]{7,}/.test(a.sampleDocument.replace(/[ .\-()[\]]/g, ""))).toBe(false);
      expect(a.sampleDocument).not.toMatch(/@|http|www/i);
    }
  });
  it("R18.1: samples, App_Configs, reason lines, check reasons and Field descriptions hold no emoji, dash or exclamation mark", () => {
    expect(apps.length).toBeGreaterThan(0);
    const strings = [
      ...apps.flatMap((a) => [a.sampleDocument, a.title, a.forWhom, ...a.notChecked]),
      ...Object.values(REASON_LINES),
      ...shipped.flatMap((s) => s.pack.fields.map((f) => f.description)),
      ...apps.flatMap((a) => cardsFor(a, a.sampleDocument).map((c) => c.reason)),
    ];
    for (const s of strings) expect(copyProblem(s), s).toBeNull();
  });
});
describe("The pay-range sample", () => {
  it("R19.2: the pay-range sample gives the expected cards", () => {
    const a = appBy("ca-lab-432-3");
    expect(a).toBeDefined();
    const cards = cardsFor(a!, a!.sampleDocument);
    expect(Object.fromEntries(cards.map((c) => [c.checkId, c.reading]))).toEqual({ "pay-scale-in-posting": "Does not apply", "wa-pay-range": "Found", "wa-benefits": "Missing", "ny-compensation": "Needs a look" }); // spec 07 R4.2: the New York card
    const pay = cards.find((c) => c.checkId === "wa-pay-range")!;
    expect(pay.evidence).toEqual([{ kind: "passage", text: "$78,000 - $96,000 per year", start: expect.any(Number), end: expect.any(Number) }]);
  });
});