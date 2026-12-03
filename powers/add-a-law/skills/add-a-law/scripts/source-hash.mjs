#!/usr/bin/env node
// Prints the sha256sum line of one saved source for docs/sources.md, and checks a .txt file starts
// with the header the add-a-law skill asks for. Reads only; writes nothing.
//
//   node powers/add-a-law/skills/add-a-law/scripts/source-hash.mjs docs/sources/<file>

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const HEADER = ["Title:", "Source URL:", "Retrieved:", "Method:"];

export function headerProblems(text) {
  const lines = text.split(/\r?\n/).slice(0, 12);
  const missing = HEADER.filter((h) => !lines.some((l) => l.startsWith(h)));
  const retrieved = lines.find((l) => l.startsWith("Retrieved:"));
  if (retrieved !== undefined && !/^Retrieved: \d{4}-\d{2}-\d{2}\s*$/.test(retrieved)) missing.push("Retrieved: YYYY-MM-DD");
  return missing;
}

export function sumLine(relPath, bytes) {
  return `${createHash("sha256").update(bytes).digest("hex")}  ${relPath.replaceAll("\\", "/")}`;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rel = process.argv[2];
  if (!rel) {
    console.error("usage: node powers/add-a-law/skills/add-a-law/scripts/source-hash.mjs docs/sources/<file>");
    process.exit(2);
  }
  const bytes = readFileSync(rel);
  if (rel.endsWith(".txt")) {
    const problems = headerProblems(bytes.toString("utf8"));
    console.log(problems.length === 0 ? "header: complete" : `header: missing ${problems.join(", ")}`);
    if (problems.length > 0) process.exitCode = 1;
  }
  console.log(sumLine(rel, bytes));
}
