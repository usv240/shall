// Shared fast-check generators for spec 01. See design.md, "Testing".
import { createHash } from "node:crypto";
import fc from "fast-check";
import { buildCheckInput, runPack } from "../src/engine.ts";
import { checkPassage } from "../src/evidence.ts";
import { inlineRunner, type CheckRunner, type RunOutcome } from "../src/runner.ts";
import type {
  Answer,
  CheckDecl,
  CheckProposal,
  Clause,
  ClauseId,
  Document,
  EvidenceProposal,
  ExtractionResult,
  FieldDecl,
  FieldId,
  FieldStatus,
  IsoDate,
  OcrWord,
  Report,
  RulePack,
  Span,
  ValidatedPack,
  Verdict,
} from "../src/types.ts";
import { validatePack } from "../src/validator.ts";
import { FORBIDDEN_WORDS } from "../src/words.ts";

// Spec 02 generators (design.md, "Testing Strategy", "Generators"), so tests import one shared module.
export * from "./arbitraries-intake.ts";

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

// ---------- Documents for evidence checking (task 3) ----------

export type OcrDocument = Extract<Document, { origin: "ocr" }>;
export interface GeneratedOcrDoc {
  readonly doc: OcrDocument;
  readonly words: readonly string[];
}

/** Builds an OCR Document from words, separators and confidences, with consistent offsets and boxes. */
export function ocrDoc(words: readonly string[], confidences: readonly number[], separators: readonly string[] = []): OcrDocument {
  let text = "";
  const ocr: OcrWord[] = [];
  words.forEach((w, i) => {
    if (i > 0) text += separators[i - 1] ?? " ";
    const start = text.length;
    text += w;
    ocr.push({
      text: w,
      page: 1 + Math.floor(i / 50),
      confidence: confidences[i] ?? 99,
      box: { left: (i % 10) / 10, top: Math.floor(i / 10) / 100, width: 0.09, height: 0.009 },
      start,
      end: text.length,
    });
  });
  return { origin: "ocr", text, words: ocr };
}

export const arbOcrDoc: fc.Arbitrary<GeneratedOcrDoc> = fc
  .array(fc.tuple(arbWord, fc.integer({ min: 0, max: 100 }), fc.constantFrom(" ", "\n", "  ", " \n")), { minLength: 1, maxLength: 40 })
  .map((parts) => {
    const words = parts.map((p) => p[0]);
    return { doc: ocrDoc(words, parts.map((p) => p[1]), parts.map((p) => p[2])), words };
  });

export const arbPlainDoc: fc.Arbitrary<Document> = fc
  .tuple(fc.constantFrom("pasted_text" as const, "html" as const, "pdf_text_layer" as const), fc.array(arbWord, { minLength: 1, maxLength: 40 }))
  .map(([origin, words]) => ({ origin, text: words.join(" ") }));

/** A word one or two edits away from `w`, within the Near_Miss distance for `w`. */
export function nearMissOf(w: string, edits: number, pick: number, letter: string): string {
  let out = w;
  for (let k = 0; k < edits; k++) {
    const i = (pick + k * 3) % out.length;
    out = out.slice(0, i) + (out[i] === letter ? (letter === "a" ? "b" : "a") : letter) + out.slice(i + 1);
  }
  return out;
}

// ---------- Valid packs and single breakages for the Pack_Validator (task 5) ----------

export const TODAY = "2026-11-15" as IsoDate;

const noopRun = (): import("../src/types.ts").CheckProposal => ({ verdict: "needs_human_review", clauseIds: [], evidence: [], reason: "test", modelJudgment: false });

