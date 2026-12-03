#!/usr/bin/env node
// Hook_Log wrapper (spec 07 R7). A hook's command runs through it:
//
//   node scripts/hook-log.mjs <hook-name> <Trigger> -- <command...>
//
// It reads the hook's stdin in full, runs the command with a shell, gives it the same stdin, passes
// its stdout, stderr and exit code through, and appends one line to docs/agent-runs/hook-runs.tsv:
// the time, the hook name, the trigger, the exit code and the time taken. Nothing else: no stdin,
// no output, no path, no document text (legal.md, "Privacy"). SHALL_HOOK_LOG names another file, for tests.

import { spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const HOOK_LOG = "docs/agent-runs/hook-runs.tsv";
const NAME = /^[a-z0-9-]+$/;
const TRIGGER = /^[A-Za-z]+$/;

export function parseArgs(argv) {
  const [name, trigger, sep, ...rest] = argv;
  if (!NAME.test(name ?? "") || !TRIGGER.test(trigger ?? "") || sep !== "--" || rest.length === 0) {
    throw new Error("usage: node scripts/hook-log.mjs <hook-name> <Trigger> -- <command...>");
  }
  return { name, trigger, command: rest.join(" ") };
}

export function formatLine({ time, name, trigger, code, ms }) {
  return `${time.toISOString()}\t${name}\t${trigger}\texit=${code}\t${Math.max(0, Math.round(ms))}ms`;
}

/** Runs one hook. `deps.run(command, stdin)` returns the exit code; `deps.append(line)` writes the log. */
export function runHook({ name, trigger, command, stdin }, deps) {
  const start = deps.now();
  const code = deps.run(command, stdin);
  deps.append(formatLine({ time: new Date(start), name, trigger, code, ms: deps.now() - start }));
  return code;
}

function realRun(command, stdin) {
  const r = spawnSync(command, { cwd: ROOT, input: stdin, shell: true, stdio: ["pipe", "inherit", "inherit"] });
  return r.status ?? 1;
}

function realAppend(line) {
  const path = process.env.SHALL_HOOK_LOG ?? join(ROOT, ...HOOK_LOG.split("/"));
  appendFileSync(path, line + "\n");
}

async function readStdin() {
  if (process.stdin.isTTY) return "";
  let s = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) s += chunk;
  return s;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    process.exit(2);
  }
  const stdin = await readStdin();
  process.exitCode = runHook({ ...args, stdin }, { run: realRun, append: realAppend, now: () => Date.now() });
}
