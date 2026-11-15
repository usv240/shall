// Shared fast-check generators for spec 01. See design.md, "Testing".
import { createHash } from "node:crypto";
import fc from "fast-check";
import type { Clause, ClauseId, FieldDecl, FieldId, IsoDate, RulePack } from "../src/types.ts";

const enc = new TextEncoder();

export function utf8(s: string): Uint8Array {
  return enc.encode(s);
}

export function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

// ---------- Normalization ----------

/** A letter that NFKC leaves unchanged and that is not a combining mark (P13). */
export function isStableLetter(c: string): boolean {
  return /^\p{L}$/u.test(c) && c.normalize("NFKC") === c && !/\p{M}/u.test(c);
}

export const arbStableLetter: fc.Arbitrary<string> = fc.oneof(
  fc.constantFrom(..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZéüßøçñ"),
  fc
    .integer({ min: 0x41, max: 0x2ffff })
    .map((cp) => String.fromCodePoint(cp))
    .filter(isStableLetter),
);

/** Characters that exercise every normalization step, plus arbitrary code points. */
const TRICKY = [
  "-", "\u2010", "\u2011", "\u2013", "\u2014", "\u2212", "\u00AD",
  "\n", "\r", "\r\n", "\t", " ", "\u00A0", "\u2028", "\u3000",
  "\u2018", "\u2019", "\u201C", "\u201D", "'", '"',
  "\uFB01", "\uFF21", "\u0301", "\u0308", "e", "a", "Z", "\u1100", "\u1161", "\u11A8",
];

export const arbNormInput: fc.Arbitrary<string> = fc
  .array(
    fc.oneof(
      { weight: 3, arbitrary: fc.constantFrom(...TRICKY) },
      { weight: 1, arbitrary: fc.string({ unit: "binary", minLength: 1, maxLength: 1 }) },
      { weight: 2, arbitrary: arbStableLetter },
    ),
    { maxLength: 40 },
  )
  .map((parts) => parts.join(""));

// ---------- Repositories for the Repository_Check ----------

export const arbWord: fc.Arbitrary<string> = fc.stringMatching(/^[a-z]{1,8}$/);

export interface GeneratedSource {
  readonly path: string;
  readonly kind: "law" | "guidance";
  readonly text: string;
}

export interface GeneratedRepo {
  readonly files: Map<string, Uint8Array>;
  readonly sources: readonly GeneratedSource[];
  readonly pack: RulePack;
  readonly specPath: string;
  readonly specText: string;
  readonly newline: "\n" | "\r\n";
}

export function manifestText(files: ReadonlyMap<string, Uint8Array>, newline: "\n" | "\r\n"): string {
  const lines = [...files.entries()]
    .filter(([p]) => p.startsWith("docs/sources/"))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([p, b]) => `${sha256Hex(b)}  ${p}`);
  return ["# Sources", "", "Text before the block.", "", "```sha256", ...lines, "```", "", "Text after."].join(newline) + newline;
}

export function makePack(parts: {
  id: string;
  specPath: string;
  clauses: readonly Clause[];
  fields?: readonly FieldDecl[];
}): RulePack {
  return {
    id: parts.id,
    name: `Pack ${parts.id}`,
    jurisdiction: "Test",
    version: "0.0.1",
    specPath: parts.specPath,
    ocrThreshold: 90,
    clauses: parts.clauses,
    fields: parts.fields ?? [],
    checks: [],
    remedies: [],
  };
}

export function makeClause(id: string, kind: "law" | "guidance", quotedText: string, sourcePath: string): Clause {
  return {
    id: id as ClauseId,
    kind,
    citation: `Cite ${id}`,
    quotedText,
    retrievalDate: "2026-11-15" as IsoDate,
    sourcePath,
    sourceUrl: "https://example.test/source",
  };
}

