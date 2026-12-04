// The Key_API (spec 09 R2). The logic is pure apart from its 2 ports, so tests run it with fakes and no network.
import { createHash } from "node:crypto";

/** R2.3: keys one client IP may get in one UTC day. */
export const KEYS_PER_IP_PER_DAY = 3;
/** R2.4: keys the Key_API issues in all. */
export const MAX_KEYS_IN_ALL = 200;
/** R2.3: a per-IP Key_Count lives 2 days, then DynamoDB deletes it. */
export const COUNT_TTL_SECONDS = 2 * 24 * 60 * 60;
/** R2.5: the one origin the Key_Page is served from. */
export const ALLOWED_ORIGIN = "https://usv240.github.io";

export interface KeyCounts {
  /** Adds 1 to the count under `id` if it is below `limit`. Returns false, and changes nothing, when it is not. */
  increment(id: string, limit: number, expiresAt: number | null): Promise<boolean>;
  /** Takes 1 back, when a key could not be made after the count went up. */
  decrement(id: string): Promise<void>;
}

export interface KeyMaker {
  /** Creates one enabled API key in the usage plan and returns its value. */
  create(): Promise<string>;
}

export interface KeyLog {
  readonly route: "keys";
  readonly status: number;
}

export interface KeyResponse {
  readonly statusCode: number;
  readonly headers: Record<string, string>;
  readonly body: string;
}

/** R2.3: the Key_Count id of one IP on one day. Only the hash is stored, never the IP. */
export function ipCountId(ip: string, day: string): string {
  return `ip#${createHash("sha256").update(`shall-api-keys|${day}|${ip}`).digest("hex")}`;
}

export const TOTAL_COUNT_ID = "total";

export function corsHeaders(origin: string | undefined): Record<string, string> {
  const base: Record<string, string> = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", vary: "origin" };
  if (origin === ALLOWED_ORIGIN) {
    base["access-control-allow-origin"] = ALLOWED_ORIGIN;
    base["access-control-allow-methods"] = "POST, OPTIONS";
    base["access-control-allow-headers"] = "content-type";
    base["access-control-max-age"] = "600";
  }
  return base;
}

export interface KeyRequest {
  readonly method: string;
  readonly ip: string;
  readonly origin: string | undefined;
  readonly now: Date;
}

export async function handleKeys(req: KeyRequest, counts: KeyCounts, maker: KeyMaker): Promise<{ response: KeyResponse; log: KeyLog }> {
  const headers = corsHeaders(req.origin);
  const done = (statusCode: number, body: unknown) => ({ response: { statusCode, headers, body: body === null ? "" : JSON.stringify(body) }, log: { route: "keys" as const, status: statusCode } });
  if (req.method === "OPTIONS") return done(204, null);
  if (req.method !== "POST") return done(405, { error: "Use POST to ask for a key." });
  // A browser from another origin gets no key: the page that asks must be the Key_Page.
  if (req.origin !== undefined && req.origin !== ALLOWED_ORIGIN) return done(403, { error: `Ask for a key on ${ALLOWED_ORIGIN}/shall/api/, or send the request with no Origin header, as curl does.` });
  const day = req.now.toISOString().slice(0, 10);
  const ipId = ipCountId(req.ip, day);
  const expires = Math.floor(req.now.getTime() / 1000) + COUNT_TTL_SECONDS;
  if (!(await counts.increment(ipId, KEYS_PER_IP_PER_DAY, expires))) return done(429, { error: `This network has had ${KEYS_PER_IP_PER_DAY} keys today. Try again tomorrow (UTC), or use a key you already have.` });
  if (!(await counts.increment(TOTAL_COUNT_ID, MAX_KEYS_IN_ALL, null))) {
    await counts.decrement(ipId);
    return done(429, { error: `All ${MAX_KEYS_IN_ALL} keys of this demo have been given out.` });
  }
  let value: string;
  try {
    value = await maker.create();
  } catch {
    await counts.decrement(TOTAL_COUNT_ID);
    await counts.decrement(ipId);
    return done(502, { error: "We could not make a key just now. Try again in a minute." });
  }
  return done(201, { key: value, limits: { requestsPerDay: 100, requestsPerSecond: 1, burst: 1 }, header: "x-api-key", shownOnce: true });
}
