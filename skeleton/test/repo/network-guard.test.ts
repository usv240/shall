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
import { afterAll, beforeAll, describe, expect, it } from "vitest";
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

// ---- Design revision 4 (D62, R14.2): the socket method, lookupService, and every resolve function ----
//
// No call below can reach a real host or a real DNS server, even if the guard is missing:
// - net.Socket.prototype.connect targets 192.0.2.1 port 9 (TEST-NET-1), with an error listener, and
//   the socket is destroyed in a finally, so a connect attempt ends at once and sends no data;
// - lookupService gets the address "not-an-ip", which Node refuses with its own argument error before
//   it asks the system resolver anything;
// - before any resolve function runs, the servers of dns, dns.promises and each test Resolver are set
//   to 192.0.2.1 port 9 and checked with getServers(). The guard leaves setServers and getServers
//   alone. A missing guard then sends at most one packet to that unroutable address. Each test
//   Resolver is built with { timeout: 100, tries: 1 } and cancelled after its test;
// - a promise call that is not refused at once is given 500 ms, then the test fails. A handler is
//   attached first, so a later rejection is never unhandled.

/** The 15 resolve names and reverse, measured on Node 24.13.1 (design.md, "Network guard"). */
const RESOLVE_NAMES: readonly string[] = [
  "resolve",
  "resolve4",
  "resolve6",
  "resolveAny",
  "resolveCaa",
  "resolveCname",
  "resolveMx",
  "resolveNaptr",
  "resolveNs",
  "resolvePtr",
  "resolveSoa",
  "resolveSrv",
  "resolveTlsa",
  "resolveTxt",
  "reverse",
];

const UNROUTABLE_SERVER = "192.0.2.1:9";
const RESOLVER_OPTIONS = { timeout: 100, tries: 1 } as const;
const SOON_MS = 500;

type AnyFn = (...args: unknown[]) => unknown;

interface ServerHolder {
  getServers(): string[];
  setServers(servers: readonly string[]): void;
}

interface CancellableResolver extends ServerHolder {
  cancel(): void;
}

/** The argument each name gets: a host for a resolve function, an address for reverse. */
function argFor(name: string): string {
  return name === "reverse" ? "192.0.2.1" : "localhost";
}

function pointAtUnroutable(holder: ServerHolder): void {
  holder.setServers([UNROUTABLE_SERVER]);
  expect(holder.getServers()).toEqual([UNROUTABLE_SERVER]);
}

/** Like expectBlocked, but a promise that does not settle within SOON_MS fails the test. */
async function expectBlockedSoon(call: () => unknown): Promise<void> {
  let result: unknown;
  try {
    result = call();
  } catch (e) {
    expectGuardError(e);
    return;
  }
  if (!(result instanceof Promise)) {
    closeQuietly(result);
    expect.fail("expected NetworkBlockedError, but the call returned without one");
  }
  const settled = (result as Promise<unknown>).then(
    (value: unknown) => ({ kind: "resolved" as const, value }),
    (error: unknown) => ({ kind: "rejected" as const, error }),
  );
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<{ kind: "late" }>((resolve) => {
    timer = setTimeout(() => resolve({ kind: "late" }), SOON_MS);
  });
  const outcome = await Promise.race([settled, late]);
  clearTimeout(timer);
  if (outcome.kind === "rejected") {
    expectGuardError(outcome.error);
    return;
  }
  expect.fail(
    outcome.kind === "resolved"
      ? "expected NetworkBlockedError, but the promise resolved"
      : "expected NetworkBlockedError, but the call went on to the resolver",
  );
}

/** Own property names whose value is a function and which start with "resolve" or equal "reverse". */
function derivedResolveNames(owner: object): string[] {
  return Object.getOwnPropertyNames(owner).filter((name) => {
    const value = (owner as Record<string, unknown>)[name];
    return typeof value === "function" && (name.startsWith("resolve") || name === "reverse");
  });
}

const OWNERS: readonly { readonly label: string; readonly owner: object }[] = [
  { label: "dns", owner: dns },
  { label: "dns.promises", owner: dns.promises },
  { label: "the node:dns/promises default import", owner: dnsPromises },
  { label: "dns.Resolver.prototype", owner: dns.Resolver.prototype },
  { label: "dns.promises.Resolver.prototype", owner: dns.promises.Resolver.prototype },
];

