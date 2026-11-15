#!/usr/bin/env node
// The only writer of .kiro/EVIDENCE.md. It only appends. See spec 01 design.md, "Developer tooling".
//
//   node scripts/evidence.mjs task [--id N] [--title T] [--spec PATH] [--no-stdin]
//   node scripts/evidence.mjs property-failure --test NAME --file PATH [--seed N]
//   node scripts/evidence.mjs verify
//
// `task` also reads a Kiro hook payload (JSON) from stdin, unless stdin is a terminal or --no-stdin is given.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const EVIDENCE_PATH = join(ROOT, ".kiro", "EVIDENCE.md");

export const HEADER =
  "# Evidence log\n" +
  "\n" +
  "Append-only. Written only by `scripts/evidence.mjs`; agent file tools are blocked from this file by a hook.\n" +
  "Each entry records `prev`, the SHA-256 of the file before it. Check the chain with `node scripts/evidence.mjs verify`.\n";

/** The only fields each kind may record. */
export const FIELDS = Object.freeze({
  task_completed: Object.freeze(["task", "title", "spec"]),
  property_failure: Object.freeze(["test", "file", "seed"]),
});

const MAX_VALUE = 200;

function sha256(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

/** One line, no control characters, bounded length. */
function clean(value) {
  return String(value)
    .replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_VALUE);
}

function gitHead() {
  try {
    return execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "none";
  }
}

export function appendEntry(path, kind, fields, deps = {}) {
  const allowed = FIELDS[kind];
  if (allowed === undefined) throw new Error(`unknown evidence kind: ${kind}`);
  for (const key of Object.keys(fields)) {
    if (!allowed.includes(key)) throw new Error(`field "${key}" is not allowed for ${kind}`);
  }
  const now = (deps.now ?? (() => new Date()))();
  const head = clean((deps.head ?? gitHead)());
  if (!existsSync(path)) writeFileSync(path, HEADER, { flag: "wx" });
  const before = readFileSync(path, "utf8");
  const lines = [`## ${now.toISOString()} ${kind}`, "", `- head: ${head}`];
  for (const key of allowed) {
    if (fields[key] !== undefined && clean(fields[key]) !== "") lines.push(`- ${key}: ${clean(fields[key])}`);
  }
  lines.push(`- prev: ${sha256(before)}`);
  appendFileSync(path, `\n${lines.join("\n")}\n`);
}

/** Recomputes the hash chain. Any edit to the header or an earlier entry breaks it. */
export function verifyText(text) {
  const errors = [];
  if (!text.startsWith(HEADER)) errors.push("the header was changed");
  const starts = [];
  const re = /\n## /g;
  for (let m = re.exec(text); m !== null; m = re.exec(text)) starts.push(m.index);
  starts.forEach((start, i) => {
    const end = i + 1 < starts.length ? starts[i + 1] : text.length;
    const entry = text.slice(start, end);
    const prev = /\n- prev: ([0-9a-f]{64})\n$/.exec(entry);
    if (prev === null) {
      errors.push(`entry ${i + 1} has no valid prev line`);
    } else if (prev[1] !== sha256(text.slice(0, start))) {
      errors.push(`entry ${i + 1} does not match the file before it`);
    }
  });
  return { ok: errors.length === 0, entries: starts.length, errors };
}

/** Takes only task id, title and spec path from a Kiro hook payload. Everything else is ignored. */
export function parseHookPayload(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return {};
  }
  const out = {};
  const pick = (keys) => {
    const stack = [data];
    while (stack.length > 0) {
      const v = stack.pop();
      if (v === null || typeof v !== "object") continue;
      for (const [k, child] of Object.entries(v)) {
        if (keys.includes(k) && (typeof child === "string" || typeof child === "number")) return String(child);
        if (typeof child === "object") stack.push(child);
      }
    }
    return undefined;
  };
  const task = pick(["taskId", "task_id"]);
  const title = pick(["taskTitle", "task_title"]);
  const spec = pick(["tasksFilePath", "tasks_file_path"]);
  if (task !== undefined) out.task = clean(task);
  if (title !== undefined) out.title = clean(title);
  if (spec !== undefined) out.spec = clean(spec);
  return out;
}

function arg(argv, name) {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && i + 1 < argv.length ? argv[i + 1] : undefined;
}

function readStdin(timeoutMs) {
  return new Promise((done) => {
    let data = "";
    const timer = setTimeout(() => {
      process.stdin.pause();
      done(data);
    }, timeoutMs);
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (c) => (data += c));
    process.stdin.on("end", () => {
      clearTimeout(timer);
      done(data);
    });
    process.stdin.on("error", () => {
      clearTimeout(timer);
      done(data);
    });
  });
}

async function main(argv) {
  const [command] = argv;
  if (command === "verify") {
    if (!existsSync(EVIDENCE_PATH)) {
      console.log("no evidence log yet");
      return 0;
    }
    const result = verifyText(readFileSync(EVIDENCE_PATH, "utf8"));
    if (result.ok) console.log(`evidence log ok: ${result.entries} entries`);
    else console.error(`evidence log broken:\n- ${result.errors.join("\n- ")}`);
    return result.ok ? 0 : 1;
  }
  if (command === "task") {
    const fromHook = process.stdin.isTTY || argv.includes("--no-stdin") ? {} : parseHookPayload(await readStdin(2000));
    const fields = { ...fromHook };
    for (const [flag, key] of [["id", "task"], ["title", "title"], ["spec", "spec"]]) {
      const v = arg(argv, flag);
      if (v !== undefined) fields[key] = v;
    }
    appendEntry(EVIDENCE_PATH, "task_completed", fields);
    console.log(`recorded task_completed${fields.task ? ` for task ${clean(fields.task)}` : ""}`);
    return 0;
  }
  if (command === "property-failure") {
    const fields = {};
    for (const key of ["test", "file", "seed"]) {
      const v = arg(argv, key);
      if (v !== undefined) fields[key] = v;
    }
    appendEntry(EVIDENCE_PATH, "property_failure", fields);
    return 0;
  }
  console.error("usage: node scripts/evidence.mjs task|property-failure|verify");
  return 2;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (err) => {
      console.error(err instanceof Error ? err.message : String(err));
      process.exit(1);
    },
  );
}
