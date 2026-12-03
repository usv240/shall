// Spec 07 P1 and P3: the MCP_Server returns the Browser_Result itself, and every clause it quotes is
// word for word in its saved source. Runs against every App and pack the repository registers.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { loadShell, runCheckRun } from "../../browser/check-run.ts";
import { loadMcpApps, repoSources } from "../../mcp/load.ts";
import { makeTools } from "../../mcp/tools.ts";
import type { IsoDate } from "../../src/types.ts";
import { arbAppText } from "../arbitraries-shell.ts";
import { ROOT } from "../repo/shipped-packs.ts";

const TODAY = "2026-12-03" as IsoDate;
const apps = await loadMcpApps(ROOT);
const tools = makeTools(apps, repoSources(ROOT), () => TODAY);
const check = tools.find((t) => t.name === "check_document")!;
const quote = tools.find((t) => t.name === "quote_clause")!;

describe("MCP parity", () => {
  it("P1 (toolbox): for every App and text, check_document's outcome deep-equals the Browser_Result", () => {
    const arb = fc.constantFrom(...apps).chain((a) => fc.oneof(arbAppText(a.config), fc.string({ maxLength: 200 })).map((text) => ({ a, text })));
    fc.assert(
      fc.property(arb, ({ a, text }) => {
        const r = check.call({ app: a.name, text });
        const browser = runCheckRun(loadShell(a.config, TODAY), text);
        expect(r.structuredContent).toEqual({ app: a.name, today: TODAY, outcome: browser });
        expect(r.isError).toBe(browser.kind === "message");
      }),
    );
  });

  it("P3 (toolbox): quote_clause returns every registered clause unchanged and word for word in its source", () => {
    const clauses = apps.flatMap((a) => a.config.packs.flatMap((s) => s.pack.clauses));
    expect(clauses.length).toBeGreaterThan(5);
    fc.assert(
      fc.property(fc.constantFrom(...clauses), (c) => {
        const r = quote.call({ id: c.id });
        expect(r.isError).toBe(false);
        expect(r.structuredContent).toMatchObject({ id: c.id, quotedText: c.quotedText, citation: c.citation, sourcePath: c.sourcePath, verbatimInSource: true });
      }),
    );
  });
});
