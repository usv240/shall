// Types for scripts/hook-log.mjs.
export const HOOK_LOG: string;
export function parseArgs(argv: readonly string[]): { name: string; trigger: string; command: string };
export function formatLine(l: { time: Date; name: string; trigger: string; code: number; ms: number }): string;
export function runHook(
  hook: { name: string; trigger: string; command: string; stdin: string },
  deps: { run(command: string, stdin: string): number; append(line: string): void; now(): number },
): number;
