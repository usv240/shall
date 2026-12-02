// Spec 03, the Deterministic_Extractor (design.md, "Deterministic_Extractor"). R9 to R13.
import { describe, expect, it } from "vitest";
import { extractFields } from "../../src/extract/extract.ts";
import { indexText } from "../../src/extract/text-index.ts";
import type { ExtractionPlan, ExtractionRule } from "../../src/extract/plan.ts";
import type { Document, FieldDecl, FieldId, FieldType, RulePack } from "../../src/types.ts";

const field = (id: string, type: FieldType, terms: [string, ...string[]]): FieldDecl => ({ id: id as FieldId, type, description: `the ${id}`, absenceSearchTerms: terms });
const pack = (...fields: FieldDecl[]): RulePack => ({ id: "p", name: "P", jurisdiction: "J", version: "1", specPath: "x", ocrThreshold: 90, clauses: [], fields, checks: [], remedies: [] });
const doc = (text: string): Document => ({ origin: "pasted_text", text });
const one = (f: FieldDecl, rule: ExtractionRule, text: string) => extractFields(doc(text), pack(f), { packId: "p", rules: { [f.id]: rule } } satisfies ExtractionPlan)[f.id]!;

const STATEMENT: ExtractionRule = { kind: "statement", quoteForms: ["You may choose only the items you desire.", "You may choose only the items you want."] };
const stmt = field("s", "text", ["choose only the", "goods and services"]);
const SIZE: ExtractionRule = { kind: "label_line", labels: ["Company size", "Employees"], needsAmount: false };
const size = field("n", "number", ["employees", "company size"]);
const LOC: ExtractionRule = { kind: "label_line", labels: ["Location"], needsAmount: false };
const loc = field("l", "location", ["location", "remote"]);
const PRICE: ExtractionRule = { kind: "label_line", labels: ["Embalming"], needsAmount: true };
const price = field("e", "text", ["embalming $", "embalming fee"]);
const PAY: ExtractionRule = { kind: "pay_range" };
const pay = field("r", "money_range", ["salary", "pay range", "$"]);
const SEARCH: ExtractionRule = { kind: "search_only" };
const benefits = field("b", "text", ["benefit", "insurance"]);