export const arbValidPack: fc.Arbitrary<RulePack> = fc
  .record({
    nLaw: fc.integer({ min: 1, max: 4 }),
    nGuide: fc.integer({ min: 0, max: 2 }),
    nFields: fc.integer({ min: 1, max: 4 }),
    nChecks: fc.integer({ min: 1, max: 3 }),
    readMask: fc.array(fc.boolean(), { minLength: 12, maxLength: 12 }),
    scopeMask: fc.array(fc.boolean(), { minLength: 12, maxLength: 12 }),
    confirmMask: fc.array(fc.boolean(), { minLength: 4, maxLength: 4 }),
    day: fc.integer({ min: 1, max: 15 }),
    threshold: fc.integer({ min: 0, max: 100 }),
  })
  .map((g) => {
    const day = `2026-11-${String(g.day).padStart(2, "0")}` as IsoDate;
    const law = Array.from({ length: g.nLaw }, (_, i) => ({ ...makeClause(`law-${i}`, "law", `law text ${i}`, `docs/sources/law-${i}.txt`), retrievalDate: day }));
    const guide = Array.from({ length: g.nGuide }, (_, i) => makeClause(`guide-${i}`, "guidance", `guide text ${i}`, `docs/sources/guidance-${i}.txt`));
    const fieldIds = Array.from({ length: g.nFields }, (_, i) => `f${i}` as FieldId);
    const checks = Array.from({ length: g.nChecks }, (_, c) => {
      const implementsIds = law.filter((_, i) => i % g.nChecks === c).map((l) => l.id);
      const impl = (implementsIds.length > 0 ? implementsIds : [law[0]!.id]) as [ClauseId, ...ClauseId[]];
      const reads = fieldIds.filter((_, i) => g.readMask[c * 4 + i] === true || i === 0);
      const scopeFields = reads.filter((_, i) => g.scopeMask[c * 4 + i] === true);
      return {
        id: `check-${c}` as import("../src/types.ts").CheckId,
        implements: impl,
        cites: guide.filter((_, i) => i % g.nChecks === c).map((x) => x.id),
        reads,
        scopeFields,
        canPropose: ["pass", "possible_violation", "needs_human_review", "not_applicable"] as const,
        run: noopRun,
      };
    });
    const scopeIds = new Set(checks.flatMap((c) => c.scopeFields));
    const fields: FieldDecl[] = fieldIds.map((id, i) => ({
      id,
      type: "text",
      description: `Field ${i}`,
      absenceSearchTerms: [`term ${i}`],
      ...(scopeIds.has(id) && g.confirmMask[i] === true
        ? { confirm: { question: `Is fact ${i} true?`, yesStatement: `Fact ${i} is true.`, noStatement: `Fact ${i} is not true.` } }
        : {}),
    }));
    return {
      ...makePack({ id: "gen-pack", specPath: ".kiro/specs/99-gen", clauses: [...law, ...guide], fields }),
      ocrThreshold: g.threshold,
      checks,
      remedies: [
        {
          id: "remedy-0" as import("../src/types.ts").RemedyId,
          kind: "complaint_to_agency" as const,
          recipient: "Agency",
          reliesOn: [law[0]!.id],
          prefills: [{ from: "field" as const, field: fieldIds[0]! }, { from: "report" as const, key: "evidence" as const }],
        },
      ],
    } satisfies RulePack;
  });

type Mutable<T> = { -readonly [K in keyof T]: T[K] extends readonly (infer U)[] ? U[] : T[K] };
export interface Breakage {
  readonly name: string;
  readonly code: string;
  readonly item: string;
  readonly apply: (p: RulePack) => RulePack;
}

const withChecks = (p: RulePack, f: (c: Mutable<RulePack>["checks"][number], i: number) => RulePack["checks"][number]): RulePack => ({ ...p, checks: p.checks.map(f) });
const extraGuide = makeClause("guide-extra", "guidance", "extra guide", "docs/sources/guidance-extra.txt");

/** Puts f0 in check-0's Scope_Fields and gives it a complete confirmation, so the confirmation texts are checked. */
function withConfirmableF0(p: RulePack, confirm: NonNullable<FieldDecl["confirm"]>): RulePack {
  return {
    ...withChecks(p, (c, i) => (i === 0 && !c.scopeFields.includes("f0" as FieldId) ? { ...c, scopeFields: [...c.scopeFields, "f0" as FieldId] } : c)),
    fields: p.fields.map((f, i) => (i === 0 ? { ...f, confirm } : f)),
  };
}

const OK_CONFIRM = { question: "Is fact 0 true?", yesStatement: "Fact 0 is true.", noStatement: "Fact 0 is not true." };

