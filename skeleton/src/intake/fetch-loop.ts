// The Web_Fetcher loop (design.md, "Web_Fetcher loop (fetch-loop.ts)").
// It fetches the person's address through the Resolver and transport ports it is given, and
// follows Redirects under the Address_Policy. It opens no connection itself and logs nothing.
// This file imports only ./address-policy.ts, ./limits.ts and ./ports.ts. The SHA-256 uses
// crypto.subtle, a web standard global, so no node: module is imported.

import { checkAddresses, parseWebAddress, passesUrlRules, whiteSpaceTrim } from "./address-policy.ts";
import { FETCH_TIMEOUT_MS, MAX_FETCH_BYTES, MAX_REDIRECTS } from "./limits.ts";
import type { CheckedAddress, Clock, FetchResult, FetchTransport, Resolver, TransportResponse } from "./ports.ts";

export interface FetchPorts {
  readonly resolver: Resolver;
  readonly transport: FetchTransport;
  readonly clock: Clock;
}

type FetchFailure = Extract<FetchResult, { ok: false }>;

const REDIRECT_STATUSES: ReadonlySet<number> = new Set([301, 302, 303, 307, 308]);
/** R4.3. Compared with the media type, which mediaTypeOf lower-cases. */
const ACCEPTED_MEDIA_TYPES: ReadonlySet<string> = new Set(["text/html", "application/xhtml+xml", "application/pdf"]);

/** What a port call raced against the deadline gives when the deadline came first. */
const ABORTED: unique symbol = Symbol("aborted");

const failure = (code: FetchFailure["code"]): FetchFailure => ({ ok: false, code });

/**
 * Fetches one Web_Address (R3, R4). Always returns one FetchResult and never throws.
 *
 * The address goes through whiteSpaceTrim, then parseWebAddress, which trims again with the same
 * function (a second trim changes nothing), tests SCHEME_PREFIX_RE, parses and applies R3.9.
 * One AbortController is the deadline of R4.1. Its setTimeout starts at the first Resolver call,
 * or at the first connection when the first host is an IP literal, and is cleared on every exit.
 * Each port call and each body chunk is raced against the deadline, so a port that ignores the
 * signal still ends the fetch on time with fetch_timeout.
 */
