// Spies for every Network_Or_Storage_Call (spec 03 design, "Correctness Properties"; P1, R9.8).
// Each spy records its name and then throws, so a call is both seen and stopped.
// restore() puts back every original, including the network guard's fetch.

export interface GlobalSpies {
  readonly calls: string[];
  readonly restore: () => void;
}

const NAMES = ["fetch", "XMLHttpRequest", "navigator", "WebSocket", "localStorage", "sessionStorage", "indexedDB"] as const;

function recordingProxy(name: string, calls: string[]): object {
  const fail = (what: string) => {
    calls.push(what);
    throw new Error(`spec 03 spy: ${what} was called`);
  };
  return new Proxy(
    {},
    {
      get: (_t, p) => fail(`${name}.${String(p)}`),
      set: (_t, p) => fail(`${name}.${String(p)}`),
      has: (_t, p) => fail(`${name}.${String(p)}`),
      deleteProperty: (_t, p) => fail(`${name}.${String(p)}`),
    },
  );
}

export function installGlobalSpies(): GlobalSpies {
  const calls: string[] = [];
  const g = globalThis as Record<string, unknown>;
  const saved = NAMES.map((n) => [n, Object.getOwnPropertyDescriptor(globalThis, n)] as const);
  const fail = (what: string): never => {
    calls.push(what);
    throw new Error(`spec 03 spy: ${what} was called`);
  };
  class SpyXhr {
    constructor() {
      fail("XMLHttpRequest");
    }
    open(): void {
      fail("XMLHttpRequest.open");
    }
    send(): void {
      fail("XMLHttpRequest.send");
    }
  }
  class SpyWebSocket {
    constructor() {
      fail("WebSocket");
    }
  }
  const define = (name: string, value: unknown) => Object.defineProperty(g, name, { value, configurable: true, writable: true, enumerable: false });
  define("fetch", (..._args: unknown[]) => fail("fetch"));
  define("XMLHttpRequest", SpyXhr);
  define("navigator", { sendBeacon: () => fail("navigator.sendBeacon") });
  define("WebSocket", SpyWebSocket);
  define("localStorage", recordingProxy("localStorage", calls));
  define("sessionStorage", recordingProxy("sessionStorage", calls));
  define("indexedDB", recordingProxy("indexedDB", calls));
  return {
    calls,
    restore: () => {
      for (const [name, d] of saved) {
        if (d === undefined) delete g[name];
        else Object.defineProperty(g, name, d);
      }
    },
  };
}