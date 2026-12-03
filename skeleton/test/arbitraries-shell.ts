// Generators for spec 03 (design.md, "Correctness Properties"). Every dash character is built with
// an escape. This module uses only function declarations from arbitraries.ts, because arbitraries.ts
// re-exports it and a constant read at load time would not be ready yet.
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import type { ExtractionPlan, ExtractionRule } from "../src/extract/plan.ts";
import { PERIOD_PHRASES } from "../src/extract/period.ts";
import { US_STATES } from "../src/extract/states.ts";
import type { CheckDecl, CheckId, CheckInput, CheckProposal, ClauseId, FieldDecl, FieldId, FieldType, RemedyId, RulePack } from "../src/types.ts";
import type { AppConfig } from "../browser/app-config.ts";
import { loadApps, loadShippedPacks, type LoadedShippedPack } from "./apps.ts";
import { arbPastedText, arbWhiteSpaceRun } from "./arbitraries-intake.ts";
import { makeClause, makePack } from "./arbitraries.ts";

export type PlannedPack = LoadedShippedPack;

const EN_DASH = "\u2013";
const EM_DASH = "\u2014";

/** Pack words. None holds q, x or j, so arbFillerLine never makes one. None is a Forbidden_Word. */
const VOCAB = [
  "price", "list", "service", "container", "range", "salary", "benefit", "office", "company", "items",
  "choose", "statement", "basic", "staff", "viewing", "burial", "cremation", "casket", "report", "team",
  "data", "role", "apply", "send", "clear", "writing", "goods", "funds", "plan", "notice",
];
const arbVocab = fc.constantFrom(...VOCAB);
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

const anyCase = (s: string) => fc.constantFrom(s, s.toUpperCase(), s.toLowerCase());

const arbAmount = fc.oneof(
  fc.integer({ min: 0, max: 999 }).map(String),
  fc.integer({ min: 1000, max: 250_000 }).map((n) => n.toLocaleString("en-US")),
  fc.integer({ min: 1000, max: 250_000 }).map(String),
  fc.tuple(fc.integer({ min: 1, max: 99 }), fc.integer({ min: 0, max: 99 })).map(([a, b]) => `${a}.${String(b).padStart(2, "0")}`),
);
const arbGap = fc.constantFrom("", " ", "  ", "\u00A0");

/** "$" amounts joined by "-", [EN DASH], [EM DASH] or "to", with an optional second "$", letter suffix and Period_Phrase. */
export const arbRangeCandidate: fc.Arbitrary<string> = fc
  .record({
    a: arbAmount,
    b: arbAmount,
    sa: fc.constantFrom("", "", "", "k", "K"),
    sb: fc.constantFrom("", "", "", "k"),
    g1: arbGap,
    g2: arbGap,
    joiner: fc.constantFrom("-", EN_DASH, EM_DASH, "to", "TO", "To"),
    second: fc.boolean(),
    period: fc.option(fc.constantFrom(...PERIOD_PHRASES.map(([p]) => p)).chain(anyCase), { nil: undefined }),
  })
  .map((r) => {
    const spaced = /^[a-z]/i.test(r.joiner) ? ` ${r.joiner} ` : `${r.g1}${r.joiner}${r.g2}`;
    return `$${r.a}${r.sa}${spaced}${r.second ? "$" : ""}${r.b}${r.sb}${r.period === undefined ? "" : ` ${r.period}`}`;
  });

const FIXED_LOCATIONS = [
  "Seattle, Washington", "Charleston, West Virginia", "Richmond, Virginia", "Virginia and West Virginia", "Washington, DC",
  "Washington, D.C.", "Washington, D.C", "District of Columbia", "Remote", "Remote, United States", "San Jose, CA", "Seattle, WA",
  "Kansas City, Missouri", "Portland, Oregon", "Sacramento, California", "Hybrid, Spokane", "Toronto, Canada",
];
/** Location texts: state names in any case, the cases of R11.5 and D6, two-letter codes and city words. */
export const arbLocationText: fc.Arbitrary<string> = fc.oneof(
  fc.constantFrom(...FIXED_LOCATIONS),
  fc.tuple(fc.constantFrom("Springfield", "Riverside", "Fairview", ""), fc.constantFrom(...US_STATES.map(([n]) => n)).chain(anyCase)).map(([c, s]) => (c === "" ? s : `${c}, ${s}`)),
);