describe("R14.2: the network guard also blocks the socket method, lookupService and every resolve function", () => {
  const saved: { readonly holder: ServerHolder; readonly servers: string[] }[] = [];

  beforeAll(() => {
    for (const holder of [dns, dns.promises] as ServerHolder[]) {
      saved.push({ holder, servers: holder.getServers() });
      pointAtUnroutable(holder);
    }
  });

  afterAll(() => {
    for (const { holder, servers } of saved) holder.setServers(servers);
  });

  it("R14.2: net.Socket.prototype.connect, through new net.Socket().connect, throws NetworkBlockedError in a test whose title does not start with live:", () => {
    const socket = new net.Socket();
    socket.on("error", noop);
    try {
      let thrown: unknown;
      try {
        socket.connect(UNROUTABLE);
      } catch (e) {
        thrown = e;
      }
      expectGuardError(thrown);
    } finally {
      socket.destroy();
    }
  });

  it("R14.2: dns.lookupService throws NetworkBlockedError in a test whose title does not start with live:", async () => {
    await expectBlocked(() => dns.lookupService("not-an-ip", 9, noop));
  });

  it("R14.2: dns.promises.lookupService throws NetworkBlockedError in a test whose title does not start with live:", async () => {
    await expectBlocked(async () => dns.promises.lookupService("not-an-ip", 9));
  });

  it("R14.2: lookupService on the node:dns/promises default import throws NetworkBlockedError in a test whose title does not start with live:", async () => {
    await expectBlocked(async () => dnsPromises.lookupService("not-an-ip", 9));
  });

  it.each(RESOLVE_NAMES)(
    "R14.2: dns.%s throws NetworkBlockedError in a test whose title does not start with live:",
    async (name) => {
      const fn = (dns as unknown as Record<string, AnyFn>)[name]!;
      await expectBlocked(() => fn(argFor(name), noop));
    },
  );

  it.each(RESOLVE_NAMES)(
    "R14.2: dns.promises.%s throws NetworkBlockedError in a test whose title does not start with live:",
    async (name) => {
      const fn = (dns.promises as unknown as Record<string, AnyFn>)[name]!;
      await expectBlockedSoon(async () => fn(argFor(name)));
    },
  );

  it.each(RESOLVE_NAMES)(
    "R14.2: %s on the node:dns/promises default import throws NetworkBlockedError in a test whose title does not start with live:",
    async (name) => {
      const fn = (dnsPromises as unknown as Record<string, AnyFn>)[name]!;
      await expectBlockedSoon(async () => fn(argFor(name)));
    },
  );

  it.each(RESOLVE_NAMES)(
    "R14.2: dns.Resolver.prototype.%s, on a new Resolver, throws NetworkBlockedError in a test whose title does not start with live:",
    async (name) => {
      const resolver = new dns.Resolver(RESOLVER_OPTIONS);
      try {
        pointAtUnroutable(resolver as unknown as CancellableResolver);
        const r = resolver as unknown as Record<string, AnyFn>;
        await expectBlocked(() => r[name]!(argFor(name), noop));
      } finally {
        resolver.cancel();
      }
    },
  );

  it.each(RESOLVE_NAMES)(
    "R14.2: dns.promises.Resolver.prototype.%s, on a new Resolver, throws NetworkBlockedError in a test whose title does not start with live:",
    async (name) => {
      const resolver = new dns.promises.Resolver(RESOLVER_OPTIONS);
      try {
        pointAtUnroutable(resolver as unknown as CancellableResolver);
        const r = resolver as unknown as Record<string, AnyFn>;
        await expectBlockedSoon(async () => r[name]!(argFor(name)));
      } finally {
        resolver.cancel();
      }
    },
  );

  it.each(OWNERS.map((o) => [o.label, o.owner] as const))(
    "R14.2: the derived resolve names on %s equal the named list",
    (_label, owner) => {
      expect(new Set(derivedResolveNames(owner))).toEqual(new Set(RESOLVE_NAMES));
    },
  );
});

// ---- Spec 02 task 5 (R14.2): the AWS SDK clients ----
//
// send on a TextractClient and on a BedrockRuntimeClient must fail with NetworkBlockedError. The
// SDK's Node handler calls https.request, which the guard replaces. Each client gets dummy
// credentials, so no credential provider looks anything up, and maxAttempts 1, so the error comes
// back with no retry. Each client also points at https://192.0.2.1:9 (TEST-NET-1), so even if the
// guard were missing the request could not reach AWS or any other real host.
//
// The SDKs are imported inside each test, by a specifier held in a variable, so this file still
// loads while the packages are not installed. Until task 5.2 installs them, each of these 2 tests
// fails on the import.

const DUMMY_AWS = {
  region: "us-east-1",
  credentials: { accessKeyId: "AKIDEXAMPLE", secretAccessKey: "test" },
  endpoint: "https://192.0.2.1:9",
  maxAttempts: 1,
} as const;

interface SdkClient {
  send(command: unknown): Promise<unknown>;
  destroy(): void;
}

type SdkClientClass = new (config: unknown) => SdkClient;
type SdkCommandClass = new (input: unknown) => unknown;

async function importPackage(specifier: string): Promise<Record<string, unknown>> {
  return (await import(/* @vite-ignore */ specifier)) as Record<string, unknown>;
}

async function expectSendBlocked(pkg: string, clientName: string, commandName: string, input: unknown): Promise<void> {
  const sdk = await importPackage(pkg);
  const Client = sdk[clientName] as SdkClientClass;
  const Command = sdk[commandName] as SdkCommandClass;
  const client = new Client(DUMMY_AWS);
  try {
    await expectBlocked(() => client.send(new Command(input)));
  } finally {
    client.destroy();
  }
}

describe("R14.2: the network guard blocks AWS SDK calls outside a live: test", () => {
  it("R14.2: send on a TextractClient with dummy credentials fails with NetworkBlockedError in a test whose title does not start with live:", async () => {
    await expectSendBlocked("@aws-sdk/client-textract", "TextractClient", "DetectDocumentTextCommand", {
      Document: { Bytes: new Uint8Array([0]) },
    });
  });

  it("R14.2: send on a BedrockRuntimeClient with dummy credentials fails with NetworkBlockedError in a test whose title does not start with live:", async () => {
    await expectSendBlocked("@aws-sdk/client-bedrock-runtime", "BedrockRuntimeClient", "ConverseCommand", {
      modelId: "us.example-model",
      messages: [{ role: "user", content: [{ text: "test" }] }],
    });
  });
});
