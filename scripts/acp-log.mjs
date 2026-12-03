#!/usr/bin/env node
// Turns the JSON Lines of `kiro-cli chat --output-format stream-json` into a Markdown Run_Record
// (spec 07 design, "Run records"): the run's engine, session, duration and credits, each tool call
// with its input and output cut to a short length, and the agent's final text.
//
//   node scripts/acp-log.mjs <run.jsonl> <out.md> --title TITLE --command COMMAND [--note TEXT]
//
// The input file is read as UTF-8, or as UTF-16 when it starts with a UTF-16 byte order mark.

import { readFileSync, writeFileSync } from "node:fs";

const IN_CUT = 400;
const OUT_CUT = 900;

export function readJsonLines(bytes) {
  const text = bytes[0] === 0xff && bytes[1] === 0xfe ? bytes.subarray(2).toString("utf16le") : bytes.toString("utf8").replace(/^\uFEFF/, "");
  return text.split(/\r?\n/).filter((l) => l.trim() !== "").map((l) => JSON.parse(l));
}

const cut = (s, n) => (s.length > n ? `${s.slice(0, n)} [cut, ${s.length} characters in all]` : s);
const oneLine = (s) => s.replace(/\r?\n/g, "\\n");
/** Copy rules: a dash quoted from a tool output is written by name, as tasks.md does. */
const named = (s) => s.replaceAll("\u2014", "[EM DASH]").replaceAll("\u2013", "[EN DASH]");
const fence = (s) => "```\n" + named(s).replaceAll("```", "'''") + "\n```";

/** Each tool call in order: title, input, final status and output text. */
export function toolCalls(events) {
  const calls = new Map();
  for (const e of events) {
    if (e.type !== "sessionUpdate") continue;
    const u = e.data?.update;
    if (u?.sessionUpdate !== "tool_call" && u?.sessionUpdate !== "tool_call_update") continue;
    const c = calls.get(u.toolCallId) ?? { id: u.toolCallId, title: "", input: undefined, status: "", output: "" };
    if (typeof u.title === "string" && u.title !== "") c.title = u.title;
    if (u.rawInput !== undefined) c.input = u.rawInput;
    if (typeof u.status === "string") c.status = u.status;
    for (const part of u.content ?? []) if (part?.content?.type === "text") c.output = part.content.text;
    calls.set(u.toolCallId, c);
  }
  return [...calls.values()];
}

export function render(events, { title, command, note }) {
  const started = events.find((e) => e.type === "runStarted")?.data ?? {};
  const finished = events.find((e) => e.type === "runFinished")?.data ?? {};
  const meta = events.find((e) => e.type === "metadata")?.data ?? {};
  const credits = (meta.meteringUsage ?? []).map((m) => `${Number(m.value).toFixed(2)} ${m.unitPlural ?? m.unit}`).join(", ");
  const calls = toolCalls(events);
  const out = [`# ${title}`, ""];
  if (note) out.push(note, "");
  out.push(
    `- Command: \`${command}\``,
    `- Engine: ${started.engine ?? "unknown"}; session ${finished.sessionId ?? meta.sessionId ?? "unknown"}; status ${finished.status ?? "unknown"}, stop reason ${finished.stopReason ?? "unknown"}`,
    `- Turn time: ${meta.turnDurationMs === undefined ? "unknown" : `${Math.round(meta.turnDurationMs / 1000)} s`}; usage: ${credits || "unknown"}`,
    `- Tool calls: ${calls.length}. Inputs are cut at ${IN_CUT} and outputs at ${OUT_CUT} characters. An en or em dash in a tool output is written [EN DASH] or [EM DASH]. The raw JSON Lines were not kept.`,
    "",
    "## Tool calls",
    "",
  );
  calls.forEach((c, i) => {
    out.push(`### ${i + 1}. ${c.title || c.id} (${c.status || "no status"})`, "", "Input:", "", fence(cut(oneLine(JSON.stringify(c.input ?? {})), IN_CUT)), "", "Output:", "", fence(cut(c.output, OUT_CUT)), "");
  });
  out.push("## Final answer", "", named((finished.finalText ?? "").trim()), "");
  return out.join("\n");
}

function arg(argv, name) {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && i + 1 < argv.length ? argv[i + 1] : undefined;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll("\\", "/").split("/").pop())) {
  const [, , inPath, outPath] = process.argv;
  if (!inPath || !outPath) {
    console.error("usage: node scripts/acp-log.mjs <run.jsonl> <out.md> --title TITLE --command COMMAND [--note TEXT]");
    process.exit(2);
  }
  const events = readJsonLines(readFileSync(inPath));
  writeFileSync(outPath, render(events, { title: arg(process.argv, "title") ?? "Kiro CLI run", command: arg(process.argv, "command") ?? "unknown", note: arg(process.argv, "note") }));
  console.log(`wrote ${outPath}: ${toolCalls(events).length} tool calls`);
}
