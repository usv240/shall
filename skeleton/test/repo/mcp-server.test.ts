// Spec 07 R2.6 to R2.8: the MCP_Server process over stdio, its imports and its workspace config.
// The server is started as a child process with Node.js; the test talks to it over pipes only.
import { spawn } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROOT } from "./shipped-packs.ts";

const SERVER = "skeleton/mcp/server.ts";

function talk(lines: string[]): Promise<{ out: string[]; err: string; code: number | null }> {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [SERVER], { cwd: ROOT, stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    let err = "";
    p.stdout.setEncoding("utf8").on("data", (d: string) => (out += d));
    p.stderr.setEncoding("utf8").on("data", (d: string) => (err += d));
    p.on("error", reject);
    p.on("close", (code) => resolve({ out: out.split("\n").filter((l) => l !== ""), err, code }));
    p.stdin.end(lines.map((l) => l + "\n").join(""));
  });
}

describe("MCP server process", () => {
  it("R2.1, R2.7: over stdio it answers initialize, tools/list and check_document, and stderr holds only the start line", async () => {
    const sample = (await import("../../../apps/funeral/src/sample.ts")).sampleDocument;
    const { out, err, code } = await talk([
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } } }),
      JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
      JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
      JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "check_document", arguments: { app: "funeral", text: sample } } }),
    ]);
    expect(code).toBe(0);
    const msgs = out.map((l) => JSON.parse(l) as { id: number; result: any });
    expect(msgs.map((m) => m.id)).toEqual([1, 2, 3]);
    expect(msgs[0]!.result.serverInfo.name).toBe("shall");
    expect(msgs[1]!.result.tools.map((t: { name: string }) => t.name)).toEqual(["list_packs", "check_document", "quote_clause"]);
    expect(msgs[2]!.result.structuredContent.outcome.screen.summary).toBe("1 possible violation, 3 pass");
    expect(err.trim()).toMatch(/^shall mcp: 2 apps, \d+ packs, \d+ clauses$/);
    expect(err).not.toContain("Embalming");
  }, 30_000);

  it("R2.7: the server's modules import no network, file-writing or process-spawning module", () => {
    const files = globSync("skeleton/mcp/*.ts", { cwd: ROOT });
    expect(files.length).toBeGreaterThanOrEqual(4);
    for (const f of files) {
      const src = readFileSync(ROOT + f, "utf8");
      for (const m of ["node:net", "node:http", "node:https", "node:http2", "node:dgram", "node:tls", "node:child_process", "fetch(", "WebSocket", "writeFile", "appendFile", "createWriteStream"]) expect(src.includes(m), `${f}: ${m}`).toBe(false);
    }
  });

  it("R2.8: .kiro/settings/mcp.json starts the server as shall, with node and the server path", () => {
    const cfg = JSON.parse(readFileSync(ROOT + ".kiro/settings/mcp.json", "utf8")) as { mcpServers: Record<string, { command: string; args: string[] }> };
    expect(cfg.mcpServers.shall).toMatchObject({ command: "node", args: [SERVER] });
  });
});
