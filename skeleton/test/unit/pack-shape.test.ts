// Type-level checks on the pack format (R1.1, R2.1, R4.1, R5.1 to R5.3, R12.1).
import { describe, expectTypeOf, it } from "vitest";
import type { CheckDecl, Clause, FieldDecl, RemedyDecl, RulePack, ScopeConfirmation } from "../../src/types.ts";

describe("pack shape", () => {
  it("R1.1: a pack declares id, name, jurisdiction, version, specPath, ocrThreshold and its four lists", () => {
    expectTypeOf<RulePack>().toHaveProperty("id").toEqualTypeOf<string>();
    expectTypeOf<RulePack>().toHaveProperty("name").toEqualTypeOf<string>();
    expectTypeOf<RulePack>().toHaveProperty("jurisdiction").toEqualTypeOf<string>();
    expectTypeOf<RulePack>().toHaveProperty("version").toEqualTypeOf<string>();
    expectTypeOf<RulePack>().toHaveProperty("specPath").toEqualTypeOf<string>();
    expectTypeOf<RulePack>().toHaveProperty("ocrThreshold").toEqualTypeOf<number>();
    expectTypeOf<RulePack["clauses"]>().toEqualTypeOf<readonly Clause[]>();
    expectTypeOf<RulePack["fields"]>().toEqualTypeOf<readonly FieldDecl[]>();
    expectTypeOf<RulePack["checks"]>().toEqualTypeOf<readonly CheckDecl[]>();
    expectTypeOf<RulePack["remedies"]>().toEqualTypeOf<readonly RemedyDecl[]>();
  });

  it("R2.1: a clause declares id, kind, citation, quoted text, retrieval date, source path and URL", () => {
    expectTypeOf<keyof Clause>().toEqualTypeOf<"id" | "kind" | "citation" | "quotedText" | "retrievalDate" | "sourcePath" | "sourceUrl">();
    expectTypeOf<Clause["kind"]>().toEqualTypeOf<"law" | "guidance">();
  });

  it("R4.1: a check declares implemented and cited clauses, reads, scope fields and the verdicts it can propose", () => {
    expectTypeOf<keyof CheckDecl>().toEqualTypeOf<"id" | "implements" | "cites" | "reads" | "scopeFields" | "canPropose" | "run">();
  });

  it("R5.1 to R5.3: a remedy has kind, recipient, clauses, prefills and an optional form URL, and no way to send", () => {
    expectTypeOf<keyof RemedyDecl>().toEqualTypeOf<"id" | "kind" | "recipient" | "reliesOn" | "prefills" | "officialFormUrl">();
    expectTypeOf<RemedyDecl["kind"]>().toEqualTypeOf<"request_to_business" | "complaint_to_agency">();
    expectTypeOf<RemedyDecl>().not.toHaveProperty("send");
    expectTypeOf<RemedyDecl>().not.toHaveProperty("submit");
    expectTypeOf<RemedyDecl>().not.toHaveProperty("endpoint");
  });

  it("R12.1: a confirmable field declares its question and a statement for yes and for no", () => {
    expectTypeOf<FieldDecl["confirm"]>().toEqualTypeOf<ScopeConfirmation | undefined>();
    expectTypeOf<keyof ScopeConfirmation>().toEqualTypeOf<"question" | "yesStatement" | "noStatement">();
  });
});