/** Strings over the Unrelated_Alphabet: U+0020 and # * ~ ^ | = _. */
export const arbUnrelatedText: fc.Arbitrary<string> = fc.string({ unit: fc.constantFrom(" ", "#", "*", "~", "^", "|", "=", "_"), maxLength: 30 });

/** A Line of words made only of q, x and j, so it holds no pack word, Quote_Form or term. */
export const arbFillerLine: fc.Arbitrary<string> = fc.array(fc.stringMatching(/^[qxj]{2,6}$/), { minLength: 1, maxLength: 6 }).map((ws) => ws.join(" "));

type Kind = "statement" | "label_text" | "label_number" | "label_location" | "pay_range" | "search_text" | "search_money";
const KIND_TYPE: Record<Kind, FieldType> = {
  statement: "text", label_text: "text", label_number: "number", label_location: "location",
  pay_range: "money_range", search_text: "text", search_money: "money",
};

const arbFieldPlan = fc.record({
  kind: fc.constantFrom<Kind>("statement", "label_text", "label_number", "label_location", "pay_range", "search_text", "search_money"),
  words: fc.array(arbVocab, { minLength: 6, maxLength: 6 }),
  needsAmount: fc.boolean(),
  dollarTerm: fc.boolean(),
  twoForms: fc.boolean(),
});

interface FieldPlan { kind: Kind; words: string[]; needsAmount: boolean; dollarTerm: boolean; twoForms: boolean }
function fieldAndRule(i: number, g: FieldPlan): { field: FieldDecl; rule: ExtractionRule } {
  const [a, b, c, d, e, f] = g.words as [string, string, string, string, string, string];
  const base = { id: `f${i}` as FieldId, type: KIND_TYPE[g.kind], description: `Field ${i}` };
  switch (g.kind) {
    case "statement": {
      const phrase = `${b} ${c} ${d}`;
      const forms: [string, ...string[]] = g.twoForms ? [`${cap(a)} ${phrase} ${e}.`, `${cap(a)} ${phrase} ${f}.`] : [`${cap(a)} ${phrase} ${e}.`];
      return { field: { ...base, absenceSearchTerms: [phrase, `${e} ${f}`] }, rule: { kind: "statement", quoteForms: forms } };
    }
    case "label_text":
    case "label_number":
    case "label_location":
      return {
        field: { ...base, absenceSearchTerms: [`${a} ${b}`, c] },
        rule: { kind: "label_line", labels: [`${cap(a)} ${b}`], needsAmount: g.kind === "label_text" && g.needsAmount },
      };
    case "pay_range":
      return { field: { ...base, absenceSearchTerms: g.dollarTerm ? ["salary", "$"] : ["salary", "pay range"] }, rule: { kind: "pay_range" } };
    case "search_text":
    case "search_money":
      return { field: { ...base, absenceSearchTerms: [a, `${b} ${c}`] }, rule: { kind: "search_only" } };
  }
}

