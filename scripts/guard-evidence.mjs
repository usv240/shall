#!/usr/bin/env node
// PreToolUse hook: stops agent tools from touching the evidence log directly.
// Only scripts/evidence.mjs may write it. Exit 2 blocks the tool call; exit 0 lets it through.
//
// File tools are blocked only when an argument resolves exactly to the log. Text being written is not a path.
// Shell tools keep a substring check on their command. If the tool cannot be told from the payload,
// the guard falls back to the substring check over the whole payload.

import { appendFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LOG_PARTS = [".kiro", "EVIDENCE.md"];

export const FILE_TOOLS = Object.freeze(["fs_write", "str_replace", "fs_append", "delete_file", "smart_relocate"]);
export const SHELL_TOOLS = Object.freeze(["execute_pwsh", "control_pwsh_process"]);
// Arguments that hold the text being written. Every other string argument is treated as a possible path,
// so a path under an unexpected argument name is still checked (over-blocking is safe; under-blocking is not).
const CONTENT_KEYS = new Set(["text", "content", "contents", "fileText", "newStr", "oldStr", "new_str", "old_str", "explanation"]);
const NAME_KEYS = ["tool_name", "toolName", "tool", "name"];
const INPUT_KEYS = ["tool_input", "toolInput", "input", "arguments", "args", "parameters"];

const SUBSTRING = /(^|[\\/\s'"`])\.kiro[\\/]evidence\.md($|[\s'"`;|&)>])/i;

function canonical(p) {
  const r = resolve(p);
  return process.platform === "win32" ? r.toLowerCase() : r;
}

/** True when `p`, trimmed and with either separator, resolves (relative to `root`, or absolute) to the log. */
export function isEvidencePath(p, root = ROOT) {
  if (typeof p !== "string") return false;
  const trimmed = p.trim();
  if (trimmed === "") return false;
  const native = trimmed.replace(/[\\/]+/g, "/").split("/").join(process.platform === "win32" ? "\\" : "/");
  const full = isAbsolute(native) || /^[A-Za-z]:/.test(native) ? native : join(root, native);
  return canonical(full) === canonical(join(root, ...LOG_PARTS));
}

function strings(v, out = []) {
  if (typeof v === "string") out.push(v);
  else if (v !== null && typeof v === "object") for (const x of Object.values(v)) strings(x, out);
  return out;
}

/** Every string in `v` except values under CONTENT_KEYS, at any depth. */
function argStrings(v, out = []) {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) for (const x of v) argStrings(x, out);
  else if (v !== null && typeof v === "object") for (const [k, x] of Object.entries(v)) if (!CONTENT_KEYS.has(k)) argStrings(x, out);
  return out;
}

function toolOf(payload) {
  if (payload === null || typeof payload !== "object") return { name: undefined, input: undefined };
  const name = NAME_KEYS.map((k) => payload[k]).find((v) => typeof v === "string" && (FILE_TOOLS.includes(v) || SHELL_TOOLS.includes(v)));
  const input = INPUT_KEYS.map((k) => payload[k]).find((v) => v !== null && typeof v === "object");
  return { name, input };
}

export function targetsEvidence(payload, root = ROOT) {
  const { name, input } = toolOf(payload);
  if (name !== undefined && FILE_TOOLS.includes(name)) {
    return argStrings(input ?? payload).some((s) => isEvidencePath(s, root));
  }
  if (name !== undefined && SHELL_TOOLS.includes(name)) {
    return strings(input ?? payload).some((s) => SUBSTRING.test(s));
  }
  return strings(payload).some((s) => SUBSTRING.test(s));
}

async function main() {
  let raw = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) raw += chunk;
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return 0;
  }
  if (targetsEvidence(payload)) {
    process.stderr.write("The evidence log is append-only and written only by scripts/evidence.mjs. Do not edit it with agent tools.\n");
    logBlock();
    return 2;
  }
  return 0;
}

// Spec 07 R7 (D8): one Hook_Log line per block, never per call. Names and an exit code only.
function logBlock() {
  try {
    const path = process.env.SHALL_HOOK_LOG ?? join(ROOT, "docs", "agent-runs", "hook-runs.tsv");
    appendFileSync(path, `${new Date().toISOString()}\tevidence-guard\tPreToolUse\texit=2\t0ms\n`);
  } catch {
    // The block stands even when the log cannot be written.
  }
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((code) => process.exit(code), () => process.exit(0));
}
