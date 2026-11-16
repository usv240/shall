// Types for scripts/guard-evidence.mjs.
export const FILE_TOOLS: readonly string[];
export const SHELL_TOOLS: readonly string[];
/** True when the tool call would touch the evidence log. `root` defaults to the repository root. */
export function targetsEvidence(payload: unknown, root?: string): boolean;
/** True when `p` (trimmed, either separator, relative to `root` or absolute) is the evidence log. */
export function isEvidencePath(p: unknown, root?: string): boolean;
