// The Check_API (spec 09 R1). Pure: it takes the request body and the Apps, and returns the response.
// It runs the same skeleton code the page runs (loadShell, runCheckRun), so the API and the page cannot disagree.
import type { AppConfig } from "../../skeleton/browser/app-config.ts";
import { loadShell, runCheckRun, type CheckOutcome } from "../../skeleton/browser/check-run.ts";
import type { IsoDate } from "../../skeleton/src/types.ts";

/** R1.4: the largest body the Check_API reads, in bytes. */
export const MAX_BODY_BYTES = 262_144;

export interface ApiApp {
  readonly name: string;
  readonly config: AppConfig;
}

export interface ApiResponse {
  readonly statusCode: number;
  readonly headers: Record<string, string>;
  readonly body: string;
}

/** What one request leaves in the log (R1.5): never the text, the fields or the result's words. */
export interface CheckLog {
  readonly route: "check";
  readonly status: number;
  readonly app: string | null;
  readonly cards: number;
}

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

const reply = (statusCode: number, body: unknown): ApiResponse => ({ statusCode, headers: JSON_HEADERS, body: JSON.stringify(body) });
const problem = (statusCode: number, message: string, extra: Record<string, unknown> = {}) => reply(statusCode, { error: message, ...extra });

export function bodyText(body: string | null | undefined, base64: boolean | undefined): string {
  if (body === null || body === undefined) return "";
  return base64 === true ? Buffer.from(body, "base64").toString("utf8") : body;
}

export function cardCount(outcome: CheckOutcome): number {
  return outcome.kind === "results" ? outcome.screen.sections.reduce((n, s) => n + s.cards.length, 0) : 0;
}

export function handleCheck(raw: string, apps: readonly ApiApp[], today: IsoDate): { response: ApiResponse; log: CheckLog } {
  const done = (response: ApiResponse, app: string | null = null, cards = 0) => ({ response, log: { route: "check" as const, status: response.statusCode, app, cards } });
  const names = apps.map((a) => a.name);
  if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) return done(problem(413, `The body is larger than ${MAX_BODY_BYTES} bytes. Send a shorter document.`));
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return done(problem(400, 'The body is not JSON. Send {"app": "funeral", "text": "<document>"}.'));
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return done(problem(400, 'The body must be a JSON object such as {"app": "funeral", "text": "<document>"}.'));
  const { app: appName, pack, text } = parsed as Record<string, unknown>;
  const app = apps.find((a) => a.name === appName);
  if (app === undefined) return done(problem(400, `Give "app" as one of: ${names.join(", ")}.`, { apps: names }));
  if (typeof text !== "string") return done(problem(400, 'Give the text of the document as a string in "text".'), app.name);
  const packIds = app.config.packs.map(({ pack: p }) => p.id);
  let config = app.config;
  if (pack !== undefined) {
    const [chosen] = app.config.packs.filter(({ pack: p }) => p.id === pack);
    if (typeof pack !== "string" || chosen === undefined) return done(problem(400, `Give "pack" as one of: ${packIds.join(", ")}, or leave it out to run every pack.`, { packs: packIds }), app.name);
    config = { ...app.config, packs: [chosen] };
  }
  const outcome = runCheckRun(loadShell(config, today), text);
  if (outcome.kind === "message") return done(problem(400, outcome.text), app.name);
  return done(reply(200, { app: app.name, packs: config.packs.map(({ pack: p }) => p.id), today, outcome }), app.name, cardCount(outcome));
}