/** The pack-written texts R9.5 covers, with the `item` the Pack_Validator must name (design.md, "Forbidden words"). */
export const FORBIDDEN_WORD_TEXTS = ["pack name", "field description", "scope question", "yes statement", "no statement", "clause citation", "remedy recipient"] as const;
export type ForbiddenWordText = (typeof FORBIDDEN_WORD_TEXTS)[number];

/** A breakage that puts `word` into one pack-written text (R9.5). Quoted_Text is never a target. */
export function forbiddenWordBreakage(text: ForbiddenWordText, word: string): Breakage {
  const name = `forbidden word in ${text}`;
  const code = "forbidden_word";
  const inject = (s: string) => `${s} ${word}`;
  switch (text) {
    case "pack name":
      return { name, code, item: "pack.name", apply: (p) => ({ ...p, name: inject(p.name) }) };
    case "field description":
      return { name, code, item: "f0.description", apply: (p) => ({ ...p, fields: p.fields.map((f, i) => (i === 0 ? { ...f, description: inject(f.description) } : f)) }) };
    case "scope question":
      return { name, code, item: "f0.confirm.question", apply: (p) => withConfirmableF0(p, { ...OK_CONFIRM, question: `Is it ${word}?` }) };
    case "yes statement":
      return { name, code, item: "f0.confirm.yesStatement", apply: (p) => withConfirmableF0(p, { ...OK_CONFIRM, yesStatement: inject(OK_CONFIRM.yesStatement) }) };
    case "no statement":
      return { name, code, item: "f0.confirm.noStatement", apply: (p) => withConfirmableF0(p, { ...OK_CONFIRM, noStatement: inject(OK_CONFIRM.noStatement) }) };
    case "clause citation":
      return { name, code, item: "law-0.citation", apply: (p) => ({ ...p, clauses: p.clauses.map((c, i) => (i === 0 ? { ...c, citation: inject(c.citation) } : c)) }) };
    case "remedy recipient":
      return { name, code, item: "remedy-0.recipient", apply: (p) => ({ ...p, remedies: p.remedies.map((r, i) => (i === 0 ? { ...r, recipient: inject(r.recipient) } : r)) }) };
  }
}

/** Every pack-written text with every forbidden word, for the dedicated P10 property. */
export const arbForbiddenWordBreakage: fc.Arbitrary<Breakage> = fc
  .tuple(fc.constantFrom(...FORBIDDEN_WORD_TEXTS), fc.constantFrom(...FORBIDDEN_WORDS))
  .map(([text, word]) => forbiddenWordBreakage(text, word));

