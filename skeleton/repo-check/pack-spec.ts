// Pack module and pack spec agree (R11).
import { containsVerbatim } from "../src/normalize.ts";
import type { RulePack } from "../src/types.ts";
import type { RepoFailure, RepoReader } from "./types.ts";

export interface SpecCriterion {
  /** 0-based line index in the file. */
  readonly line: number;
  readonly text: string;
  readonly clauseIds: readonly string[];
}

const CRITERIA_HEADING = /^####\s+Acceptance Criteria\s*$/;
const ANY_HEADING = /^#{1,6}\s/;
const CRITERION = /^\d+\.\s/;
const CITATION = /\[clause:([a-z0-9][a-z0-9.-]*)\]/g;

function citations(text: string): string[] {
  return [...text.matchAll(CITATION)].map((m) => m[1]!);
}

/** Numbered lines under each "#### Acceptance Criteria" heading, up to the next heading. */
export function parseCriteria(requirementsMd: string): SpecCriterion[] {
  const lines = requirementsMd.split(/\r?\n/);
  const out: SpecCriterion[] = [];
  let inCriteria = false;
  lines.forEach((line, i) => {
    if (CRITERIA_HEADING.test(line)) {
      inCriteria = true;
      return;
    }
    if (ANY_HEADING.test(line)) {
      inCriteria = false;
      return;
    }
    if (inCriteria && CRITERION.test(line)) out.push({ line: i, text: line, clauseIds: citations(line) });
  });
  return out;
}

/** Every `[clause:<id>]` anywhere in the file. */
export function citedClauseIds(requirementsMd: string): Set<string> {
  return new Set(citations(requirementsMd));
}

export async function checkPackSpecs(reader: RepoReader, packs: readonly RulePack[]): Promise<RepoFailure[]> {
  const failures: RepoFailure[] = [];
  for (const pack of packs) {
    const path = `${pack.specPath.replace(/\/+$/, "")}/requirements.md`;
    const bytes = await reader.read(path);
    if (bytes === null) {
      failures.push({ code: "spec_missing", path, message: `pack ${pack.id}: no requirements.md at its specPath` });
      continue;
    }
    const spec = new TextDecoder("utf-8").decode(bytes);
    for (const c of parseCriteria(spec)) {
      if (c.clauseIds.length === 0) {
        failures.push({ code: "criterion_uncited", path, item: `line ${c.line + 1}`, message: `pack ${pack.id}: acceptance criterion cites no clause` });
      }
    }
    const cited = citedClauseIds(spec);
    const declared = new Set(pack.clauses.map((c) => c.id as string));
    for (const id of declared) {
      if (!cited.has(id)) failures.push({ code: "clause_not_in_spec", path, item: id, message: `pack ${pack.id}: clause not cited in its spec` });
    }
    for (const id of cited) {
      if (!declared.has(id)) failures.push({ code: "spec_cites_unknown_clause", path, item: id, message: `pack ${pack.id}: spec cites a clause the module does not declare` });
    }
    for (const field of pack.fields) {
      if (field.confirm !== undefined && !containsVerbatim(spec, field.confirm.question)) {
        failures.push({ code: "scope_question_not_in_spec", path, item: field.id, message: `pack ${pack.id}: scope question not found verbatim in its spec` });
      }
    }
  }
  return failures;
}
