#!/usr/bin/env node
// PreToolUse hook: blocks agent tools from touching .kiro/EVIDENCE.md directly.
// Only scripts/evidence.mjs may write it. Exit 2 blocks the tool call; exit 0 lets it through.

import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const TARGET = /(^|[\\/\s'"`])\.kiro[\\/]evidence\.md($|[\s'"`;|&)])/i;

/** True if any string anywhere in the hook payload refers to .kiro/EVIDENCE.md. */
export function targetsEvidence(payload) {
  const stack = [payload];
  while (stack.length > 0) {
    const v = stack.pop();
    if (typeof v === "string") {
      if (TARGET.test(v)) return true;
    } else if (v !== null && typeof v === "object") {
      stack.push(...Object.values(v));
    }
  }
  return false;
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
    process.stderr.write(".kiro/EVIDENCE.md is append-only and written only by scripts/evidence.mjs. Do not edit it with agent tools.\n");
    return 2;
  }
  return 0;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((code) => process.exit(code), () => process.exit(0));
}