export const BREAKAGES: readonly Breakage[] = [
  // One breakage per pack-written text, rotating through the forbidden words (R9.5).
  ...FORBIDDEN_WORD_TEXTS.map((t, i) => forbiddenWordBreakage(t, FORBIDDEN_WORDS[i % FORBIDDEN_WORDS.length]!)),
  { name: "empty name", code: "missing_member", item: "name", apply: (p) => ({ ...p, name: "" }) },
  { name: "no clauses", code: "missing_member", item: "clauses", apply: (p) => ({ ...p, clauses: [] }) },
  { name: "no checks", code: "missing_member", item: "checks", apply: (p) => ({ ...p, checks: [] }) },
  { name: "no remedies", code: "missing_member", item: "remedies", apply: (p) => ({ ...p, remedies: [] }) },
  { name: "empty specPath", code: "missing_member", item: "specPath", apply: (p) => ({ ...p, specPath: "" }) },
  { name: "duplicate clause id", code: "duplicate_id", item: "law-0", apply: (p) => ({ ...p, clauses: [...p.clauses, p.clauses[0]!] }) },
  { name: "duplicate field id", code: "duplicate_id", item: "f0", apply: (p) => ({ ...p, fields: [...p.fields, p.fields[0]!] }) },
  { name: "duplicate check id", code: "duplicate_id", item: "check-0", apply: (p) => ({ ...p, checks: [...p.checks, p.checks[0]!] }) },
  { name: "duplicate remedy id", code: "duplicate_id", item: "remedy-0", apply: (p) => ({ ...p, remedies: [...p.remedies, p.remedies[0]!] }) },
  { name: "threshold over 100", code: "ocr_threshold_range", item: "ocrThreshold", apply: (p) => ({ ...p, ocrThreshold: 100.5 }) },
  { name: "threshold below 0", code: "ocr_threshold_range", item: "ocrThreshold", apply: (p) => ({ ...p, ocrThreshold: -1 }) },
  { name: "bad clause id", code: "bad_clause_id", item: "Bad Id", apply: (p) => ({ ...p, clauses: [...p.clauses, makeClause("Bad Id", "law", "x", "docs/sources/x.txt")] }) },
  { name: "empty citation", code: "empty_citation", item: "law-0", apply: (p) => ({ ...p, clauses: p.clauses.map((c, i) => (i === 0 ? { ...c, citation: " " } : c)) }) },
  { name: "empty quoted text", code: "empty_quoted_text", item: "law-0", apply: (p) => ({ ...p, clauses: p.clauses.map((c, i) => (i === 0 ? { ...c, quotedText: "" } : c)) }) },
  { name: "invalid date", code: "bad_retrieval_date", item: "law-0", apply: (p) => ({ ...p, clauses: p.clauses.map((c, i) => (i === 0 ? { ...c, retrievalDate: "2026-02-30" as IsoDate } : c)) }) },
  { name: "future date", code: "future_retrieval_date", item: "law-0", apply: (p) => ({ ...p, clauses: p.clauses.map((c, i) => (i === 0 ? { ...c, retrievalDate: "2026-11-16" as IsoDate } : c)) }) },
  { name: "pdf source", code: "source_path_not_txt", item: "law-0", apply: (p) => ({ ...p, clauses: p.clauses.map((c, i) => (i === 0 ? { ...c, sourcePath: "docs/sources/law-0.pdf" } : c)) }) },
  {
    name: "no absence terms",
    code: "no_absence_terms",
    item: "f0",
    apply: (p) => ({ ...p, fields: p.fields.map((f, i) => (i === 0 ? ({ ...f, absenceSearchTerms: [] } as unknown as FieldDecl) : f)) }),
  },
  {
    name: "blank absence term",
    code: "no_absence_terms",
    item: "f0",
    apply: (p) => ({ ...p, fields: p.fields.map((f, i) => (i === 0 ? { ...f, absenceSearchTerms: [" "] } : f)) }),
  },
  { name: "unimplemented law clause", code: "law_clause_unimplemented", item: "law-new", apply: (p) => ({ ...p, clauses: [...p.clauses, makeClause("law-new", "law", "x", "docs/sources/x.txt")] }) },
  { name: "uncited guidance clause", code: "guidance_clause_uncited", item: "guide-extra", apply: (p) => ({ ...p, clauses: [...p.clauses, extraGuide] }) },
  { name: "check implements none", code: "check_implements_none", item: "check-0", apply: (p) => withChecks(p, (c, i) => (i === 0 ? ({ ...c, implements: [] } as unknown as typeof c) : c)) },
  {
    name: "check implements guidance",
    code: "check_implements_guidance",
    item: "check-0",
    apply: (p) => withChecks({ ...p, clauses: [...p.clauses, extraGuide] }, (c, i) => (i === 0 ? { ...c, implements: [...c.implements, extraGuide.id] as typeof c.implements } : c)),
  },
  {
    name: "check implements unknown clause",
    code: "unknown_clause",
    item: "check-0",
    apply: (p) => withChecks(p, (c, i) => (i === 0 ? { ...c, implements: [...c.implements, "nope" as ClauseId] as typeof c.implements } : c)),
  },
  {
    name: "check cites unknown clause",
    code: "unknown_clause",
    item: "check-0",
    apply: (p) => withChecks(p, (c, i) => (i === 0 ? { ...c, cites: [...c.cites, "nope" as ClauseId] } : c)),
  },
  {
    name: "check cites a law clause",
    code: "check_cites_law",
    item: "check-0",
    apply: (p) => withChecks(p, (c, i) => (i === 0 ? { ...c, cites: [...c.cites, p.clauses[0]!.id] } : c)),
  },
  { name: "check reads unknown field", code: "unknown_field", item: "check-0", apply: (p) => withChecks(p, (c, i) => (i === 0 ? { ...c, reads: [...c.reads, "zz" as FieldId] } : c)) },
  {
    name: "scope field not read",
    code: "scope_field_not_read",
    item: "check-0",
    apply: (p) => ({
      ...withChecks(p, (c, i) => (i === 0 ? { ...c, scopeFields: [...c.scopeFields, "f-extra" as FieldId] } : c)),
      fields: [...p.fields, { id: "f-extra" as FieldId, type: "text", description: "x", absenceSearchTerms: ["x"] }],
    }),
  },
  {
    name: "remedy relies on unknown clause",
    code: "remedy_unknown_clause",
    item: "remedy-0",
    apply: (p) => ({ ...p, remedies: p.remedies.map((r) => ({ ...r, reliesOn: [...r.reliesOn, "nope" as ClauseId] })) }),
  },
  {
    name: "remedy relies on guidance",
    code: "remedy_guidance_clause",
    item: "remedy-0",
    apply: (p) => ({
      ...withChecks({ ...p, clauses: [...p.clauses, extraGuide] }, (c, i) => (i === 0 ? { ...c, cites: [...c.cites, extraGuide.id] } : c)),
      remedies: p.remedies.map((r) => ({ ...r, reliesOn: [...r.reliesOn, extraGuide.id] })),
    }),
  },
  {
    name: "remedy prefills unknown field",
    code: "remedy_unknown_field",
    item: "remedy-0",
    apply: (p) => ({ ...p, remedies: p.remedies.map((r) => ({ ...r, prefills: [...r.prefills, { from: "field" as const, field: "zz" as FieldId }] })) }),
  },
  {
    name: "incomplete confirmation",
    code: "confirm_incomplete",
    item: "f0",
    apply: (p) => ({
      ...withChecks(p, (c, i) => (i === 0 && !c.scopeFields.includes("f0" as FieldId) ? { ...c, scopeFields: [...c.scopeFields, "f0" as FieldId] } : c)),
      fields: p.fields.map((f, i) => (i === 0 ? { ...f, confirm: { question: "Is it?", yesStatement: "", noStatement: "It is not." } } : f)),
    }),
  },
  {
    name: "confirmation on a non-scope field",
    code: "confirm_on_non_scope_field",
    item: "f-free",
    apply: (p) => ({
      ...p,
      fields: [...p.fields, { id: "f-free" as FieldId, type: "text", description: "x", absenceSearchTerms: ["x"], confirm: { question: "Q?", yesStatement: "Y.", noStatement: "N." } }],
    }),
  },
];

