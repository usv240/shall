// Spec 03: the spies that P1 and R9.8 use (design.md, "Correctness Properties").
import { describe, expect, it } from "vitest";
import { installGlobalSpies } from "../setup/global-spies.ts";
import { NetworkBlockedError } from "../setup/no-network.ts";

const tryIt = (f: () => unknown) => {
  try {
    f();
  } catch {
    // Every spy throws after it records.
  }
};

describe("Spies", () => {
  it("Spies: installGlobalSpies records a fetch call, XMLHttpRequest construction, open and send, navigator.sendBeacon, the WebSocket constructor, and any read, write or call on localStorage, sessionStorage and indexedDB", () => {
    const spies = installGlobalSpies();
    try {
      const g = globalThis as Record<string, any>;
      tryIt(() => g.fetch("https://example.test/"));
      tryIt(() => new g.XMLHttpRequest());
      tryIt(() => g.XMLHttpRequest.prototype.open.call({}, "GET", "/"));
      tryIt(() => g.XMLHttpRequest.prototype.send.call({}));
      tryIt(() => g.navigator.sendBeacon("/", "x"));
      tryIt(() => new g.WebSocket("wss://example.test/"));
      tryIt(() => g.localStorage.getItem("k"));
      tryIt(() => {
        g.sessionStorage.k = "v";
      });
      tryIt(() => g.indexedDB.open("db"));
      const names = spies.calls.join(" ");
      for (const n of ["fetch", "XMLHttpRequest", "XMLHttpRequest.open", "XMLHttpRequest.send", "navigator.sendBeacon", "WebSocket", "localStorage.getItem", "sessionStorage.k", "indexedDB.open"]) expect(names, n).toContain(n);
    } finally {
      spies.restore();
    }
  });
  it("Spies: after restore, fetch throws NetworkBlockedError again", async () => {
    installGlobalSpies().restore();
    await expect(async () => globalThis.fetch("https://example.test/")).rejects.toThrow(NetworkBlockedError);
  });
});