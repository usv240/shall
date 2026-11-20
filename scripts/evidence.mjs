#!/usr/bin/env node
// The only writer of the evidence log (EVIDENCE.md in the .kiro folder). It only appends.
// See spec 01 design.md, "Developer tooling".
//
//   node scripts/evidence.mjs tasks --via hook|manual
//       Compares every .kiro/specs/*/tasks.md with HEAD and logs each task whose box
//       changed from [ ] to [x]. A task already logged for the same spec and HEAD is skipped.
//   node scripts/evidence.mjs property-failure --via hook|manual --test NAME --file PATH [--seed N]
//   node scripts/evidence.mjs note --via manual --text TEXT
//   node scripts/evidence.mjs verify

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, globSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const EVIDENCE_PATH = join(ROOT, ".kiro", "EVIDENCE.md");

export const HEADER =
  "# Evidence log\n" +
  "\n" +
  "Append-only. Written only by `scripts/evidence.mjs`; agent file tools are blocked from this file by a hook.\n" +
  "Each entry records `prev`, the SHA-256 of the file before it. Check the chain with `node scripts/evidence.mjs verify`.\n";

/** The only fields each kind may record. `via` is required on every entry. */
export const FIELDS = Object.freeze({
  task_completed: Object.freeze(["via", "task", "title", "spec"]),
  // cause is last, so entries without it keep the same fields in the same order.
  property_failure: Object.freeze(["via", "test", "file", "seed", "cause"]),
  note: Object.freeze(["via", "note"]),
});
// hook: run by a Kiro hook. manual: run by hand. reporter: written by scripts/evidence-reporter.ts inside Vitest.
export const VIA = Object.freeze(["hook", "manual", "reporter"]);

const MAX_VALUE = 300;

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
  if (!VIA.includes(fields.via)) throw new Error(`every entry needs via: hook, via: manual or via: reporter`);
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

const TASK_LINE = /^\s*- \[( |x|X)\] (\d+(?:\.\d+)*)\.?\s+(.*)$/;

function boxes(text) {
  const out = new Map();
  for (const line of (text ?? "").split(/\r?\n/)) {
    const m = TASK_LINE.exec(line);
    if (m !== null && !out.has(m[2])) out.set(m[2], { done: m[1] !== " ", title: clean(m[3]) });
  }
  return out;
}

/** Tasks ticked in `workText` that were not ticked in `headText` (null: the file is not in HEAD). */
export function changedTasks(headText, workText) {
  const before = boxes(headText);
  const out = [];
  for (const [task, { done, title }] of boxes(workText)) {
    if (done && before.get(task)?.done !== true) out.push({ task, title });
  }
  return out;
}

/** True if the log already has a task_completed entry for this spec, task and HEAD. */
export function alreadyLogged(logText, spec, task, head) {
  return logText
    .split(/\n(?=## )/)
    .some(
      (entry) =>
        /^## \S+ task_completed$/m.test(entry) &&
        entry.includes(`\n- task: ${task}\n`) &&
        entry.includes(`\n- spec: ${spec}\n`) &&
        entry.includes(`\n- head: ${head}\n`),
    );
}

function arg(argv, name) {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && i + 1 < argv.length ? argv[i + 1] : undefined;
}

function gitShowHead(relPath) {
  try {
    return execFileSync("git", ["show", `HEAD:${relPath}`], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 24 });
  } catch {
    return null;
  }
}

function logTasks(via) {
  const head = gitHead();
  let logged = 0;
  for (const rel of globSync(".kiro/specs/*/tasks.md", { cwd: ROOT }).map((p) => p.split("\\").join("/")).sort()) {
    const work = readFileSync(join(ROOT, rel), "utf8");
    for (const { task, title } of changedTasks(gitShowHead(rel), work)) {
      const log = existsSync(EVIDENCE_PATH) ? readFileSync(EVIDENCE_PATH, "utf8") : "";
      if (alreadyLogged(log, rel, task, head)) continue;
      appendEntry(EVIDENCE_PATH, "task_completed", { via, task, title, spec: rel }, { head: () => head });
      console.log(`recorded task ${task} of ${rel}`);
      logged++;
    }
  }
  if (logged === 0) console.log("no newly ticked tasks");
  return 0;
}

async function main(argv) {
  const [command] = argv;
  const via = arg(argv, "via");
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
  if (command === "tasks") return logTasks(via);
  if (command === "property-failure") {
    const fields = { via };
    for (const key of ["test", "file", "seed"]) {
      const v = arg(argv, key);
      if (v !== undefined) fields[key] = v;
    }
    appendEntry(EVIDENCE_PATH, "property_failure", fields);
    return 0;
  }
  if (command === "note") {
    appendEntry(EVIDENCE_PATH, "note", { via, note: arg(argv, "text") ?? "" });
    console.log("recorded note");
    return 0;
  }
  console.error("usage: node scripts/evidence.mjs tasks|property-failure|note|verify --via hook|manual|reporter");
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
