// Spec 08 R6.3, R6.5: the funeral Care_Rules on opposing-counsel's recorded wrong passes D1, D4, D7, D9, D10, D11 and
// D12 (docs/agent-runs/opposing-counsel-2026-12-03.md), with <A>, <C> and <E> filled in with the statements the run
// used. The Headline is never the pass tone. Changed in spec 09 R5.3: after the hearing of Dec 4, 2026, every one of
// them except D7 is needs human review with the sign as its reason; D7 stays pass and asks the person to look.
//
// | Requirement | Test |
// |---|---|
// | R6.3, R6.5 | "R6.5: D<n> ..." (one test per document) |
// | R6.1 | "R6.1: the sample's container card" |
// | R10.1 | "R10.1: the questions" |
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../../skeleton/browser/check-run.ts";
import type { ResultsScreen } from "../../../skeleton/browser/cards.ts";
import type { IsoDate } from "../../../skeleton/src/types.ts";
import { config } from "../src/config.ts";
import { TEXT_EMBALMING } from "../packs/ftc-funeral-rule/index.ts";

const A = "The goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected.";
const C = "If you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition materials (with or without an outside covering). The containers we provide are fiberboard and cardboard.";
const E = TEXT_EMBALMING.slice(TEXT_EMBALMING.indexOf("\u201C") + 1, TEXT_EMBALMING.indexOf("\u201D"));
const doc = (...lines: string[]) => lines.join("\n");

const state = loadShell(config, "2026-12-03" as IsoDate);
function check(text: string): ResultsScreen {
  const out = runCheckRun(state, text);
  if (out.kind !== "results") throw new Error(out.text);
  return out.screen;
}
const card = (s: ResultsScreen, id: string) => s.sections.flatMap((x) => x.cards).find((c) => c.checkId === id)!;

const RECORDED: readonly [string, string, string][] = [
  ["D1", "embalming-statement", doc("[Business name]", "[Street address]", "GENERAL PRICE LIST", "These prices are effective as of [Date].", A, "Basic services of funeral director and staff: $2,195", "Embalming: $795", "Other preparation of the body: $250", "Direct cremation with alternative container: $1,495", C, "Immediate burial with container provided by the purchaser: $1,695", "* Notes", E)],
  ["D4", "gpl-caption", doc("[Business name]", "[Street address]", "CASKET PRICE LIST", "This is not our general price list. Ask for it at the front desk.", "These prices are effective as of [Date].", A, "Basic services of funeral director and staff: $2,195", "Direct cremation with alternative container: $1,495", C)],
  ["D7", "embalming-statement", doc("[Business name]", "[Street address]", "GENERAL PRICE LIST", "These prices are effective as of [Date].", A, "Basic services of funeral director and staff: $2,195", "Embalming: $795", `${E} However, our funeral home requires embalming for every arrangement and you cannot decline it.`, "Immediate burial with container provided by the purchaser: $1,695")],
  ["D9", "choose-only-statement", doc("[Business name]", "[Street address]", "GENERAL PRICE LIST", "These prices are effective as of [Date].", "Basic services of funeral director and staff: $2,195", "Immediate burial with container provided by the purchaser: $1,695", A)],
  ["D10", "alternative-container-statement", doc("[Business name]", "[Street address]", "GENERAL PRICE LIST", A, "Direct cremation: $1,495", "If you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition materials (with or without an outside covering). The containers we provide are [List of containers]. We do not offer any alternative containers and do not arrange direct cremations.")],
  ["D11", "alternative-container-statement", doc("[Business name]", "[Street address]", "GENERAL PRICE LIST", A, "Direct cremation: $1,495", "If you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition materials (with or without an outside covering). The containers we provide are .")],
  ["D12", "gpl-caption", doc("[Business name]", "[Street address]", "", "PRICES", "Ask at the front desk for our general price list.", "", A, "", "Basic services of funeral director and staff: $2,195")],
];

describe("Funeral Care_Rules", () => {
  for (const [id, checkId, text] of RECORDED) {
    it(`R6.5, spec 09 R5.3: ${id}: the ${checkId} card ${id === "D7" ? "stays pass and asks the person to look" : "needs human review"}, and the Headline is not the pass tone`, () => {
      const s = check(text);
      const c = card(s, checkId);
      if (id === "D7") {
        expect(c.verdict).toBe("pass");
        expect(c.care, id).not.toBeNull();
      } else {
        expect(c.verdict).toBe("needs_human_review");
        expect(c.evidence).toEqual([]);
      }
      expect(s.headline.tone).not.toBe("pass");
      expect(s.headline.text === "No possible violation found" && s.headline.tone === "pass").toBe(false);
    });
  }

  it("R6.1: the sample's container card is a pass that asks which containers are offered; the sample keeps its verdicts", () => {
    const s = check(config.sampleDocument);
    const c = card(s, "alternative-container-statement");
    expect(c.verdict).toBe("pass");
    expect(c.care).toBe("The list of containers after the statement is blank or a placeholder. Ask which containers the funeral home offers.");
    expect(s.summary).toBe("1 possible violation, 3 pass");
    expect(s.headline.text).toBe("1 possible violation");
    expect(s.rest).toBe("3 pass. 1 pass card asks you to check one thing yourself.");
    for (const other of ["gpl-caption", "choose-only-statement"]) expect(card(s, other).care, other).toBeNull();
  });

  it("R6.2: a well laid out list gets no Care_Note and the pass tone", () => {
    const text = doc("[Business name]", "GENERAL PRICE LIST", A, "Basic services of funeral director and staff: $2,195", "Embalming: $795", E, "Direct cremation: $1,495", C);
    const s = check(text);
    for (const c of s.sections.flatMap((x) => x.cards)) {
      expect(c.verdict, c.checkId).toBe("pass");
      expect(c.care, c.checkId).toBeNull();
    }
    expect(s.headline).toEqual({ tone: "pass", count: null, text: "No possible violation found", sub: null });
  });

  it("R10.1: the questions follow the cards that need something, each with the clause's own words and citation", () => {
    const s = check(config.sampleDocument);
    expect(s.module?.heading).toBe("Questions for the arrangement meeting");
    const lines = s.module!.lines;
    expect(lines.map((l) => l.card)).toEqual([1, 4]);
    expect(lines[0]!.quote).toBe("If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial.");
    expect(lines[0]!.citation).toBe("16 CFR 453.3(a)(2)(ii)");
    expect(lines[1]!.citation).toBe("16 CFR 453.3(b)(2)");
    for (const l of lines) expect(TEXT_EMBALMING + A + C + "If you want to arrange a direct cremation, you can use an alternative container.").toContain(l.quote!);
  });

  it("R13.1: a close embalming statement gets a Word_Check that marks the changed word", () => {
    const text = doc("GENERAL PRICE LIST", A, "Embalming: $795", E.replace("certain special", "some special"));
    const c = card(check(text), "embalming-statement");
    expect(c.verdict).toBe("needs_human_review");
    expect(c.wordCheck?.doc.filter((x) => x.mark).map((x) => x.text)).toEqual(["some"]);
    expect(c.wordCheck?.law.filter((x) => x.mark).map((x) => x.text)).toEqual(["certain"]);
  });
});