export function specFor(
  criteria: readonly { text: string; clauseIds: readonly string[] }[],
  scopeQuestions: readonly string[],
  newline: "\n" | "\r\n",
): string {
  const lines = ["# Requirements: test pack", "", "## Requirements", "", "### Requirement 1: Generated", ""];
  for (const q of scopeQuestions) lines.push(`Scope question: ${q}`, "");
  lines.push("#### Acceptance Criteria", "");
  criteria.forEach((c, i) => {
    const cites = c.clauseIds.map((id) => ` [clause:${id}]`).join("");
    lines.push(`${i + 1}. THE System SHALL ${c.text}.${cites}`);
  });
  lines.push("", "### Requirement 2: Notes", "", "Free text that is not a criterion.", "");
  return lines.join(newline);
}

const arbSourceSpec = fc.record({
  name: fc.stringMatching(/^[a-z]{3,10}$/),
  kind: fc.constantFrom("law" as const, "guidance" as const),
  words: fc.array(arbWord, { minLength: 5, maxLength: 40 }),
  quotes: fc.array(fc.tuple(fc.nat(), fc.integer({ min: 1, max: 5 })), { minLength: 1, maxLength: 3 }),
});

export const arbRepo: fc.Arbitrary<GeneratedRepo> = fc
  .record({
    sources: fc.uniqueArray(arbSourceSpec, { minLength: 1, maxLength: 4, selector: (s) => s.name }),
    questions: fc.array(fc.array(arbWord, { minLength: 2, maxLength: 5 }), { maxLength: 3 }),
    groupSeed: fc.array(fc.boolean(), { maxLength: 12 }),
    newline: fc.constantFrom("\n" as const, "\r\n" as const),
  })
  .map(({ sources, questions, groupSeed, newline }) => {
    const files = new Map<string, Uint8Array>();
    const genSources: GeneratedSource[] = [];
    const clauses: Clause[] = [];
    sources.forEach((s, i) => {
      const path = `docs/sources/${s.kind === "guidance" ? "guidance-" : ""}${s.name}_2026-11-15.txt`;
      const text = s.words.join(" ");
      files.set(path, utf8(text));
      genSources.push({ path, kind: s.kind, text });
      s.quotes.forEach(([start, len], j) => {
        const from = start % s.words.length;
        const quote = s.words.slice(from, Math.min(s.words.length, from + len)).join(" ");
        clauses.push(makeClause(`c${i}.${j}-x`, s.kind, quote, path));
      });
    });
    const fields: FieldDecl[] = questions.map((ws, k) => ({
      id: `f${k}` as FieldId,
      type: "boolean",
      description: `Field ${k}`,
      absenceSearchTerms: [ws[0] ?? "term"],
      confirm: {
        question: `Does the employer ${ws.join(" ")}?`,
        yesStatement: `The employer ${ws.join(" ")}.`,
        noStatement: `The employer does not ${ws.join(" ")}.`,
      },
    }));
    // Group clauses into criteria. A true seed value starts a new criterion.
    const criteria: { text: string; clauseIds: string[] }[] = [];
    clauses.forEach((c, k) => {
      const last = criteria[criteria.length - 1];
      if (last === undefined || groupSeed[k % Math.max(1, groupSeed.length)] === true) {
        criteria.push({ text: `meet rule ${k}`, clauseIds: [c.id] });
      } else {
        last.clauseIds.push(c.id);
      }
    });
    const specPath = ".kiro/specs/99-test-pack";
    const specText = specFor(criteria, fields.map((f) => f.confirm?.question ?? ""), newline);
    files.set(`${specPath}/requirements.md`, utf8(specText));
    files.set("docs/sources.md", utf8(manifestText(files, newline)));
    const pack = makePack({ id: "test-pack", specPath, clauses, fields });
    return { files, sources: genSources, pack, specPath, specText, newline };
  });

/** Rewrites docs/sources.md so the manifest matches the current files. */
export function withFreshManifest(files: Map<string, Uint8Array>, newline: "\n" | "\r\n"): Map<string, Uint8Array> {
  const next = new Map(files);
  next.delete("docs/sources.md");
  next.set("docs/sources.md", utf8(manifestText(next, newline)));
  return next;
}