/** A Check that reads its Fields and proposes from the first one: found gives pass, absent possible violation. */
function checkFor(k: number, implementsId: ClauseId, reads: readonly FieldId[]): CheckDecl {
  const first = reads[0]!;
  return {
    id: `check-${k}` as CheckId,
    implements: [implementsId],
    cites: [],
    reads,
    scopeFields: [],
    canPropose: ["pass", "possible_violation", "needs_human_review", "not_applicable"],
    run: (input: CheckInput): CheckProposal => {
      const v = input.fields[first];
      if (v?.status === "found") return { verdict: "pass", clauseIds: [implementsId], evidence: [{ type: "passage", span: v.passage }], reason: "The text shows this item.", modelJudgment: false };
      if (v?.status === "absent") return { verdict: "possible_violation", clauseIds: [implementsId], evidence: [{ type: "absence", field: first }], reason: "This item was not found in the text.", modelJudgment: false };
      return { verdict: "needs_human_review", clauseIds: [implementsId], evidence: [], reason: "The text does not show this item clearly.", modelJudgment: false };
    },
  };
}

/** A generated Rule_Pack with an Extraction_Plan that checkExtractionPlan and validatePack accept. */
export const arbPlannedPack: fc.Arbitrary<PlannedPack> = fc
  .record({ fields: fc.array(arbFieldPlan, { minLength: 1, maxLength: 4 }), nLaw: fc.integer({ min: 1, max: 2 }) })
  .map(({ fields: gs, nLaw }) => {
    const made = gs.map((g, i) => fieldAndRule(i, g));
    const fields = made.map((m) => m.field);
    const clauses = Array.from({ length: nLaw }, (_, i) => makeClause(`law-${i}`, "law", `law text ${i}`, `docs/sources/law-${i}.txt`));
    const checks = clauses.map((c, k) => checkFor(k, c.id, fields.filter((_, i) => i % nLaw === k || i === 0).map((f) => f.id)));
    const remedies: RulePack["remedies"] = [{ id: "remedy-0" as RemedyId, kind: "request_to_business", recipient: "The business", reliesOn: [clauses[0]!.id], prefills: [{ from: "report", key: "evidence" }] }];
    const pack: RulePack = { ...makePack({ id: "gen-planned", specPath: ".kiro/specs/99-gen", clauses, fields }), checks, remedies };
    const plan: ExtractionPlan = { packId: pack.id, rules: Object.fromEntries(made.map((m) => [m.field.id, m.rule])) };
    return { pack, plan };
  });

const LINE_BREAKS = ["\n", "\r\n", "\r", "\u2028", "\u0085"];
const NUMBER_TEXTS = ["250 employees", "12", "15", "fewer than 15", "250+", "15 to 50", "about 40", "more than 100", "up to 20", "large"];

function linesFor(s: PlannedPack): fc.Arbitrary<string>[] {
  const out: fc.Arbitrary<string>[] = [];
  for (const f of s.pack.fields) {
    const rule = s.plan.rules[f.id];
    if (rule?.kind === "statement") {
      const form = fc.constantFrom(...rule.quoteForms);
      out.push(form, form.map((q) => q.toUpperCase()), form.chain((q) => fc.nat().map((n) => {
        const ws = q.split(" ");
        ws[n % ws.length] = "qxq";
        return ws.join(" ");
      })), form.chain((q) => fc.nat().map((n) => {
        const ws = q.split(" ");
        const k = 1 + (n % Math.max(1, ws.length - 1));
        return `${ws.slice(0, k).join(" ")}\n${ws.slice(k).join(" ")}`;
      })));
    }
    if (rule?.kind === "label_line") {
      const label = fc.constantFrom(...rule.labels);
      const value = f.type === "number" ? fc.constantFrom(...NUMBER_TEXTS) : f.type === "location" ? arbLocationText : fc.constantFrom("$795", "call us", "$1,495", "see below");
      out.push(fc.tuple(label, fc.constantFrom(": ", " ", ":"), value).map(([l, sep, v]) => `${l}${sep}${v}`));
    }
    out.push(fc.constantFrom(...f.absenceSearchTerms));
  }
  out.push(arbRangeCandidate.map((r) => `Pay range: ${r}`), fc.constantFrom("$25 per hour", "$85k", "$1,200", "We pay $20 an hour."), arbFillerLine);
  return out;
}