export async function fetchWebAddress(webAddress: string, ports: FetchPorts): Promise<FetchResult> {
  const parsed = parseWebAddress(whiteSpaceTrim(webAddress));
  if (!parsed.ok) return failure(parsed.code);

  const controller = new AbortController();
  const signal = controller.signal;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const startDeadline = (): void => {
    if (timer === undefined) timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  };
  const deadline = new Promise<typeof ABORTED>((resolve) => {
    signal.addEventListener("abort", () => resolve(ABORTED), { once: true });
  });

  try {
    return await walk(parsed.url, ports, signal, startDeadline, deadline);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

async function walk(
  start: URL,
  ports: FetchPorts,
  signal: AbortSignal,
  startDeadline: () => void,
  deadline: Promise<typeof ABORTED>,
): Promise<FetchResult> {
  const race = <T>(p: Promise<T>): Promise<T | typeof ABORTED> => Promise.race([p, deadline]);
  let url = start;
  let followed = 0;

  for (;;) {
    // One Resolver call per connection, none for an IP literal host (R3.3, R3.10).
    const literal = ipLiteralHost(url);
    let addresses: readonly string[];
    if (literal !== null) {
      addresses = [literal];
    } else {
      startDeadline();
      const answer = await race(settle(() => ports.resolver.resolve(url.hostname, signal)));
      if (answer === ABORTED || signal.aborted) return failure("fetch_timeout");
      if (answer === null || !answer.ok) return failure("fetch_failed");
      addresses = answer.addresses;
    }
    const checked = checkAddresses(addresses);
    if (!checked.ok) return failure(checked.code);

    startDeadline();
    const response = await connect(ports.transport, url, checked.address, signal, race);
    if (response === ABORTED) return failure("fetch_timeout");
    if (response === null) return failure("fetch_failed");

    if (REDIRECT_STATUSES.has(response.status) && response.location !== null) {
      response.cancel();
      const next = redirectTarget(url, response.location, followed);
      if (!next.ok) return next;
      followed += 1;
      url = next.url;
      continue;
    }

    if (response.status !== 200) {
      response.cancel();
      return failure("fetch_failed");
    }
    const contentType = response.contentType;
    if (contentType === null || !ACCEPTED_MEDIA_TYPES.has(mediaTypeOf(contentType))) {
      response.cancel();
      return failure("unsupported_content_type");
    }
    return readBody(url, contentType, response, ports.clock, signal, race);
  }
}

/**
 * One transport call. A failure or a throw gives null, the deadline gives ABORTED. A response that
 * arrives after the deadline is cancelled, because nothing will read it.
 */
async function connect(
  transport: FetchTransport,
  url: URL,
  address: CheckedAddress,
  signal: AbortSignal,
  race: <T>(p: Promise<T>) => Promise<T | typeof ABORTED>,
): Promise<TransportResponse | null | typeof ABORTED> {
  const pending = settle(() => transport.get(url, address, signal));
  const got = await race(pending);
  if (got === ABORTED) {
    void pending.then((late) => {
      if (late !== null && late.ok) late.response.cancel();
    });
    return ABORTED;
  }
  if (signal.aborted) {
    if (got !== null && got.ok) got.response.cancel();
    return ABORTED;
  }
  if (got === null || !got.ok) return null;
  return got.response;
}

/**
 * The Redirect checks, in this order: the count (R3.7), the parse against the request URL with a
 * throw or an empty host giving fetch_failed (R3.6, R3.12), https to http (R3.11), then the scheme,
 * credentials and port rules of R3.9.
 */
function redirectTarget(url: URL, location: string, followed: number): { readonly ok: true; readonly url: URL } | FetchFailure {
  if (followed === MAX_REDIRECTS) return failure("too_many_redirects");
  let next: URL;
  try {
    next = new URL(location, url);
  } catch {
    return failure("fetch_failed");
  }
  if (next.hostname === "") return failure("fetch_failed");
  if (url.protocol === "https:" && next.protocol === "http:") return failure("blocked_address");
  if (!passesUrlRules(next)) return failure("blocked_address");
  return { ok: true, url: next };
}

/**
 * Reads the body of an accepted response (R4.2, R4.7). Reading stops at the chunk that takes the
 * total past MAX_FETCH_BYTES. The clock is read once the last chunk is in.
 */
async function readBody(
  url: URL,
  contentType: string,
  response: TransportResponse,
  clock: Clock,
  signal: AbortSignal,
  race: <T>(p: Promise<T>) => Promise<T | typeof ABORTED>,
): Promise<FetchResult> {
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    const iterator = response.body[Symbol.asyncIterator]();
    for (;;) {
      const step = await race(iterator.next());
      if (step === ABORTED || signal.aborted) {
        response.cancel();
        return failure("fetch_timeout");
      }
      if (step.done === true) break;
      total += step.value.length;
      if (total > MAX_FETCH_BYTES) {
        response.cancel();
        return failure("fetch_too_large");
      }
      chunks.push(step.value);
    }
  } catch {
    response.cancel();
    return signal.aborted ? failure("fetch_timeout") : failure("fetch_failed");
  }
  const fetchedAt = new Date(clock.now()).toISOString();

  const bytes = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.length;
  }
  const sha256 = toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
  return { ok: true, bytes, record: { finalUrl: url.href, fetchedAt, contentType, byteCount: total, sha256 } };
}

/** Runs a port call. A throw, sync or async, gives null, so the caller maps it to the port's failure. */
async function settle<T>(call: () => Promise<T>): Promise<T | null> {
  try {
    return await call();
  } catch {
    return null;
  }
}

/** The part of a content type before the first ";", trimmed and lower-cased (R4.3). */
function mediaTypeOf(contentType: string): string {
  const head = contentType.split(";")[0] ?? "";
  return head.trim().toLowerCase();
}

/**
 * The address of an IP literal host, without brackets, or null for a name (R3.10).
 * The URL parser writes every IPv4 notation as a dotted quad and keeps IPv6 hosts in brackets.
 */
function ipLiteralHost(url: URL): string | null {
  const host = url.hostname;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return host;
  if (host.startsWith("[")) return host.slice(1, -1);
  return null;
}

function toHex(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += b.toString(16).padStart(2, "0");
  return s;
}
