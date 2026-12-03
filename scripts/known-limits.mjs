#!/usr/bin/env node
// The opposing-counsel SessionStart hook (spec 07 R5.3). Prints what the checker already says it
// does not check: each App's "It does not check" list and the limits table of the spec 07 design.
// Its stdout goes into the agent's context. Reads only.
//
//   node scripts/known-limits.mjs

import { globSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DESIGN = ".kiro/specs/07-full-kiro-toolbox/design.md";

/** The data rows of the table under "## Limits found by opposing-counsel" or its "###" form. */
export function limitsRows(design) {
  const lines = design.split(/\r?\n/);
  const at = lines.findIndex((l) => /^#{2,3} Limits found by opposing-counsel/.test(l));
  if (at < 0) return [];
  const rows = [];
  let seenHeader = false;
  for (const l of lines.slice(at + 1)) {
    if (/^#{1,3} /.test(l)) break;
    if (!l.startsWith("|")) continue;
    if (!seenHeader) {
      seenHeader = true;
      continue;
    }
    if (/^\|[\s:|-]+\|$/.test(l)) continue;
    rows.push(l);
  }
  return rows;
}

async function main() {
  const out = ["Known limits of the checker. A document that hits one of these is a known limit, not a new finding.", ""];
  for (const rel of globSync("apps/*/src/config.ts", { cwd: ROOT }).map((p) => p.replaceAll("\\", "/")).sort()) {
    const { config } = await import(pathToFileURL(join(ROOT, rel)).href);
    for (const line of config.notChecked) out.push(`${rel.split("/")[1]}: ${line}`);
  }
  out.push("", "Limits found by opposing-counsel so far:");
  const rows = limitsRows(readFileSync(join(ROOT, DESIGN), "utf8"));
  out.push(...(rows.length === 0 ? ["none recorded yet"] : rows));
  console.log(out.join("\n"));
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