/** A Pasted_Text of 0 to 40 Lines from the pack's own vocabulary, at most 20,000 characters. */
export function arbPackText(s: PlannedPack): fc.Arbitrary<string> {
  const line = fc.oneof(...linesFor(s));
  return fc
    .array(fc.tuple(fc.option(arbWhiteSpaceRun, { nil: "" }), line, fc.constantFrom(...LINE_BREAKS)), { maxLength: 40 })
    .map((parts) => parts.map(([ws, l, br], i) => `${i === 0 ? "" : br}${ws.replace(/[\n\r\u0085\u2028\u2029]/g, " ")}${l}`).join("").slice(0, 20_000));
}

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

/** Generated packs, mixed with every Shipped_Pack once an App registers one. */
export async function arbShippedOrPlanned(): Promise<fc.Arbitrary<PlannedPack>> {
  const shipped = await loadShippedPacks(ROOT);
  return shipped.length === 0 ? arbPlannedPack : fc.oneof(arbPlannedPack, fc.constantFrom(...shipped));
}
// ---------- Task 5: App_Configs and App texts ----------

const SAMPLE_LABEL = "Sample document, not a real business";
const arbSentence = fc.array(arbVocab, { minLength: 2, maxLength: 8 }).map((ws) => `${cap(ws.join(" "))}.`);
/** Dark colours, so the contrast with white is at least 4.5 to 1 (each channel at most 0x50). */
const arbAccent = fc.tuple(fc.nat(0x50), fc.nat(0x50), fc.nat(0x50)).map((cs) => `#${cs.map((c) => c.toString(16).padStart(2, "0")).join("")}`.toUpperCase());

/** "1 clause" or "<n> clauses", for the law Clauses of the packs (R50.3). */
function countOf(packs: readonly { pack: RulePack }[]): string {
  const n = packs.reduce((s, { pack }) => s + pack.clauses.filter((c) => c.kind === "law").length, 0);
  return n === 1 ? "1 clause" : `${n} clauses`;
}
export const arbAppConfig: fc.Arbitrary<AppConfig> = fc
  .record({
    packs: fc.array(arbPlannedPack, { minLength: 1, maxLength: 2 }),
    title: arbSentence,
    forWhom: arbSentence,
    accentColour: arbAccent,
    notChecked: fc.array(arbSentence, { minLength: 1, maxLength: 3 }),
  })
  // Revision 5: the new members are derived from the drawn ones, so the seeds of the earlier tests draw the same configs.
  .map((r) => {
    const n = r.title.length + r.forWhom.length;
    return { ...r, voice: (n % 2 === 0 ? "law" : "ui") as "law" | "ui", moment: r.notChecked[0]!, fact: n % 3 === 0, lead: r.title.length % 2 === 0, checkLabel: ["Check", "Check the document", "Check the text"][n % 3]! };
  })
  .chain((r) => {
    const packs = r.packs.map((s, i) => ({ pack: { ...s.pack, id: `gen-planned-${i}` }, plan: { ...s.plan, packId: `gen-planned-${i}` } }));
    const body = arbPackText(packs[0]!).map((t) => t.replace(/\r\n|[\r\u0085\u2028]/g, "\n").split("\n").filter((l) => /\S/u.test(l)));
    return fc.tuple(body, fc.array(arbFillerLine, { minLength: 2, maxLength: 4 })).map(([lines, filler]) => ({
      packs: packs as unknown as AppConfig["packs"],
      title: r.title,
      // Revision 5 (R50.3): the sentence states how many law clauses the packs check.
      forWhom: `${r.forWhom} It checks ${countOf(packs)}.`,
      accentColour: r.accentColour,
      sampleDocument: [SAMPLE_LABEL, ...filler, ...lines].join("\n"),
      notChecked: r.notChecked as unknown as AppConfig["notChecked"],
      links: [{ text: "The other app", href: "../other/" }, { text: "All apps", href: "../" }],
      featured: packs.map((s) => ({ clauseId: (s.pack.clauses.find((c) => c.kind === "law") ?? s.pack.clauses[0]!).id })) as unknown as AppConfig["featured"],
      // Revision 4 (R41.9): one Info_Term, the second word of the sentence.
      infoTerms: [{ term: r.forWhom.split(" ")[1]!.replace(/\.$/, ""), text: "A word used in this sentence." }],
      // Revision 5 (R49.1): the App's own words.
      voice: r.voice,
      moment: [`You ${r.moment.charAt(0).toLowerCase()}${r.moment.slice(1)}`] as unknown as AppConfig["moment"],
      ...(r.fact ? { fact: { text: r.title, source: "A report", sourceHref: "https://example.test/report" } } : {}),
      pasteLabel: "Paste or type the document",
      pasteHint: "Copy the words of the document.",
      samplePrompt: "No document at hand?",
      checkLabel: r.checkLabel,
      nextSteps: [],
      feature: r.lead ? { kind: "lead" as const, heading: "What it says", info: "The words the first check rests on.", checkIds: [packs[0]!.pack.checks![0]!.id] as unknown as readonly [string, ...string[]] } : { kind: "print" as const, label: "Print the results" },
      rootPanel: { document: "a document", heading: r.title, moment: `You ${r.moment.charAt(0).toLowerCase()}${r.moment.slice(1)}`, action: "Check a document" },
    }));
  });

