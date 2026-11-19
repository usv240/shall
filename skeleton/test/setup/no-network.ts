// Network guard (spec 02 design, "Testing Strategy", "Network guard"; R14.2, R14.5).
//
// This file is a Vitest setup file (see vitest.config.ts), and tests may also import it to read
// NetworkBlockedError. While the guard is on, each function in GUARDED throws NetworkBlockedError.
// module.syncBuiltinESMExports() makes ESM named imports of node:net, node:dns and the rest see the
// guarded functions as well as the default import. The AWS SDK's Node handler uses https.request,
// so SDK calls fail too.
//
// A test whose title starts with "live:" is skipped unless SHALL_LIVE_TESTS is exactly "1". When
// such a test runs, the guard is lifted for that test only, and afterEach puts it back.
//
// Safe to load more than once in one process: Vitest runs setup files once per test file in a
// worker that may be reused, and a test file may import this module again. The real functions and
// the error class are kept once, on globalThis, so a second load never saves a guarded function as
// "real" and every load throws and exports the same class.
//
// Error messages name only the blocked function. They hold no URL, host, address or argument
// value (R13.2).
import dns from "node:dns";
import dnsPromises from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { syncBuiltinESMExports } from "node:module";
import net from "node:net";
import tls from "node:tls";
import { afterEach, beforeEach } from "vitest";

const LIVE_PREFIX = "live:";
const LIVE_ENV = "SHALL_LIVE_TESTS";

/** One guarded function: the object that holds it, its property name, and the name in messages. */
interface Target {
  readonly owner: Record<string, unknown>;
  readonly key: string;
  readonly label: string;
}

function target(owner: object, key: string, label: string): Target {
  return { owner: owner as Record<string, unknown>, key, label };
}

// dns.promises and node:dns/promises are one object in Node, but each is listed so the guard does
// not depend on that.
const GUARDED: readonly Target[] = [
  target(globalThis, "fetch", "fetch"),
  target(net, "connect", "net.connect"),
  target(net, "createConnection", "net.createConnection"),
  target(tls, "connect", "tls.connect"),
  target(http, "request", "http.request"),
  target(http, "get", "http.get"),
  target(https, "request", "https.request"),
  target(https, "get", "https.get"),
  target(dns, "lookup", "dns.lookup"),
  target(dns.promises, "lookup", "dns.promises.lookup"),
  target(dnsPromises, "lookup", "dns/promises lookup"),
];

class NetworkBlockedErrorClass extends Error {
  constructor(label: string) {
    super(`${label} is blocked in tests. Only a test whose title starts with "${LIVE_PREFIX}" may use the network, and only when ${LIVE_ENV} is 1.`);
    this.name = "NetworkBlockedError";
  }
}

interface GuardState {
  readonly ErrorClass: typeof NetworkBlockedErrorClass;
  /** The real functions, saved before the first install, in the order of GUARDED. */
  readonly originals: readonly unknown[];
  /** The guarded functions, in the order of GUARDED. */
  readonly guards: readonly unknown[];
}

const STATE_KEY = Symbol.for("shall.test.no-network");
const store = globalThis as unknown as { [STATE_KEY]?: GuardState };

function createState(): GuardState {
  const ErrorClass = NetworkBlockedErrorClass;
  return {
    ErrorClass,
    originals: GUARDED.map((t) => t.owner[t.key]),
    guards: GUARDED.map((t) => {
      const label = t.label;
      return function blocked(): never {
        throw new ErrorClass(label);
      };
    }),
  };
}

const state: GuardState = (store[STATE_KEY] ??= createState());

/** Thrown by every guarded function. The same class on every load of this module. */
export const NetworkBlockedError = state.ErrorClass;
export type NetworkBlockedError = InstanceType<typeof NetworkBlockedErrorClass>;

function setAll(values: readonly unknown[]): void {
  GUARDED.forEach((t, i) => {
    if (t.owner[t.key] !== values[i]) t.owner[t.key] = values[i];
  });
  syncBuiltinESMExports();
}

/** Puts the guard on. Safe to call when it is already on. */
function installGuard(): void {
  setAll(state.guards);
}

/** Puts the real functions back. Safe to call when the guard is already off. */
function liftGuard(): void {
  setAll(state.originals);
}

installGuard();

beforeEach((ctx) => {
  if (!ctx.task.name.startsWith(LIVE_PREFIX)) return;
  if (process.env[LIVE_ENV] !== "1") ctx.skip();
  liftGuard();
});

afterEach(() => {
  installGuard();
});