// ---------- Engine cases with a scripted runner (task 7) ----------

export function mustValidate(pack: RulePack): ValidatedPack {
  const r = validatePack(pack, TODAY);
  if (!r.ok) throw new Error(`test pack does not validate: ${r.failures.map((f) => `${f.code}:${f.item}`).join(", ")}`);
  return r.pack;
}

/** Returns the scripted outcome for each Check id. No real time passes. */
export function scriptedRunner(outcomes: ReadonlyMap<string, RunOutcome>): CheckRunner {
  return {
    run(check: CheckDecl) {
      const o = outcomes.get(check.id);
      if (o === undefined) throw new Error(`no scripted outcome for ${check.id}`);
      return o;
    },
  };
}

export const arbDoc: fc.Arbitrary<Document> = fc.oneof(arbPlainDoc, arbOcrDoc.map((g) => g.doc));

/** A span inside the text: valid, or with text that is not at its offsets. */
export function arbSpan(text: string, validWeight = 4): fc.Arbitrary<Span> {
  const len = text.length;
  const valid = fc.tuple(fc.nat({ max: len - 1 }), fc.integer({ min: 1, max: Math.max(1, len) })).map(([s, l]) => {
    const start = Math.min(s, len - 1);
    const end = Math.min(len, start + l);
    return { start, end, text: text.slice(start, end) };
  });
  const wrong = valid.map((s) => ({ ...s, text: `${s.text}QQ` }));
  return fc.oneof({ weight: validWeight, arbitrary: valid }, { weight: 1, arbitrary: wrong });
}