describe("Deterministic_Extractor", () => {
  it("R9.1: one status per declared Field and no other key", () => {
    const p = pack(stmt, size, loc, pay, benefits);
    const plan: ExtractionPlan = { packId: "p", rules: { s: STATEMENT, n: SIZE, l: LOC, r: PAY, b: SEARCH } };
    const r = extractFields(doc("Location: Seattle, Washington\nsomething else"), p, plan);
    expect(Object.keys(r).sort()).toEqual(["b", "l", "n", "r", "s"]);
    for (const v of Object.values(r)) expect(["found", "absent", "unsure"]).toContain(v.status);
    const missing = extractFields(doc("x"), p, { packId: "p", rules: { s: STATEMENT } });
    expect(Object.keys(missing).sort()).toEqual(["b", "l", "n", "r", "s"]);
    expect(missing.n).toEqual({ status: "unsure" });
  });
  it("R9.4: a value that does not fit its shape is unsure", () => {
    expect(one(pay, PAY, "Pay range: $90,000 - $80,000 per year")).toEqual({ status: "unsure" });
    expect(one(loc, LOC, "Location:")).toEqual({ status: "unsure" });
  });
  it("R9.5: a number not in the passage is unsure", () => {
    // The run after the label is cut by a decimal shape that passageNumbers refuses.
    expect(one(size, SIZE, "Company size: 1,2345 people")).toEqual({ status: "unsure" });
  });
  it("R9.6: no place and a found term is unsure, no term is absent", () => {
    expect(one(stmt, STATEMENT, "nothing here at all")).toEqual({ status: "absent" });
    expect(one(stmt, STATEMENT, "Our goods and services are listed.")).toEqual({ status: "unsure" });
    expect(one(pay, PAY, "Pay is fair.")).toEqual({ status: "absent" });
  });
  it("R9.7: two labelled lines, two ranges or a qualified count are unsure", () => {
    expect(one(size, SIZE, "Company size: 250\nEmployees: 300")).toEqual({ status: "unsure" });
    expect(one(pay, PAY, "$10 - $20 per hour\n$30 - $40 per hour")).toEqual({ status: "unsure" });
    for (const q of ["fewer than", "less than", "under", "below", "up to", "about", "around", "approximately", "approx", "nearly", "almost", "over", "more than", "at least", "between", "<", ">", "~", "\u2264", "\u2265"]) {
      expect(one(size, SIZE, `Company size: ${q} 15 employees`), q).toEqual({ status: "unsure" });
    }
    const r = one(size, SIZE, "Company size: 250+ employees");
    expect(r.status).toBe("found");
    expect(r.status === "found" && r.value).toBe(250);
  });
  it("R10.2: statements are found with findQuotePlaces", () => {
    const text = "Intro\nYou  may choose only\nthe items you desire.\nEnd";
    const r = one(stmt, STATEMENT, text);
    expect(r.status).toBe("found");
    if (r.status === "found") {
      expect(r.passage.text).toBe(text.slice(r.passage.start, r.passage.end));
      expect(r.value).toBe(r.passage.text);
    }
    expect(one(stmt, STATEMENT, "you may choose only the items you desire.").status).toBe("unsure");
  });
  it("R10.3: the first place wins, and the first form on a tie", () => {
    const text = "You may choose only the items you want. Later: You may choose only the items you desire.";
    const r = one(stmt, STATEMENT, text);
    expect(r.status === "found" && r.passage.start).toBe(0);
    const tie: ExtractionRule = { kind: "statement", quoteForms: ["You may choose only the items", "You may choose only the items you want."] };
    const t = one(stmt, tie, text);
    expect(t.status === "found" && t.passage.text).toBe("You may choose only the items");
  });
  it("R10.4: a split expansion is unsure", () => {
    const f = field("s", "text", ["fine print here"]);
    const rule: ExtractionRule = { kind: "statement", quoteForms: ["f"] };
    expect(one(f, rule, "\uFB01ne print here")).toEqual({ status: "unsure" });
  });
  it("R11.2: a label matches at line start after White_Space, not before a letter, with an amount when asked", () => {
    expect(one(price, PRICE, "  \u00A0Embalming: $795").status).toBe("found");
    // No Line matches, and no search term is in these texts, so the Field is absent (R9.6).
    expect(one(price, PRICE, "Embalmings: $795")).toEqual({ status: "absent" });
    expect(one(price, PRICE, "Embalming: call us")).toEqual({ status: "absent" });
    // No Line matches, but a search term is in the text, so the Field is unsure.
    expect(one(price, PRICE, "Embalming: call us about the embalming fee")).toEqual({ status: "unsure" });
    expect(one(price, PRICE, "We offer Embalming: $795")).toEqual({ status: "absent" });
  });
  it("R11.3: text, number and location values", () => {
    const t = one(price, PRICE, "x\nEmbalming: $795  \ny");
    expect(t).toEqual({ status: "found", value: "Embalming: $795", passage: { start: 2, end: 17, text: "Embalming: $795" } });
    const n = one(size, SIZE, "Company size: 250 employees");
    expect(n.status === "found" && n.value).toBe(250);
    expect(one(loc, LOC, "Location: Seattle, Washington")).toMatchObject({ status: "found", value: { text: "Seattle, Washington", state: "WA" } });
    expect(one(loc, LOC, "Location Remote")).toMatchObject({ status: "found", value: { text: "Remote" } });
    const r = one(loc, LOC, "Location: Remote");
    expect(r.status === "found" && "state" in (r.value as object)).toBe(false);
    expect(one(loc, LOC, "Location: \u00A0 ")).toEqual({ status: "unsure" });
  });
  it("R11.4: two matching lines or not one number is unsure", () => {
    expect(one(loc, LOC, "Location: Seattle, Washington\nLocation: Remote")).toEqual({ status: "unsure" });
    expect(one(size, SIZE, "Company size: 15 to 50 employees")).toEqual({ status: "unsure" });
    expect(one(size, SIZE, "Company size: large")).toEqual({ status: "unsure" });
  });
  it("R12.2: each joiner, optional second $, optional period", () => {
    for (const j of ["-", " - ", "\u2013", " \u2013 ", "\u2014", " to ", " TO ", " To "]) {
      for (const second of ["$", ""]) {
        const s = `Pay: $50,000${j}${second}60,000 per year`;
        const r = one(pay, PAY, s);
        expect(r.status, s).toBe("found");
        if (r.status === "found") expect(r.value).toEqual({ min: { amount: 50000, currency: "USD" }, max: { amount: 60000, currency: "USD" }, period: "year" });
      }
    }
    const r = one(pay, PAY, "Pay: $20.50-$25 more text");
    expect(r.status === "found" && r.value).toEqual({ min: { amount: 20.5, currency: "USD" }, max: { amount: 25, currency: "USD" } });
    expect(r.status === "found" && r.passage.text).toBe("$20.50-$25");
  });
  it("R12.3: $85k-$120k is unsure", () => {
    expect(one(pay, PAY, "Pay range: $85k-$120k")).toEqual({ status: "unsure" });
    expect(one(pay, PAY, "Pay range: $85-$120k")).toEqual({ status: "unsure" });
  });
  it("R12.4: one range gives min, max, USD and period", () => {
    const text = "Pay range: $78,000 - $96,000 per year";
    const r = one(pay, PAY, text);
    expect(r).toEqual({ status: "found", value: { min: { amount: 78000, currency: "USD" }, max: { amount: 96000, currency: "USD" }, period: "year" }, passage: { start: 11, end: 37, text: "$78,000 - $96,000 per year" } });
    const twice = one(pay, PAY, `${text}\nAgain: $78,000 to $96,000 annually`);
    expect(twice.status === "found" && twice.passage.start).toBe(11);
  });
  it("R12.5: two different ranges are unsure", () => {
    expect(one(pay, PAY, "$10 - $20 per hour or $10 - $25 per hour")).toEqual({ status: "unsure" });
    expect(one(pay, PAY, "$10 - $20 per hour or $10 - $20")).toEqual({ status: "unsure" });
  });
  it("R12.6: $25 per hour alone is unsure", () => {
    expect(one(pay, PAY, "We pay $25 per hour.")).toEqual({ status: "unsure" });
    expect(one(pay, PAY, "We pay $85k.")).toEqual({ status: "unsure" });
  });
  it("R13.2: search only gives absent or unsure", () => {
    expect(one(benefits, SEARCH, "Health insurance and more")).toEqual({ status: "unsure" });
    expect(one(benefits, SEARCH, "Nothing about that")).toEqual({ status: "absent" });
  });
  it("R10.4, R11.3: a statement or label Field is unsure when normalizeMapped gives null", () => {
    const text = "You may choose only the items you desire.\nEmbalming: $795";
    const p = pack(stmt, price);
    const index = { ...indexText(text), map: null };
    const r = extractFields(doc(text), p, { packId: "p", rules: { s: STATEMENT, e: PRICE } }, index);
    expect(r).toEqual({ s: { status: "unsure" }, e: { status: "unsure" } });
  });
});
// Task 5: R9.8.
import fc from "fast-check";
import { arbPackText as arbPackText5, arbShippedOrPlanned as arbShippedOrPlanned5 } from "../arbitraries-shell.ts";
import { installGlobalSpies } from "../setup/global-spies.ts";

describe("Deterministic_Extractor, no network", () => {
  it("R9.8: the extractor runs with every network and storage global replaced by a throwing stub", async () => {
    const arb = await arbShippedOrPlanned5();
    fc.assert(
      fc.property(arb.chain((s) => arbPackText5(s).map((text) => ({ s, text }))), ({ s, text }) => {
        const spies = installGlobalSpies();
        try {
          extractFields(doc(text), s.pack, s.plan);
        } finally {
          spies.restore();
        }
        expect(spies.calls).toEqual([]);
      }),
    );
  });
});