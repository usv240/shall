// Spec 03, the App_Config checks (design.md, "App_Config"). R1.1 to R1.3; task 8 and 9 add R1.5.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkAppConfig, contrastRatio, type AppConfig } from "../../browser/app-config.ts";
import { arbAppConfig } from "../arbitraries-shell.ts";

const base = fc.sample(arbAppConfig, { numRuns: 1, seed: 7 })[0]!;
const codes = (c: AppConfig) => checkAppConfig(c).map((p) => p.code);
const BLANKS = ["", " ", "\t", "\u00A0", "\u3000", " \n "];

describe("App_Config", () => {
  it("R1.1: an App_Config has packs, title, sentence, accent, sample and Not_Checked_Lines", () => {
    for (const c of fc.sample(arbAppConfig, { numRuns: 50, seed: 1 })) expect(checkAppConfig(c)).toEqual([]);
    expect(codes({ ...base, packs: [] as unknown as AppConfig["packs"] })).toContain("no_packs");
    expect(codes({ ...base, notChecked: [] as unknown as AppConfig["notChecked"] })).toContain("no_not_checked_lines");
  });
  it("R1.2: a blank title, sentence, sample or Not_Checked_Line is refused", () => {
    for (const b of BLANKS) {
      expect(codes({ ...base, title: b })).toContain("blank_title");
      expect(codes({ ...base, forWhom: b })).toContain("blank_for_whom");
      expect(codes({ ...base, sampleDocument: b })).toContain("blank_sample");
      expect(checkAppConfig({ ...base, notChecked: ["One line.", b] })).toContainEqual({ code: "blank_not_checked_line", index: 1 });
    }
  });
  it("R1.3: a malformed accent or one below 4.5 to 1 with white is refused", () => {
    for (const bad of ["3B5B7A", "#3B5B7", "#3B5B7AA", "#GGGGGG", "red", "#3b5b7a "]) expect(codes({ ...base, accentColour: bad }), bad).toContain("bad_accent");
    expect(codes({ ...base, accentColour: "#3b5b7a" })).toEqual([]);
    expect(codes({ ...base, accentColour: "#777777" })).toContain("low_accent_contrast");
    expect(contrastRatio("#FFFFFF", "#000000")).toBeCloseTo(21, 2);
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 2);
    const listed: [string, number][] = [["#1F1F1F", 16.48], ["#8A5300", 6.33], ["#44546A", 7.71], ["#2E6B30", 6.44], ["#595959", 7.0], ["#005FCC", 5.98], ["#3B5B7A", 7.09], ["#2F5D50", 7.49]];
    for (const [hex, ratio] of listed) expect(Math.round(contrastRatio(hex, "#FFFFFF") * 100) / 100, hex).toBeCloseTo(ratio, 1);
  });
});
// Task 8: the funeral App.
import { fileURLToPath as fileURLToPath8 } from "node:url";
import { loadApps as loadApps8 } from "../apps.ts";

describe("App_Config of the Apps", () => {
  it("R1.5: the funeral App lists exactly the funeral pack", async () => {
    const apps = await loadApps8(fileURLToPath8(new URL("../../../", import.meta.url)));
    const funeral = apps.find((a) => a.packs.some((s) => s.pack.id === "ftc-funeral-rule"));
    expect(funeral).toBeDefined();
    expect(funeral!.packs.map((s) => s.pack.id)).toEqual(["ftc-funeral-rule"]);
    expect(checkAppConfig(funeral!)).toEqual([]);
  });
});
describe("App_Config of the pay-range App", () => {
  it("R1.5: the pay-range App lists the California pack, then the Washington pack", async () => {
    const apps = await loadApps8(fileURLToPath8(new URL("../../../", import.meta.url)));
    const payRange = apps.find((a) => a.packs.some((s) => s.pack.id === "ca-lab-432-3"));
    expect(payRange).toBeDefined();
    expect(payRange!.packs.map((s) => s.pack.id)).toEqual(["ca-lab-432-3", "wa-rcw-49-58-110"]);
    expect(checkAppConfig(payRange!)).toEqual([]);
  });
});
describe("App_Config links, revision 2", () => {
  it("R29.2: an App_Config link needs text and a relative address", () => {
    expect(checkAppConfig({ ...base, links: [{ text: " ", href: "../" }] })).toContainEqual({ code: "blank_link_text", index: 0 });
    for (const href of ["https://example.test/", "//example.test/", "javascript:x", ""]) expect(checkAppConfig({ ...base, links: [{ text: "Other", href }] }), href).toContainEqual({ code: "bad_link_href", index: 0 });
    expect(checkAppConfig({ ...base, links: [{ text: "Other", href: "../pay-range/" }] })).toEqual([]);
  });
  it("R29.2: each App links to the other App and to the root page", async () => {
    const apps = await loadApps8(fileURLToPath8(new URL("../../../", import.meta.url)));
    const hrefs = (id: string) => apps.find((a) => a.packs[0].pack.id === id)!.links.map((l) => l.href);
    expect(hrefs("ftc-funeral-rule")).toEqual(["../pay-range/", "../"]);
    expect(hrefs("ca-lab-432-3")).toEqual(["../funeral/", "../"]);
  });
});