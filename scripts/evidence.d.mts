// Types for scripts/evidence.mjs.
export type EvidenceKind = "task_completed" | "property_failure" | "note";
export interface EvidenceDeps {
  now?: () => Date;
  head?: () => string;
}
export interface VerifyResult {
  ok: boolean;
  entries: number;
  errors: string[];
}
export const HEADER: string;
export const EVIDENCE_PATH: string;
export const FIELDS: Readonly<Record<EvidenceKind, readonly string[]>>;
export const VIA: readonly ["hook", "manual"];
export function appendEntry(path: string, kind: EvidenceKind, fields: Record<string, string>, deps?: EvidenceDeps): void;
export function verifyText(text: string): VerifyResult;
export function changedTasks(headText: string | null, workText: string): { task: string; title: string }[];
export function alreadyLogged(logText: string, spec: string, task: string, head: string): boolean;
