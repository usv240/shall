// The skeleton's stdio MCP server (spec 07 R2). Run it with: node skeleton/mcp/server.ts
// One JSON-RPC message per line on stdin, one answer per line on stdout. It opens no connection,
// writes no file and logs no document text: stderr gets one start line with counts only.
import { createInterface } from "node:readline";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { localIsoDate } from "../browser/check-run.ts";
import { loadMcpApps, repoSources } from "./load.ts";
import { handleMessage } from "./protocol.ts";
import { makeTools } from "./tools.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const INFO = { name: "shall", version: "1.0.0" };

const apps = await loadMcpApps(ROOT);
const tools = makeTools(apps, repoSources(ROOT), () => localIsoDate(new Date()));
const packs = apps.flatMap((a) => a.config.packs);
const clauses = packs.reduce((n, s) => n + s.pack.clauses.length, 0);
process.stderr.write(`shall mcp: ${apps.length} apps, ${packs.length} packs, ${clauses} clauses\n`);

const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const line of lines) {
  const out = handleMessage(line, tools, INFO);
  if (out !== null) process.stdout.write(out + "\n");
}