export function arbExtractionFor(pack: RulePack, doc: Document): fc.Arbitrary<ExtractionResult> {
  const one: fc.Arbitrary<FieldStatus> = fc.oneof(
    fc.constant({ status: "absent" } as const),
    fc.constant({ status: "unsure" } as const),
    arbSpan(doc.text).map((passage) => ({ status: "found", value: passage.text, passage }) as const),
  );
  return fc.tuple(...pack.fields.map(() => one)).map((statuses) => Object.fromEntries(pack.fields.map((f, i) => [f.id, statuses[i]!])));
}

const VERDICTS: readonly Verdict[] = ["pass", "possible_violation", "needs_human_review", "not_applicable"];

export function arbProposalFor(pack: RulePack, check: CheckDecl, doc: Document): fc.Arbitrary<CheckProposal> {
  const ids = [...check.implements, ...check.cites];
  const fieldIds = pack.fields.map((f) => f.id);
  const item: fc.Arbitrary<EvidenceProposal> = fc.oneof(
    { weight: 3, arbitrary: arbSpan(doc.text).map((span) => ({ type: "passage", span }) as const) },
    { weight: 2, arbitrary: fc.constantFrom(...fieldIds).map((field) => ({ type: "absence", field }) as const) },
    { weight: 1, arbitrary: fc.constantFrom(...fieldIds).map((field) => ({ type: "confirmation", field }) as const) },
  );
  return fc.record({
    verdict: fc.constantFrom(...VERDICTS),
    clauseIds: fc.subarray(ids as ClauseId[]),
    evidence: fc.array(item, { maxLength: 3 }),
    reason: fc.constantFrom("Plain reason.", "No pay scale was found."),
    modelJudgment: fc.boolean(),
  });
}

export function arbOutcomeFor(pack: RulePack, check: CheckDecl, doc: Document): fc.Arbitrary<RunOutcome> {
  return fc.oneof(
    { weight: 10, arbitrary: arbProposalFor(pack, check, doc).map((proposal) => ({ ok: true, proposal, ms: 1 }) as const) },
    { weight: 1, arbitrary: fc.constant({ ok: false, failure: "throw", ms: 1 } as const) },
    { weight: 1, arbitrary: fc.constant({ ok: false, failure: "late", ms: 2001 } as const) },
  );
}

export interface EngineCase {
  readonly pack: ValidatedPack;
  readonly doc: Document;
  readonly extraction: ExtractionResult;
  readonly outcomes: Map<string, RunOutcome>;
}

export const arbEngineCase: fc.Arbitrary<EngineCase> = fc
  .tuple(arbValidPack, arbDoc)
  .chain(([raw, doc]) => {
    const pack = mustValidate(raw);
    return fc
      .tuple(arbExtractionFor(pack, doc), fc.tuple(...pack.checks.map((c) => arbOutcomeFor(pack, c, doc))))
      .map(([extraction, outs]) => ({ pack, doc, extraction, outcomes: new Map(pack.checks.map((c, i) => [c.id as string, outs[i]!])) }));
  });

/** Runs the real Checks of a registered pack on generated Documents and extraction results. */
export function arbRealCase(pack: ValidatedPack): fc.Arbitrary<{ doc: Document; extraction: ExtractionResult }> {
  return arbDoc.chain((doc) => arbExtractionFor(pack, doc).map((extraction) => ({ doc, extraction })));
}

// ---------- Helpers for engine properties ----------

export function runCase(c: EngineCase, answers: Record<string, "yes" | "no" | "dont_know"> = {}): Report {
  const r = runPack(c.pack, c.doc, c.extraction, { mode: "person", answers, runner: scriptedRunner(c.outcomes) });
  if (!r.ok) throw new Error(`generated case has input errors: ${r.errors.map((e) => e.code).join(", ")}`);
  return r.report;
}

export function withProposal(c: EngineCase, checkIndex: number, proposal: CheckProposal): EngineCase {
  const id = c.pack.checks[checkIndex % c.pack.checks.length]!.id as string;
  return { ...c, outcomes: new Map(c.outcomes).set(id, { ok: true, proposal, ms: 1 }) };
}

