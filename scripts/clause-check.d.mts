// Types for scripts/clause-check.mjs.
export function report(
  counts: { clauses: number; packs: number; sources: number },
  failures: readonly { code: string; path: string; item?: string; message: string }[],
): { code: number; lines: string[] };
