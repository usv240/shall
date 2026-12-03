// Spec 07, the MCP_Server's JSON-RPC layer (R2.1, R2.2, R2.5, P2). Pure: no process, no stdio.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { handleMessage, type ToolDef } from "../../mcp/protocol.ts";

const INFO = { name: "shall", version: "0.0.0" };
const ECHO: ToolDef = {
  name: "echo",
  description: "Echoes its text argument.",
  inputSchema: { type: "object", properties: { text: { type: "string" } }, required: ["text"] },
  call: (args) => ({ content: [{ type: "text", text: String(args.text) }], isError: false }),
};
const THROWS: ToolDef = { ...ECHO, name: "throws", call: () => { throw new Error("secret document text"); } };
const TOOLS = [ECHO, THROWS];
const ask = (msg: unknown) => {
  const out = handleMessage(JSON.stringify(msg), TOOLS, INFO);
  return out === null ? null : (JSON.parse(out) as Record<string, any>);
};

const arbId = fc.oneof(fc.integer(), fc.string({ maxLength: 8 }));
const arbMethod = fc.constantFrom("initialize", "ping", "tools/list", "tools/call", "resources/list", "notifications/initialized", "x");
const arbParams = fc.oneof(
  fc.constant(undefined),
  fc.record({ name: fc.constantFrom("echo", "throws", "nope", 3), arguments: fc.oneof(fc.constant(undefined), fc.dictionary(fc.string({ maxLength: 5 }), fc.jsonValue())) }, { requiredKeys: [] }),
  fc.jsonValue(),
);
const arbRequest = fc.record({ jsonrpc: fc.constantFrom("2.0", "2.0", "1.0"), id: arbId, method: arbMethod, params: arbParams }, { requiredKeys: ["jsonrpc", "method"] });
const arbLine = fc.oneof(arbRequest.map((r) => JSON.stringify(r)), fc.string({ maxLength: 40 }), fc.jsonValue().map((v) => JSON.stringify(v)));

describe("MCP protocol", () => {
  it("P2 (toolbox): every input line gets at most one answer, valid JSON-RPC 2.0 with the request's id, and none for a notification", () => {
    fc.assert(
      fc.property(arbLine, (line) => {
        const out = handleMessage(line, TOOLS, INFO);
        let parsed: unknown;
        try {
          parsed = JSON.parse(line);
        } catch {
          parsed = undefined;
        }
        const isObj = parsed !== null && typeof parsed === "object" && !Array.isArray(parsed);
        const isNotification = isObj && !("id" in (parsed as object)) && (parsed as { jsonrpc?: unknown }).jsonrpc === "2.0" && typeof (parsed as { method?: unknown }).method === "string";
        if (line.trim() === "" || isNotification) {
          expect(out).toBeNull();
          return;
        }
        expect(out).not.toBeNull();
        expect(out!.includes("\n")).toBe(false);
        const msg = JSON.parse(out!) as Record<string, unknown>;
        expect(msg.jsonrpc).toBe("2.0");
        expect("result" in msg !== "error" in msg).toBe(true);
        const id = isObj ? (parsed as { id?: unknown }).id : undefined;
        const validId = typeof id === "string" || typeof id === "number";
        expect(msg.id).toEqual(validId ? id : null);
      }),
    );
  });

  it("R2.1: initialize answers the protocol version, the tools capability and the server name", () => {
    const r = ask({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "t", version: "1" } } });
    expect(r!.result).toEqual({ protocolVersion: "2025-03-26", capabilities: { tools: { listChanged: false } }, serverInfo: INFO });
    const latest = ask({ jsonrpc: "2.0", id: 2, method: "initialize", params: { protocolVersion: "1999-01-01" } });
    expect(latest!.result.protocolVersion).toBe("2025-06-18");
  });

  it("R2.1: a notification gets no answer, and a parse error answers -32700 with id null", () => {
    expect(ask({ jsonrpc: "2.0", method: "notifications/initialized" })).toBeNull();
    expect(JSON.parse(handleMessage("{not json", TOOLS, INFO)!)).toMatchObject({ jsonrpc: "2.0", id: null, error: { code: -32700 } });
    expect(handleMessage("   ", TOOLS, INFO)).toBeNull();
  });

  it("R2.1: tools/list lists each tool with its input schema, and an unknown method answers -32601", () => {
    expect(ask({ jsonrpc: "2.0", id: "a", method: "tools/list" })!.result.tools.map((t: ToolDef) => t.name)).toEqual(["echo", "throws"]);
    expect(ask({ jsonrpc: "2.0", id: 3, method: "resources/list" })!.error.code).toBe(-32601);
  });

  it("R2.5: an unknown tool answers -32602, and a tool that throws gives a tool error without its message", () => {
    expect(ask({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "nope", arguments: {} } })!.error.code).toBe(-32602);
    const r = ask({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "throws", arguments: {} } })!;
    expect(r.result.isError).toBe(true);
    expect(JSON.stringify(r)).not.toContain("secret document text");
    expect(ask({ jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: "echo", arguments: { text: "hi" } } })!.result).toEqual({ content: [{ type: "text", text: "hi" }], isError: false });
  });
});