/** Independent oracle for the proposal rules in design.md step 1 (no forbidden words are generated). */
export function proposalIsValid(pack: RulePack, check: CheckDecl, p: CheckProposal): boolean {
  const ids = new Set<string>([...check.implements, ...check.cites]);
  const confirmable = new Set(pack.fields.filter((f) => f.confirm !== undefined).map((f) => f.id as string));
  if (!check.canPropose.includes(p.verdict)) return false;
  if (!p.clauseIds.every((id) => ids.has(id))) return false;
  for (const e of p.evidence) {
    if (e.type === "confirmation" && (p.verdict !== "not_applicable" || !check.scopeFields.includes(e.field) || !confirmable.has(e.field))) return false;
    if (e.type === "absence" && confirmable.has(e.field)) return false;
  }
  return true;
}

/** A found Field whose passage is a value at its offsets (R3.4). */
export function statedPassage(doc: Document, s: FieldStatus | undefined): boolean {
  return s?.status === "found" && checkPassage(doc, s.passage, 0).ok;
}

// ---------- Person confirmations (task 8) ----------

/** Independent oracle for the Askable_Fields (Glossary): confirmable, and not found with an accepted passage. */
export function askableOracle(pack: RulePack, doc: Document, extraction: ExtractionResult): FieldId[] {
  return pack.fields
    .filter((f) => f.confirm !== undefined)
    .filter((f) => {
      const s = extraction[f.id];
      return !(s?.status === "found" && "value" in s && checkPassage(doc, s.passage, pack.ocrThreshold).ok);
    })
    .map((f) => f.id);
}

/** Answers for some of the given Fields. A Field left out has no Answer. */
export function arbAnswersFor(fields: readonly FieldId[]): fc.Arbitrary<Record<string, Answer>> {
  const one = fc.constantFrom<Answer | null>("yes", "no", "dont_know", null);
  return fc
    .tuple(...fields.map(() => one))
    .map((as) => Object.fromEntries(fields.flatMap((f, i) => (as[i] === null || as[i] === undefined ? [] : [[f, as[i]!]]))));
}

/** One Answer for an Askable_Field `field`, added on top of Answers for the other Askable_Fields (P15). */
export interface ConfirmationCase extends EngineCase {
  readonly others: Record<string, Answer>;
  readonly field: FieldId;
  readonly answer: Answer;
}

/**
 * Picks an Askable_Field F and an Answer for it. Half the time, the first Check that scopes on F proposes
 * Not_Applicable on a confirmation item for F, so the "no" path of R6.3 is exercised often.
 */
export function arbConfirmationFor(c: EngineCase): fc.Arbitrary<ConfirmationCase | null> {
  const ask = askableOracle(c.pack, c.doc, c.extraction);
  if (ask.length === 0) return fc.constant(null);
  return fc.constantFrom(...ask).chain((field) =>
    fc
      .record({ others: arbAnswersFor(ask.filter((f) => f !== field)), answer: fc.constantFrom<Answer>("yes", "no", "dont_know"), naOnField: fc.boolean() })
      .map(({ others, answer, naOnField }) => {
        let outcomes = c.outcomes;
        const check = c.pack.checks.find((ch) => ch.scopeFields.includes(field) && ch.canPropose.includes("not_applicable"));
        if (naOnField && check !== undefined) {
          outcomes = new Map(outcomes).set(check.id, {
            ok: true,
            ms: 1,
            proposal: { verdict: "not_applicable", clauseIds: [check.implements[0]], evidence: [{ type: "confirmation", field }], reason: "Plain reason.", modelJudgment: false },
          });
        }
        return { ...c, outcomes, others, field, answer };
      }),
  );
}

export const arbConfirmationCase: fc.Arbitrary<ConfirmationCase> = arbEngineCase
  .chain(arbConfirmationFor)
  .filter((x): x is ConfirmationCase => x !== null);

/**
 * Runs the real Checks of a registered pack once, with no Answers, and scripts those proposals.
 * P15 is about a fixed proposal, so the real Checks are frozen before Answers are added.
 */
export function frozenRealCase(pack: ValidatedPack, doc: Document, extraction: ExtractionResult): EngineCase {
  const runner = inlineRunner();
  const outcomes = new Map<string, RunOutcome>(pack.checks.map((check) => [check.id as string, runner.run(check, buildCheckInput(check, doc, extraction, {}))]));
  return { pack, doc, extraction, outcomes };
}
export * from "./arbitraries-shell.ts";
