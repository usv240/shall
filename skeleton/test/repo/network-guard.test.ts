// R14.2: while a test is not a Live_Test, every way out to the network fails the test.
// The network guard (design.md, "Testing Strategy", "Network guard") lives in
// skeleton/test/setup/no-network.ts, runs as a Vitest setup file, and replaces each function
// below with one that throws NetworkBlockedError. It calls module.syncBuiltinESMExports(), so
// ESM named imports see the guarded functions as well as the default import.
//
// No call here can reach a real host, even if the guard is missing:
// - fetch gets a signal that is already aborted, so the real fetch rejects before it opens a socket;
// - net, tls, http and https calls target 192.0.2.1 port 9. 192.0.2.0/24 is TEST-NET-1
//   (RFC 5737), which is not routed on the public internet. The http and https calls also get an
//   already aborted signal, and any socket or request that comes back is destroyed in the same tick,
//   before a connection can complete;
// - dns calls look up "localhost", which the system answers locally with no DNS query.
import dns, { lookup as dnsLookup, promises as dnsPromisesNamed } from "node:dns";
import dnsPromises, { lookup as dnsPromisesLookup } from "node:dns/promises";
import http, { get as httpGet, request as httpRequest } from "node:http";
import https, { get as httpsGet, request as httpsRequest } from "node:https";
import net, { connect as netConnect, createConnection as netCreateConnection } from "node:net";
import tls, { connect as tlsConnect } from "node:tls";
import { describe, expect, it } from "vitest";
import { NetworkBlockedError } from "../setup/no-network.ts";

/** TEST-NET-1 (RFC 5737): never routed on the public internet. */
const UNROUTABLE = { host: "192.0.2.1", port: 9 } as const;

function aborted(): AbortSignal {
  return AbortSignal.abort();
}

function httpOptions() {
  return { ...UNROUTABLE, path: "/", signal: aborted() };
}

function noop(): void {}

/** Closes whatever a real (unguarded) call returned, at once, so it cannot connect. */
function closeQuietly(value: unknown): void {
  if (typeof value !== "object" || value === null) return;
  const v = value as { on?: (event: string, fn: () => void) => void; destroy?: () => void };
  if (typeof v.on === "function") v.on("error", noop);
  if (typeof v.destroy === "function") v.destroy();
}

function expectGuardError(e: unknown): void {
  expect(e).toBeInstanceOf(NetworkBlockedError);
  expect((e as Error).name).toBe("NetworkBlockedError");
}

/** The call must throw NetworkBlockedError, or return a promise that rejects with it. */
async function expectBlocked(call: () => unknown): Promise<void> {
  let result: unknown;
  try {
    result = call();
  } catch (e) {
    expectGuardError(e);
    return;
  }
  if (result instanceof Promise) {
    const outcome = await result.then(
      (value: unknown) => ({ rejected: false as const, value }),
      (error: unknown) => ({ rejected: true as const, error }),
    );
    if (outcome.rejected) {
      expectGuardError(outcome.error);
      return;
    }
    closeQuietly(outcome.value);
    expect.fail("expected NetworkBlockedError, but the promise resolved");
  }
  closeQuietly(result);
  expect.fail("expected NetworkBlockedError, but the call returned without one");
}

const cases: readonly { readonly name: string; readonly call: () => unknown }[] = [
  { name: "globalThis.fetch", call: () => globalThis.fetch("http://192.0.2.1:9/", { signal: aborted() }) },

  { name: "net.connect (default import)", call: () => net.connect(UNROUTABLE) },
  { name: "net.connect (named import)", call: () => netConnect(UNROUTABLE) },
  { name: "net.createConnection (default import)", call: () => net.createConnection(UNROUTABLE) },
  { name: "net.createConnection (named import)", call: () => netCreateConnection(UNROUTABLE) },

  { name: "tls.connect (default import)", call: () => tls.connect({ ...UNROUTABLE, servername: "example.invalid" }) },
  { name: "tls.connect (named import)", call: () => tlsConnect({ ...UNROUTABLE, servername: "example.invalid" }) },

  { name: "http.request (default import)", call: () => http.request(httpOptions()) },
  { name: "http.request (named import)", call: () => httpRequest(httpOptions()) },
  { name: "http.get (default import)", call: () => http.get(httpOptions()) },
  { name: "http.get (named import)", call: () => httpGet(httpOptions()) },

  { name: "https.request (default import)", call: () => https.request(httpOptions()) },
  { name: "https.request (named import)", call: () => httpsRequest(httpOptions()) },
  { name: "https.get (default import)", call: () => https.get(httpOptions()) },
  { name: "https.get (named import)", call: () => httpsGet(httpOptions()) },

  { name: "dns.lookup (default import)", call: () => dns.lookup("localhost", noop) },
  { name: "dns.lookup (named import)", call: () => dnsLookup("localhost", noop) },
  { name: "dns.promises.lookup (through the default import of node:dns)", call: () => dns.promises.lookup("localhost") },
  { name: "dns.promises.lookup (through the named import promises of node:dns)", call: () => dnsPromisesNamed.lookup("localhost") },
  { name: "lookup of node:dns/promises (default import)", call: () => dnsPromises.lookup("localhost") },
  { name: "lookup of node:dns/promises (named import)", call: () => dnsPromisesLookup("localhost") },
];

describe("R14.2: the network guard blocks every network call outside a live: test", () => {
  for (const { name, call } of cases) {
    it(`R14.2: ${name} throws NetworkBlockedError in a test whose title does not start with live:`, async () => {
      await expectBlocked(call);
    });
  }
});
