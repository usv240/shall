// Spec 07, the MCP_Server's tools (R2.2 to R2.6). In process: the tools are built from the Apps the
// repository registers, the same way skeleton/mcp/server.ts builds them.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { EMPTY_PASTE } from "../../browser/shell-text.ts";
import { loadMcpApps, repoSources } from "../../mcp/load.ts";
import { makeTools } from "../../mcp/tools.ts";
import type { IsoDate } from "../../src/types.ts";
import { MAX_DOCUMENT_CHARS } from "../../src/types.ts";
import { ROOT } from "../repo/shipped-packs.ts";

const TODAY = "2026-12-03" as IsoDate;
const apps = await loadMcpApps(ROOT);
const tools = makeTools(apps, repoSources(ROOT), () => TODAY);
const tool = (name: string) => tools.find((t) => t.name === name)!;
const call = (name: string, args: Record<string, unknown>) => tool(name).call(args);
const app = (name: string) => apps.find((a) => a.name === name)!;

describe("MCP tools", () => {
  it("R2.2: the server offers list_packs, check_document and quote_clause, each with an object input schema", () => {
    expect(tools.map((t) => t.name)).toEqual(["list_packs", "check_document", "quote_clause"]);
    for (const t of tools) expect(t.inputSchema.type, t.name).toBe("object");
    expect(tool("check_document").inputSchema.required).toEqual(["app", "text"]);
    expect(tool("quote_clause").inputSchema.required).toEqual(["id"]);
  });

  it("R2.6: the Apps are found under apps/*/src/config.ts, by folder name", () => {
    expect(apps.map((a) => a.name)).toEqual(["funeral", "pay-range"]);
    const listed = call("list_packs", {}).structuredContent as { apps: { name: string; packs: { id: string; clauses: { id: string; citation: string }[] }[] }[] };
    expect(listed.apps.map((a) => a.name)).toEqual(["funeral", "pay-range"]);
    expect(listed.apps[0]!.packs.map((p) => p.id)).toEqual(["ftc-funeral-rule"]);
    expect(listed.apps[0]!.packs[0]!.clauses.map((c) => c.citation)).toContain("16 CFR 453.3(a)(2)(ii)");
  });

  it("R2.3: check_document on each Sample_Document returns the Browser_Result and a text that quotes it", () => {
    for (const a of apps) {
      const r = call("check_document", { app: a.name, text: a.config.sampleDocument });
      expect(r.isError, a.name).toBe(false);
      const browser = runCheckRun(loadShell(a.config, TODAY), a.config.sampleDocument);
      expect(r.structuredContent).toEqual({ app: a.name, today: TODAY, outcome: browser });
      if (browser.kind !== "results") throw new Error("no results");
      const text = r.content[0]!.text;
      expect(text).toContain(browser.screen.summary);
      expect(text.split("This is information, not legal advice.").length - 1).toBe(1);
      for (const card of browser.screen.sections.flatMap((s) => s.cards)) {
        expect(text).toContain(`${card.number}. ${card.verdictLabel}.`);
        for (const e of card.evidence) if (e.kind === "passage") expect(text).toContain(`"${e.text}"`);
      }
    }
  });

  it("R2.3: the funeral sample gives 1 possible violation and 3 pass, as on the page", () => {
    const r = call("check_document", { app: "funeral", text: app("funeral").config.sampleDocument });
    expect(r.content[0]!.text).toContain("1 possible violation, 3 pass");
  });

  it("R2.4: quote_clause returns the clause, its source hash and that it is word for word in the source", () => {
    const r = call("quote_clause", { id: "16-cfr-453.3-a-2-ii" });
    expect(r.isError).toBe(false);
    const s = r.structuredContent as Record<string, unknown>;
    expect(s).toMatchObject({ id: "16-cfr-453.3-a-2-ii", kind: "law", citation: "16 CFR 453.3(a)(2)(ii)", retrievalDate: "2026-11-15", sourcePath: "docs/sources/16-cfr-453_2026-11-15.txt", verbatimInSource: true });
    expect(s.sourceSha256).toBe(readFileSync(ROOT + "docs/sources.md", "utf8").match(/([0-9a-f]{64}) {2}docs\/sources\/16-cfr-453_2026-11-15\.txt/)![1]);
    expect(r.content[0]!.text).toContain(`"${String(s.quotedText)}"`);
  });

  it("R2.4: the text of quote_clause names verbatimInSource and sourceSha256, because a client may show the model only the text", () => {
    const t = call("quote_clause", { id: "wa-rcw-49.58.110-3" }).content[0]!.text;
    expect(t).toContain("verbatimInSource: true");
    expect(t).toMatch(/sourceSha256: [0-9a-f]{64}/);
  });

  it("R2.5: bad arguments give a tool error that says what to do", () => {
    const unknownApp = call("check_document", { app: "pets", text: "x" });
    expect(unknownApp.isError).toBe(true);
    expect(unknownApp.content[0]!.text).toBe('There is no App named "pets". Use one of: funeral, pay-range.');
    expect(call("check_document", { app: "funeral" }).content[0]!.text).toBe("Give the text of the document as a string in \"text\".");
    expect(call("check_document", { app: 3, text: "x" }).content[0]!.text).toBe('Give the App name as a string in "app". Use one of: funeral, pay-range.');
    const empty = call("check_document", { app: "funeral", text: "  " });
    expect([empty.isError, empty.content[0]!.text]).toEqual([true, EMPTY_PASTE]);
    const long = call("check_document", { app: "funeral", text: "a".repeat(MAX_DOCUMENT_CHARS + 1) });
    expect(long.isError).toBe(true);
    expect(call("quote_clause", { id: "no-such" }).content[0]!.text).toBe('There is no clause with the id "no-such". Call list_packs to see the clause ids.');
    expect(call("quote_clause", {}).content[0]!.text).toBe('Give the clause id as a string in "id". Call list_packs to see the clause ids.');
  });
});
