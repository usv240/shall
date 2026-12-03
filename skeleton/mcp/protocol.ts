// The MCP_Server's JSON-RPC 2.0 layer (spec 07 design, "MCP_Server"). Pure: one input line in, one
// output line or null out. No process, no stdio, no log.

export interface ToolResult {
  readonly content: readonly { readonly type: "text"; readonly text: string }[];
  readonly structuredContent?: unknown;
  readonly isError: boolean;
}

export interface ToolDef {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: { readonly type: "object"; readonly properties: Record<string, unknown>; readonly required?: readonly string[] };
  call(args: Record<string, unknown>): ToolResult;
}

export interface ServerInfo {
  readonly name: string;
  readonly version: string;
}

export const PROTOCOL_VERSIONS = ["2024-11-05", "2025-03-26", "2025-06-18"] as const;
const LATEST = PROTOCOL_VERSIONS[PROTOCOL_VERSIONS.length - 1]!;

type Id = string | number | null;

const reply = (id: Id, result: unknown) => JSON.stringify({ jsonrpc: "2.0", id, result });
const fail = (id: Id, code: number, message: string) => JSON.stringify({ jsonrpc: "2.0", id, error: { code, message } });
const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);

/** A tool failure that names no argument, document or clause text. */
const TOOL_FAILED: ToolResult = { content: [{ type: "text", text: "The tool failed. Try again, or check the arguments." }], isError: true };

/** Answers one line, or returns null for a blank line or a notification. */
export function handleMessage(line: string, tools: readonly ToolDef[], info: ServerInfo): string | null {
  if (line.trim() === "") return null;
  let msg: unknown;
  try {
    msg = JSON.parse(line);
  } catch {
    return fail(null, -32700, "Parse error");
  }
  if (!isRecord(msg)) return fail(null, -32600, "Invalid Request");
  const id: Id = typeof msg.id === "string" || typeof msg.id === "number" ? msg.id : null;
  if (msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return fail(id, -32600, "Invalid Request");
  if (!("id" in msg)) return null;
  const params = isRecord(msg.params) ? msg.params : {};
  switch (msg.method) {
    case "initialize": {
      const asked = params.protocolVersion;
      const protocolVersion = (PROTOCOL_VERSIONS as readonly unknown[]).includes(asked) ? (asked as string) : LATEST;
      return reply(id, { protocolVersion, capabilities: { tools: { listChanged: false } }, serverInfo: { name: info.name, version: info.version } });
    }
    case "ping":
      return reply(id, {});
    case "tools/list":
      return reply(id, { tools: tools.map((t) => ({ name: t.name, description: t.description, inputSchema: t.inputSchema })) });
    case "tools/call": {
      const tool = tools.find((t) => t.name === params.name);
      if (tool === undefined) return fail(id, -32602, "Unknown tool. Call tools/list to see the tools.");
      const args = isRecord(params.arguments) ? params.arguments : {};
      let result: ToolResult;
      try {
        result = tool.call(args);
      } catch {
        result = TOOL_FAILED;
      }
      return reply(id, result);
    }
    default:
      return fail(id, -32601, "Method not found");
  }
}
