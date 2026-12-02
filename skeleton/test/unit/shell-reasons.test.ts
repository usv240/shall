// Spec 03, Reason_Lines (Requirement 6).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { reasonLine } from "../../browser/cards.ts";
import { REASON_LINES } from "../../browser/shell-text.ts";
import { CHECK_ERROR_TEXT } from "../../src/reasons.ts";
import type { FieldId, ReviewCode, RulePack } from "../../src/types.ts";

const REQ = readFileSync(new URL("../../../.kiro/specs/03-checks-on-pasted-text/requirements.md", import.meta.url), "utf8");
/** The R6.1 table, read from requirements.md so the lines are not retyped. */
function tableRows(): Record<string, string> {
  const start = REQ.indexOf("### Requirement 6:");
  const part = REQ.slice(start, REQ.indexOf("### Requirement 7:"));
  const rows: Record<string, string> = {};
  for (const m of part.matchAll(/^\s*\|\s*([a-z_]+)\s*\|\s*(.+?)\s*\|\s*$/gm)) if (m[1] !== "code") rows[m[1]!] = m[2]!;
  return rows;
}
const pack = { fields: [{ id: "pay" as FieldId, type: "text", description: "The pay the text states", absenceSearchTerms: ["pay"] }] } as unknown as RulePack;

describe("Reason_Lines", () => {
  it("R6.1: each review code has its Reason_Line, compared with the table in requirements.md", () => {
    const rows = tableRows();
    expect(Object.keys(rows).sort()).toEqual(Object.keys(REASON_LINES).sort());
    for (const [code, line] of Object.entries(rows)) expect(REASON_LINES[code as ReviewCode], code).toBe(line);
    expect(reasonLine({ code: "unsure_field", field: "pay" as FieldId }, pack)).toBe("The text does not show this item clearly enough to decide: The pay the text states");
  });
  it("R6.2: a reason with no Field ends at the colon with a full stop", () => {
    expect(reasonLine({ code: "unsure_field" }, pack)).toBe("The text does not show this item clearly enough to decide.");
    expect(reasonLine({ code: "scope_not_confirmed", field: "other" as FieldId }, pack)).toBe("The text does not show whether this rule applies here.");
    expect(reasonLine({ code: "guidance_only" }, pack)).toBe(REASON_LINES.guidance_only);
  });
  it("R6.3: the check_error line equals CHECK_ERROR_TEXT", () => {
    expect(REASON_LINES.check_error).toBe(CHECK_ERROR_TEXT);
    expect(tableRows().check_error).toBe(CHECK_ERROR_TEXT);
  });
});