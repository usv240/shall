// Spec 07 R2.9: the page shows what the skeleton's MCP server returns for the same text. The server
// runs as a child process over stdio, as Kiro starts it; the page is served from dist/ as in pages.spec.ts.
import { spawn } from "node:child_process";
import { expect, test } from "@playwright/test";

interface Card { checkId: string; verdict: string; verdictLabel: string }
interface Screen { summary: string; headline: { text: string }; rest: string | null; sections: { cards: Card[] }[] }

function mcpCheck(app: string, text: string): Promise<Screen> {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, ["skeleton/mcp/server.ts"], { stdio: ["pipe", "pipe", "ignore"] });
    let out = "";
    p.stdout.setEncoding("utf8").on("data", (d: string) => (out += d));
    p.on("error", reject);
    p.on("close", () => {
      const msg = out.split("\n").filter((l) => l !== "").map((l) => JSON.parse(l) as { id: number; result: { structuredContent: { outcome: { kind: string; screen: Screen } } } }).find((m) => m.id === 2);
      if (msg?.result.structuredContent.outcome.kind !== "results") reject(new Error("no results from the MCP server"));
      else resolve(msg.result.structuredContent.outcome.screen);
    });
    p.stdin.end(
      [
        { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "e2e", version: "1" } } },
        { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "check_document", arguments: { app, text } } },
      ].map((m) => JSON.stringify(m) + "\n").join(""),
    );
  });
}

for (const app of ["funeral", "pay-range"]) {
  test(`R2.9: ${app} shows the summary and card verdicts the MCP server returns for the sample`, async ({ page }) => {
    await page.goto(`/${app}/`);
    await page.click("#sample");
    const text = await page.locator("textarea").first().inputValue();
    const screen = await mcpCheck(app, text);
    await page.click("#check");
    await page.waitForFunction(() => document.activeElement?.id === "summary");
    await expect(page.locator("#summary .headline")).toContainText(screen.headline.text);
    if (screen.rest !== null) await expect(page.locator("#summary .summary-rest")).toContainText(screen.rest);
    const cards = screen.sections.flatMap((s) => s.cards);
    expect(await page.locator(".card").evaluateAll((es) => es.map((e) => e.getAttribute("data-verdict")))).toEqual(cards.map((c) => c.verdict));
    const tags = await page.locator(".card .verdict-tag").evaluateAll((es) => es.map((e) => (e.firstChild?.textContent ?? "").trim()));
    expect(tags).toEqual(cards.map((c) => c.verdictLabel));
  });
}