/** The Sample_Document with one Line removed, repeated, or two Lines swapped. */
export function arbSampleVariant(c: AppConfig): fc.Arbitrary<string> {
  const lines = c.sampleDocument.split("\n");
  const n = lines.length;
  const remove = fc.nat(n - 1).map((i) => (n > 1 ? lines.filter((_, k) => k !== i) : lines).join("\n"));
  const repeat = fc.nat(n - 1).map((i) => [...lines.slice(0, i + 1), lines[i]!, ...lines.slice(i + 1)].join("\n"));
  const swap = fc.tuple(fc.nat(n - 1), fc.nat(n - 1)).map(([i, j]) => {
    const out = [...lines];
    [out[i], out[j]] = [out[j]!, out[i]!];
    return out.join("\n");
  });
  return fc.oneof(remove, repeat, swap);
}

/** Texts for an App: each pack's own vocabulary, variants of its sample, and spec 02's pasted texts. */
export function arbAppText(c: AppConfig): fc.Arbitrary<string> {
  return fc.oneof(...c.packs.map((s) => arbPackText(s)), arbSampleVariant(c), fc.constant(c.sampleDocument), arbPastedText.map((s) => s.slice(0, 20_000)));
}

/** Generated App_Configs, mixed with every App once one exists. */
export async function arbAppOrLoaded(): Promise<fc.Arbitrary<AppConfig>> {
  const apps = await loadApps(ROOT);
  return apps.length === 0 ? arbAppConfig : fc.oneof(arbAppConfig, fc.constantFrom(...apps));
}
// ---------- Revision 2: mixed text for the mapped normalization fast path (R32) ----------

/** Pieces of R32.2. Every character outside ASCII is built with an escape. */
export const MIXED_PIECES = {
  ascii: ["a", "Z", "q", "7", " ", ".", "-", "$", "'", "\t"],
  letters: ["\u00E9", "\u00DF", "\u03A9", "\u4E2D", "\uFB01"],
  combining: ["\u0301", "\u0308"],
  emoji: ["\u{1F44D}", "\u{1F44D}\u{1F3FD}", "\u{1F468}\u200D\u{1F469}", "\u{1F1FA}\u{1F1F8}"],
  prepend: ["\u0600"],
  breaks: ["\r", "\n", "\r\n"],
  hyphens: ["\u00AD", "a-\nb"],
} as const;

export const arbMixedText: fc.Arbitrary<string> = fc
  .array(fc.oneof(...Object.values(MIXED_PIECES).map((ps) => fc.constantFrom(...ps))), { maxLength: 60 })
  .map((ps) => ps.join(""));