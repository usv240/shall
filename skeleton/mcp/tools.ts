// The MCP_Server's 3 tools (spec 07 design, "MCP_Server"). Pure apart from the Sources reader.
// check_document returns the Browser_Result itself (D4), so chat and the page cannot disagree.
import { loadShell, runCheckRun, type CheckOutcome } from "../browser/check-run.ts";
import type { VerdictCardView } from "../browser/cards.ts";
import { containsVerbatim } from "../src/normalize.ts";
import type { Clause, IsoDate } from "../src/types.ts";
import type { McpApp, Sources } from "./load.ts";
import type { ToolDef, ToolResult } from "./protocol.ts";

const text = (t: string, isError: boolean, structuredContent?: unknown): ToolResult =>
  structuredContent === undefined ? { content: [{ type: "text", text: t }], isError } : { content: [{ type: "text", text: t }], structuredContent, isError };

function cardText(c: VerdictCardView): string {
  const lines = [`${c.number}. ${c.verdictLabel}. ${c.reading}: ${c.required}`, c.reason];
  for (const e of c.evidence) lines.push(e.kind === "passage" ? `From the document: "${e.text}"` : `Not found in the document: ${e.description}`);
  // Spec 08 R6.1, R13: the Care_Note and the Word_Check, as the page shows them.
  if (c.care !== null) lines.push(`Check this yourself: ${c.care}`);
  if (c.wordCheck !== null) lines.push(`Word by word, ${c.wordCheck.shared} of the ${c.wordCheck.words} words match. Closest words in the text: "${c.wordCheck.doc.map((s) => s.text).join("")}"`);
  for (const r of c.reviewLines) lines.push(r);
  for (const k of c.clauses) lines.push(`The law, ${k.citation}: "${k.quotedText}" (${k.retrieved}. ${k.source})`);
  for (const g of c.guidance) lines.push(`Guidance, not law, ${g.citation}: "${g.quotedText}" (${g.retrieved}. ${g.source})`);
  if (c.nextStep !== null) lines.push(`What you can do: ${c.nextStep.text} "${c.nextStep.quote}" (${c.nextStep.citation})`);
  return lines.join("\n");
}

/** The plain text form of a Browser_Result: the summary, the disclaimer once, then each pack and card. */
export function outcomeText(app: McpApp, outcome: CheckOutcome): string {
  if (outcome.kind === "message") return outcome.text;
  const s = outcome.screen;
  const parts = [`${app.config.title}.`, s.summary, s.disclaimer];
  for (const sec of s.sections) {
    parts.push(`${sec.heading}${sec.error === null ? "" : `. ${sec.error}`}`);
    for (const c of sec.cards) parts.push(cardText(c));
  }
  return parts.join("\n\n");
}

const appNames = (apps: readonly McpApp[]) => apps.map((a) => a.name).join(", ");

export function makeTools(apps: readonly McpApp[], sources: Sources, today: () => IsoDate): ToolDef[] {
  const clauses = new Map<string, Clause>();
  for (const a of apps) for (const s of a.config.packs) for (const c of s.pack.clauses) if (!clauses.has(c.id)) clauses.set(c.id, c);

  const listPacks: ToolDef = {
    name: "list_packs",
    description: "Lists the Apps, their rule packs and each clause's id, kind and citation.",
    inputSchema: { type: "object", properties: {} },
    call() {
      const listed = apps.map((a) => ({
        name: a.name,
        title: a.config.title,
        checkLabel: a.config.checkLabel,
        packs: a.config.packs.map(({ pack }) => ({ id: pack.id, name: pack.name, jurisdiction: pack.jurisdiction, clauses: pack.clauses.map((c) => ({ id: c.id, kind: c.kind, citation: c.citation })) })),
      }));
      const lines = listed.flatMap((a) => [`${a.name}: ${a.title}`, ...a.packs.flatMap((p) => [`  ${p.id}: ${p.name} (${p.jurisdiction})`, ...p.clauses.map((c) => `    ${c.id}: ${c.citation} (${c.kind})`)])]);
      return text(lines.join("\n"), false, { apps: listed });
    },
  };

  const checkDocument: ToolDef = {
    name: "check_document",
    description: "Checks the text of a document against an App's rule packs, exactly as the App's page does, and returns each card with its verdict, evidence and the clause quoted from its saved source. Nothing is stored. This is information, not legal advice.",
    inputSchema: {
      type: "object",
      properties: {
        app: { type: "string", enum: apps.map((a) => a.name), description: "The App: funeral for a general price list, pay-range for a job posting." },
        text: { type: "string", description: "The text of the document, as a person would paste it." },
      },
      required: ["app", "text"],
    },
    call(args) {
      if (typeof args.app !== "string") return text(`Give the App name as a string in "app". Use one of: ${appNames(apps)}.`, true);
      const app = apps.find((a) => a.name === args.app);
      if (app === undefined) return text(`There is no App named "${args.app}". Use one of: ${appNames(apps)}.`, true);
      if (typeof args.text !== "string") return text('Give the text of the document as a string in "text".', true);
      const day = today();
      const outcome = runCheckRun(loadShell(app.config, day), args.text);
      return text(outcomeText(app, outcome), outcome.kind === "message", { app: app.name, today: day, outcome });
    },
  };

  const quoteClause: ToolDef = {
    name: "quote_clause",
    description: "Returns one clause word for word from its saved source, with its citation, retrieval date, source file, the file's SHA-256 from docs/sources.md, and whether the text is found word for word in that file.",
    inputSchema: { type: "object", properties: { id: { type: "string", description: "A clause id from list_packs, for example 16-cfr-453.3-a-2-ii." } }, required: ["id"] },
    call(args) {
      if (typeof args.id !== "string") return text('Give the clause id as a string in "id". Call list_packs to see the clause ids.', true);
      const c = clauses.get(args.id);
      if (c === undefined) return text(`There is no clause with the id "${args.id}". Call list_packs to see the clause ids.`, true);
      const source = sources.read(c.sourcePath);
      const verbatimInSource = source !== null && containsVerbatim(source, c.quotedText);
      const sourceSha256 = sources.sha256(c.sourcePath);
      const out = { id: c.id, kind: c.kind, citation: c.citation, quotedText: c.quotedText, retrievalDate: c.retrievalDate, sourcePath: c.sourcePath, sourceUrl: c.sourceUrl, sourceSha256, verbatimInSource };
      const head = `${c.citation} (${c.kind}${c.kind === "guidance" ? ", not law" : ""}): "${c.quotedText}"`;
      const tail = `Text retrieved ${c.retrievalDate} from ${c.sourceUrl}. Saved as ${c.sourcePath}. sourceSha256: ${sourceSha256 ?? "not listed in docs/sources.md"}. verbatimInSource: ${verbatimInSource} (${verbatimInSource ? "found" : "not found"} word for word in the saved source).`;
      return text(`${head}\n${tail}`, false, out);
    },
  };

  return [listPacks, checkDocument, quoteClause];
}
