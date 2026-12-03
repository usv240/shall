#!/usr/bin/env node
// The clause check (spec 07 R6): runs spec 01's Repository_Check over every registered pack, so the
// clause-auditor agent's reading ends with a machine check. It prints counts, and for each failure
// only its code, path and item. Exit 0 when there is no failure, 1 otherwise.
//
//   node scripts/clause-check.mjs

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function report(counts, failures) {
  const lines = [`clause check: ${counts.clauses} clauses in ${counts.packs} packs, ${counts.sources} source files, ${failures.length} failures`];
  for (const f of failures) lines.push([f.code, f.path, f.item ?? ""].join("\t"));
  return { code: failures.length === 0 ? 0 : 1, lines };
}

async function main() {
  const rc = await import("../skeleton/repo-check/index.ts");
  const reader = rc.nodeRepoReader(ROOT);
  const packs = await rc.loadRegisteredPacks(ROOT);
  const failures = await rc.checkRepository(reader, packs);
  const sources = (await reader.list("docs/sources")).length;
  const clauses = packs.reduce((n, p) => n + p.clauses.length, 0);
  const r = report({ clauses, packs: packs.length, sources }, failures);
  for (const l of r.lines) console.log(l);
  return r.code;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((c) => (process.exitCode = c), (e) => {
    console.error(`clause check could not run: ${e?.code ?? e?.name ?? "error"}`);
    process.exitCode = 1;
  });
}
