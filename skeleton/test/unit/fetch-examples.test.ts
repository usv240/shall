// Example tests for the Web_Fetcher loop (tasks.md sub-task 10.1; design.md, "Web_Fetcher loop").
//
// The API these tests fix for task 10.2:
// - fetchWebAddress(webAddress: string, { resolver, transport, clock }): Promise<FetchResult>,
//   from skeleton/src/intake/fetch-loop.ts;
// - the Resolver gets url.hostname and the deadline signal, once per connection, and no call for
//   an IP literal host;
// - the transport gets the URL, the first address of the answer and the deadline signal;
// - the deadline is one AbortController, aborted with setTimeout FETCH_TIMEOUT_MS after the first
//   Resolver call, or after the first connection when the first host is an IP literal. It must use
//   setTimeout, so Vitest fake timers move it. AbortSignal.timeout is not moved by fake timers;
// - any abort gives fetch_timeout, even when the port then answers { ok: false };
// - the content type is checked before the body is read;
// - fetchedAt is read from the Clock after the last body byte.
// The SHA-256 in R4.7 is computed here with node:crypto, never with the code's own hash.
//
// The module does not exist yet, so it is loaded inside each test and each case counts on its own.
//
// Mapping:
// | Test | Covers |
// |---|---|
// | "R3.3: ..." | R3.3, one Resolver call per connection, a connection only to an address from that answer |
// | "R3.5: ..." | R3.5, a mixed answer for the first host and for a Redirect target |
// | "R3.6: ..." | R3.6, relative Locations resolved against the request URL |
// | "R3.7: ..." | R3.7, 5 Redirects followed, the 6th refused, a Redirect back to an earlier URL counted |
// | "R3.8: ..." | R3.8, GET only, empty header map, no body (the Set-Cookie half is in task 29.1) |
// | "R3.11: ..." | R3.11, https to http refused with no Resolver call or connection; http to https allowed |
// | "R3.12: ..." | R3.12, a Location with no host gives fetch_failed |
// | "R4.1: ..." | R4.1, the deadline at exactly FETCH_TIMEOUT_MS, under fake timers |
// | "R4.2: ..." | R4.2, the cap, and reading stops at the chunk that passes it |
// | "R4.3: ..." | R4.3, media type case and parameters, and no body sniffing |
// | "R4.4: ..." | R4.4, non-200, an empty answer, a failed lookup, a failed connection, a 3xx with no Location |
// | "R4.5: ..." | R4.5, a missing or empty content type |
// | "R4.7: ..." | R4.7, each Fetch_Record field, with FakeClock |
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FETCH_TIMEOUT_MS, MAX_FETCH_BYTES, MAX_REDIRECTS } from "../../src/intake/limits.ts";
import type { CheckedAddress, FetchResult, FetchTransport, Resolver, TransportResponse } from "../../src/intake/ports.ts";
import { FakeClock, waitOrAbort } from "../fakes/clock.ts";
import { FakeResolver, type ResolverScript } from "../fakes/resolver.ts";
import { FakeTransport, type ResponseScript, type TransportRoute } from "../fakes/transport.ts";

const loadFetch = () => import("../../src/intake/fetch-loop.ts");

const A = "93.184.216.34";
const B = "151.101.1.69";
const C = "2606:4700::6810:84e5";
const NOW = Date.UTC(2026, 10, 20, 12, 0, 0);

const encoder = new TextEncoder();
const PAGE = encoder.encode("<p>Price list</p>");
const ok200 = (contentType: string | undefined = "text/html", chunks: readonly Uint8Array[] = [PAGE]): ResponseScript =>
  contentType === undefined ? { status: 200, chunks } : { status: 200, contentType, chunks };
const redirect = (location: string, status = 302): ResponseScript => ({ status, location });
const route = (url: string, address: string, response: ResponseScript | "fail"): TransportRoute => ({ url, address, response });

interface World {
  readonly resolver: FakeResolver;
  readonly transport: FakeTransport;
  readonly clock: FakeClock;
}

function world(dns: ResolverScript, routes: readonly TransportRoute[]): World {
  return { resolver: new FakeResolver(dns), transport: new FakeTransport(routes), clock: new FakeClock(NOW) };
}

async function fetchIn(webAddress: string, ports: { resolver: Resolver; transport: FetchTransport; clock: FakeClock }): Promise<FetchResult> {
  const { fetchWebAddress } = await loadFetch();
  return fetchWebAddress(webAddress, ports);
}

const requests = (t: FakeTransport): (readonly [string, string])[] => t.calls.map((c) => [c.url, c.address] as const);
const fail = (code: Extract<FetchResult, { ok: false }>["code"]) => ({ ok: false, code });

/**
 * Wraps a FakeTransport: counts the body chunks the loop pulls, keeps every signal, and calls
 * onEnd when a body has no more chunks. The FakeTransport itself is unchanged.
 */
class WatchingTransport implements FetchTransport {
  pulled = 0;
  readonly signals: AbortSignal[] = [];
  constructor(
    readonly inner: FakeTransport,
    readonly onEnd: () => void = () => {},
  ) {}

  async get(url: URL, address: CheckedAddress, signal: AbortSignal) {
    this.signals.push(signal);
    const got = await this.inner.get(url, address, signal);
    if (!got.ok) return got;
    const r = got.response;
    const self = this;
    const response: TransportResponse = {
      status: r.status,
      location: r.location,
      contentType: r.contentType,
      cancel: () => r.cancel(),
      body: {
        async *[Symbol.asyncIterator]() {
          for await (const chunk of r.body) {
            self.pulled += 1;
            yield chunk;
          }
          self.onEnd();
        },
      },
    };
    return { ok: true as const, response };
  }
}

/** Wraps a FakeResolver: each answer comes after delayMs, or at once when the signal aborts. Keeps every signal. */
class SlowResolver implements Resolver {
  readonly signals: AbortSignal[] = [];
  constructor(
    readonly inner: FakeResolver,
    readonly delayMs: number,
  ) {}

  async resolve(host: string, signal: AbortSignal) {
    this.signals.push(signal);
    await waitOrAbort(this.delayMs, signal);
    // After an abort, the FakeResolver answers { ok: false }.
    return this.inner.resolve(host, signal);
  }
}

describe("R3.3: one Resolver call per connection", () => {
  it("R3.3: each connection gets its own Resolver call, and connects only to the first address of that answer", async () => {
    const w = world({ "example.com": [A, B], "gpl.example.org": [C] }, [
      route("https://example.com/a", A, redirect("https://gpl.example.org/b")),
      route("https://gpl.example.org/b", C, redirect("https://example.com/c", 301)),
      route("https://example.com/c", A, ok200()),
    ]);
    const got = await fetchIn("https://example.com/a", w);
    expect(got.ok).toBe(true);
    expect(w.resolver.calls).toEqual(["example.com", "gpl.example.org", "example.com"]);
    expect(requests(w.transport)).toEqual([
      ["https://example.com/a", A],
      ["https://gpl.example.org/b", C],
      ["https://example.com/c", A],
    ]);
  });

  it("R3.3: an IPv6 answer is used as the connection address", async () => {
    const w = world({ "example.com": [C, A] }, [route("https://example.com/", C, ok200())]);
    expect((await fetchIn("https://example.com/", w)).ok).toBe(true);
    expect(w.resolver.calls).toEqual(["example.com"]);
    expect(requests(w.transport)).toEqual([["https://example.com/", C]]);
  });
});

describe("R3.5: a mixed answer", () => {
  const mixed: ReadonlyArray<readonly [string, readonly string[]]> = [
    ["a private IPv4 address between public ones", [A, "10.0.0.5", B]],
    ["a loopback address last", [A, "127.0.0.1"]],
    ["an IPv4-mapped loopback address", [C, "::ffff:127.0.0.1"]],
    ["a link-local IPv6 address first", ["fe80::1", A]],
  ];
  for (const [name, answer] of mixed) {
    it(`R3.5: ${name} for the first host gives blocked_address with no connection`, async () => {
      const w = world({ "example.com": answer }, [route("https://example.com/", A, ok200()), route("https://example.com/", C, ok200())]);
      expect(await fetchIn("https://example.com/", w)).toStrictEqual(fail("blocked_address"));
      expect(w.resolver.calls).toEqual(["example.com"]);
      expect(w.transport.calls).toEqual([]);
    });
    it(`R3.5: ${name} for a Redirect target gives blocked_address with no connection to that host`, async () => {
      const w = world({ "example.com": [A], "gpl.example.org": answer }, [
        route("https://example.com/", A, redirect("https://gpl.example.org/x")),
        route("https://gpl.example.org/x", A, ok200()),
        route("https://gpl.example.org/x", C, ok200()),
      ]);
      expect(await fetchIn("https://example.com/", w)).toStrictEqual(fail("blocked_address"));
      expect(w.resolver.calls).toEqual(["example.com", "gpl.example.org"]);
      expect(requests(w.transport)).toEqual([["https://example.com/", A]]);
    });
  }
});

describe("R3.6: relative Locations", () => {
  it("R3.6: each relative Location is resolved against the URL of the request that got it", async () => {
    const w = world({ "example.com": [A], "gpl.example.org": [B] }, [
      route("https://example.com/a/b", A, redirect("next.html")),
      route("https://example.com/a/next.html", A, redirect("../up?x=1", 301)),
      route("https://example.com/up?x=1", A, redirect("?page=2", 303)),
      route("https://example.com/up?page=2", A, redirect("//gpl.example.org/x", 307)),
      route("https://gpl.example.org/x", B, ok200()),
    ]);
    const got = await fetchIn("https://example.com/a/b", w);
    expect(requests(w.transport).map(([u]) => u)).toEqual([
      "https://example.com/a/b",
      "https://example.com/a/next.html",
      "https://example.com/up?x=1",
      "https://example.com/up?page=2",
      "https://gpl.example.org/x",
    ]);
    expect(got.ok).toBe(true);
    if (got.ok) expect(got.record.finalUrl).toBe("https://gpl.example.org/x");
  });
});

describe("R3.7: the Redirect limit", () => {
  const steps = (n: number): string[] => Array.from({ length: n }, (_, i) => `https://example.com/s${i}`);

  it("R3.7: MAX_REDIRECTS Redirects are followed", async () => {
    const urls = steps(MAX_REDIRECTS + 1);
    const w = world(
      { "example.com": [A] },
      urls.map((u, i) => route(u, A, i < MAX_REDIRECTS ? redirect(urls[i + 1]!) : ok200())),
    );
    const got = await fetchIn(urls[0]!, w);
    expect(got.ok).toBe(true);
    expect(requests(w.transport).map(([u]) => u)).toEqual(urls);
  });

  it("R3.7: one Redirect more gives too_many_redirects with no connection to its Location", async () => {
    const urls = steps(MAX_REDIRECTS + 2);
    const w = world(
      { "example.com": [A] },
      urls.map((u, i) => route(u, A, i <= MAX_REDIRECTS ? redirect(urls[i + 1]!) : ok200())),
    );
    expect(await fetchIn(urls[0]!, w)).toStrictEqual(fail("too_many_redirects"));
    expect(requests(w.transport).map(([u]) => u)).toEqual(urls.slice(0, MAX_REDIRECTS + 1));
    expect(w.resolver.calls).toHaveLength(MAX_REDIRECTS + 1);
  });

  it("R3.7: a Redirect back to an earlier URL counts as a new Redirect", async () => {
    const w = world({ "example.com": [A] }, [
      route("https://example.com/a", A, redirect("/b")),
      route("https://example.com/b", A, redirect("/a", 301)),
    ]);
    expect(await fetchIn("https://example.com/a", w)).toStrictEqual(fail("too_many_redirects"));
    const urls = requests(w.transport).map(([u]) => u);
    expect(urls).toHaveLength(MAX_REDIRECTS + 1);
    expect(urls).toEqual(Array.from({ length: MAX_REDIRECTS + 1 }, (_, i) => (i % 2 === 0 ? "https://example.com/a" : "https://example.com/b")));
  });
});

describe("R3.8: only plain GET requests", () => {
  it("R3.8: every request in a Redirect chain is a GET with an empty header map and no body, and the first is for the Web_Address", async () => {
    const w = world({ "example.com": [A], "gpl.example.org": [B] }, [
      route("https://example.com/gpl?x=1", A, redirect("https://gpl.example.org/a")),
      route("https://gpl.example.org/a", B, redirect("/b", 308)),
      route("https://gpl.example.org/b", B, ok200()),
    ]);
    expect((await fetchIn("https://example.com/gpl?x=1", w)).ok).toBe(true);
    expect(w.transport.calls).toStrictEqual([
      { address: A, url: "https://example.com/gpl?x=1", method: "GET", headers: {}, body: null },
      { address: B, url: "https://gpl.example.org/a", method: "GET", headers: {}, body: null },
      { address: B, url: "https://gpl.example.org/b", method: "GET", headers: {}, body: null },
    ]);
  });
});

describe("R3.11: https to http", () => {
  it("R3.11: an https request redirected to an http URL on another host gives blocked_address, with no Resolver call or connection for it", async () => {
    const w = world({ "example.com": [A], "gpl.example.org": [B] }, [
      route("https://example.com/a", A, redirect("http://gpl.example.org/b")),
      route("http://gpl.example.org/b", B, ok200()),
    ]);
    expect(await fetchIn("https://example.com/a", w)).toStrictEqual(fail("blocked_address"));
    expect(w.resolver.calls).toEqual(["example.com"]);
    expect(requests(w.transport)).toEqual([["https://example.com/a", A]]);
  });

  it("R3.11: an https request redirected to the http form of the same URL gives blocked_address", async () => {
    const w = world({ "example.com": [A] }, [route("https://example.com/a", A, redirect("http://example.com/a", 301)), route("http://example.com/a", A, ok200())]);
    expect(await fetchIn("https://example.com/a", w)).toStrictEqual(fail("blocked_address"));
    expect(w.resolver.calls).toEqual(["example.com"]);
    expect(requests(w.transport)).toEqual([["https://example.com/a", A]]);
  });

  it("R3.11: an http request redirected to https is followed", async () => {
    const w = world({ "example.com": [A] }, [route("http://example.com/a", A, redirect("https://example.com/a", 301)), route("https://example.com/a", A, ok200())]);
    const got = await fetchIn("http://example.com/a", w);
    expect(got.ok).toBe(true);
    if (got.ok) expect(got.record.finalUrl).toBe("https://example.com/a");
  });
});

describe("R3.12: a Location with no host", () => {
  for (const location of ["http://", "https://", "http:///", "file:///etc/hosts"]) {
    it(`R3.12: the Location ${JSON.stringify(location)} gives fetch_failed, not bad_address, with no Resolver call or connection for it`, async () => {
      const w = world({ "example.com": [A] }, [route("https://example.com/a", A, redirect(location))]);
      expect(await fetchIn("https://example.com/a", w)).toStrictEqual(fail("fetch_failed"));
      expect(w.resolver.calls).toEqual(["example.com"]);
      expect(requests(w.transport)).toEqual([["https://example.com/a", A]]);
    });
  }
});

describe("R4.1: the deadline", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  /** Tracks whether a promise has settled, so a test can check it between timer steps. */
  function track<T>(p: Promise<T>): { done: boolean; value: T | undefined } {
    const s: { done: boolean; value: T | undefined } = { done: false, value: undefined };
    void p.then((v) => {
      s.done = true;
      s.value = v;
    });
    return s;
  }

  it("R4.1: the deadline fires at exactly FETCH_TIMEOUT_MS after the first Resolver call, across Redirects, and no connection opens after it", async () => {
    const { fetchWebAddress } = await loadFetch();
    vi.useFakeTimers();
    const resolver = new FakeResolver({ "example.com": [A], "gpl.example.org": [B] });
    const transport = new WatchingTransport(
      new FakeTransport([
        route("https://example.com/a", A, { status: 302, location: "https://gpl.example.org/b", delayMs: 4000 }),
        route("https://gpl.example.org/b", B, { status: 302, location: "https://example.com/c", delayMs: 4000 }),
        route("https://example.com/c", A, { ...ok200(), delayMs: 60_000 }),
        route("https://example.com/d", A, ok200()),
      ]),
    );
    const s = track(fetchWebAddress("https://example.com/a", { resolver, transport, clock: new FakeClock(NOW) }));
    await vi.advanceTimersByTimeAsync(FETCH_TIMEOUT_MS - 1);
    expect(s.done).toBe(false);
    expect(transport.inner.calls).toHaveLength(3);
    expect(transport.signals.some((g) => g.aborted)).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(s.done).toBe(true);
    expect(s.value).toStrictEqual(fail("fetch_timeout"));
    expect(transport.signals.every((g) => g.aborted)).toBe(true);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(transport.inner.calls).toHaveLength(3);
    expect(resolver.calls).toEqual(["example.com", "gpl.example.org", "example.com"]);
  });

  it("R4.1: a fetch whose Resolver calls, connections and Redirects end 1 ms before the deadline is accepted", async () => {
    const { fetchWebAddress } = await loadFetch();
    vi.useFakeTimers();
    const resolver = new FakeResolver({ "example.com": [A], "gpl.example.org": [B] });
    const transport = new FakeTransport([
      route("https://example.com/a", A, { status: 302, location: "https://gpl.example.org/b", delayMs: 3000 }),
      route("https://gpl.example.org/b", B, { status: 307, location: "/c", delayMs: 3000 }),
      route("https://gpl.example.org/c", B, { ...ok200(), delayMs: FETCH_TIMEOUT_MS - 6001 }),
    ]);
    const p = fetchWebAddress("https://example.com/a", { resolver, transport, clock: new FakeClock(NOW) });
    await vi.advanceTimersByTimeAsync(FETCH_TIMEOUT_MS - 1);
    const got = await p;
    expect(got.ok).toBe(true);
    if (got.ok) expect(got.record.finalUrl).toBe("https://gpl.example.org/c");
  });

  it("R4.1: a Resolver call still waiting at the deadline gets an aborted signal, and the result is fetch_timeout, not fetch_failed", async () => {
    const { fetchWebAddress } = await loadFetch();
    vi.useFakeTimers();
    const inner = new FakeResolver({ "example.com": [A], "gpl.example.org": [B] });
    const resolver = new SlowResolver(inner, 6000);
    const transport = new FakeTransport([
      route("https://example.com/a", A, redirect("https://gpl.example.org/b")),
      route("https://gpl.example.org/b", B, ok200()),
    ]);
    const s = track(fetchWebAddress("https://example.com/a", { resolver, transport, clock: new FakeClock(NOW) }));
    await vi.advanceTimersByTimeAsync(FETCH_TIMEOUT_MS - 1);
    expect(s.done).toBe(false);
    expect(resolver.signals).toHaveLength(2);
    expect(resolver.signals.some((g) => g.aborted)).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(s.done).toBe(true);
    expect(s.value).toStrictEqual(fail("fetch_timeout"));
    expect(resolver.signals.every((g) => g.aborted)).toBe(true);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(requests(transport)).toEqual([["https://example.com/a", A]]);
  });

  it("R4.1: when the first host is an IP literal, the deadline starts at the first connection", async () => {
    const { fetchWebAddress } = await loadFetch();
    vi.useFakeTimers();
    const resolver = new FakeResolver({});
    const transport = new FakeTransport([route(`https://${A}/gpl`, A, { ...ok200(), delayMs: 60_000 })]);
    const s = track(fetchWebAddress(`https://${A}/gpl`, { resolver, transport, clock: new FakeClock(NOW) }));
    await vi.advanceTimersByTimeAsync(FETCH_TIMEOUT_MS - 1);
    expect(s.done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(s.done).toBe(true);
    expect(s.value).toStrictEqual(fail("fetch_timeout"));
    expect(resolver.calls).toEqual([]);
    expect(requests(transport)).toEqual([[`https://${A}/gpl`, A]]);
  });
});

describe("R4.2: the body size cap", () => {
  const URL_A = "https://example.com/gpl";

  it("R4.2: a body of exactly MAX_FETCH_BYTES is accepted", async () => {
    const body = new Uint8Array(MAX_FETCH_BYTES);
    const w = world({ "example.com": [A] }, [route(URL_A, A, ok200("text/html", [body.subarray(0, 1000), body.subarray(1000)]))]);
    const got = await fetchIn(URL_A, w);
    expect(got.ok).toBe(true);
    if (got.ok) expect(got.record.byteCount).toBe(MAX_FETCH_BYTES);
  });

  it("R4.2: one byte more gives fetch_too_large, and reading stops at the chunk that passes the cap", async () => {
    const big = new Uint8Array(MAX_FETCH_BYTES);
    const fake = new FakeTransport([route(URL_A, A, ok200("text/html", [big, new Uint8Array(1), new Uint8Array(10), new Uint8Array(10)]))]);
    const transport = new WatchingTransport(fake);
    const got = await fetchIn(URL_A, { resolver: new FakeResolver({ "example.com": [A] }), transport, clock: new FakeClock(NOW) });
    expect(got).toStrictEqual(fail("fetch_too_large"));
    expect(transport.pulled).toBe(2);
    expect(fake.cancelled).toEqual([URL_A]);
  });
});

describe("R4.3: the content type", () => {
  const URL_A = "https://example.com/gpl";
  const acceptedTypes = [
    "text/html",
    "TEXT/HTML",
    "text/html; charset=utf-8",
    "text/html ; charset=utf-8",
    "Application/XHTML+XML;charset=UTF-8",
    "application/pdf",
    "application/pdf; name=gpl.pdf",
  ];
  for (const contentType of acceptedTypes) {
    it(`R4.3: ${JSON.stringify(contentType)} is accepted, and the record keeps it as declared`, async () => {
      const w = world({ "example.com": [A] }, [route(URL_A, A, ok200(contentType))]);
      const got = await fetchIn(URL_A, w);
      expect(got.ok).toBe(true);
      if (got.ok) expect(got.record.contentType).toBe(contentType);
    });
  }

  for (const contentType of ["text/plain", "text/htmlx", "application/json", "image/png", "application/octet-stream", "text/csv; charset=utf-8"]) {
    it(`R4.3: ${JSON.stringify(contentType)} gives unsupported_content_type`, async () => {
      const w = world({ "example.com": [A] }, [route(URL_A, A, ok200(contentType))]);
      expect(await fetchIn(URL_A, w)).toStrictEqual(fail("unsupported_content_type"));
    });
  }

  it("R4.3: the body is not sniffed: PDF bytes declared as text/plain give unsupported_content_type", async () => {
    const w = world({ "example.com": [A] }, [route(URL_A, A, ok200("text/plain", [encoder.encode("%PDF-1.7\n%fake\n")]))]);
    expect(await fetchIn(URL_A, w)).toStrictEqual(fail("unsupported_content_type"));
  });

  it("R4.3: the body is not sniffed: HTML bytes declared as application/pdf are accepted unchanged", async () => {
    const html = encoder.encode("<html><body>Casket $1,200.00</body></html>");
    const w = world({ "example.com": [A] }, [route(URL_A, A, ok200("application/pdf", [html]))]);
    const got = await fetchIn(URL_A, w);
    expect(got.ok).toBe(true);
    if (got.ok) {
      expect(Buffer.from(got.bytes).equals(Buffer.from(html))).toBe(true);
      expect(got.record.contentType).toBe("application/pdf");
    }
  });
});

describe("R4.4: fetch_failed", () => {
  const URL_A = "https://example.com/gpl";

  for (const status of [201, 204, 206, 304, 400, 403, 404, 410, 500, 503]) {
    it(`R4.4: a final status of ${status} gives fetch_failed`, async () => {
      const w = world({ "example.com": [A] }, [route(URL_A, A, { status, contentType: "text/html", chunks: [PAGE] })]);
      expect(await fetchIn(URL_A, w)).toStrictEqual(fail("fetch_failed"));
    });
  }

  for (const status of [301, 302, 303, 307, 308]) {
    it(`R4.4: a ${status} with no Location is a final response and gives fetch_failed`, async () => {
      const w = world({ "example.com": [A] }, [route(URL_A, A, { status, contentType: "text/html", chunks: [PAGE] })]);
      expect(await fetchIn(URL_A, w)).toStrictEqual(fail("fetch_failed"));
      expect(w.transport.calls).toHaveLength(1);
    });
  }

  it("R4.4: an empty answer from the Resolver gives fetch_failed with no connection", async () => {
    const w = world({ "example.com": [] }, [route(URL_A, A, ok200())]);
    expect(await fetchIn(URL_A, w)).toStrictEqual(fail("fetch_failed"));
    expect(w.transport.calls).toEqual([]);
  });

  it("R4.4: a failed lookup gives fetch_failed with no connection", async () => {
    const w = world({ "example.com": "fail" }, [route(URL_A, A, ok200())]);
    expect(await fetchIn(URL_A, w)).toStrictEqual(fail("fetch_failed"));
    expect(w.transport.calls).toEqual([]);
  });

  it("R4.4: a connection that fails gives fetch_failed", async () => {
    const w = world({ "example.com": [A] }, [route(URL_A, A, "fail")]);
    expect(await fetchIn(URL_A, w)).toStrictEqual(fail("fetch_failed"));
    expect(w.transport.calls).toHaveLength(1);
  });

  it("R4.4: a connection that fails after a Redirect gives fetch_failed", async () => {
    const w = world({ "example.com": [A], "gpl.example.org": [B] }, [route(URL_A, A, redirect("https://gpl.example.org/x")), route("https://gpl.example.org/x", B, "fail")]);
    expect(await fetchIn(URL_A, w)).toStrictEqual(fail("fetch_failed"));
    expect(w.transport.calls).toHaveLength(2);
  });
});

describe("R4.5: a missing content type", () => {
  const URL_A = "https://example.com/gpl";
  it("R4.5: a 200 with no content type gives unsupported_content_type", async () => {
    const w = world({ "example.com": [A] }, [route(URL_A, A, { status: 200, chunks: [PAGE] })]);
    expect(await fetchIn(URL_A, w)).toStrictEqual(fail("unsupported_content_type"));
  });
  it("R4.5: a 200 with an empty content type gives unsupported_content_type", async () => {
    const w = world({ "example.com": [A] }, [route(URL_A, A, ok200(""))]);
    expect(await fetchIn(URL_A, w)).toStrictEqual(fail("unsupported_content_type"));
  });
});

describe("R4.7: the Fetch_Record", () => {
  const sha256Hex = (chunks: readonly Uint8Array[]): string => {
    const h = createHash("sha256");
    for (const c of chunks) h.update(c);
    return h.digest("hex");
  };

  it("R4.7: each field: the final URL after every Redirect, the time the last byte was read, the declared content type, the byte count and the SHA-256", async () => {
    const T_BODY_END = NOW + 1234;
    const chunks = [encoder.encode("<p>Casket "), encoder.encode("$1,200.00"), encoder.encode("</p>")];
    const clock = new FakeClock(NOW);
    const fake = new FakeTransport([
      route("https://example.com/a", A, redirect("https://gpl.example.org/b")),
      route("https://gpl.example.org/b", B, redirect("/c", 301)),
      route("https://gpl.example.org/c", B, ok200("Text/HTML; Charset=UTF-8", chunks)),
    ]);
    // The clock moves when the last body byte has been read, so fetchedAt must be read after it.
    const transport = new WatchingTransport(fake, () => clock.set(T_BODY_END));
    const got = await fetchIn("https://example.com/a", { resolver: new FakeResolver({ "example.com": [A], "gpl.example.org": [B] }), transport, clock });
    expect(got.ok).toBe(true);
    if (!got.ok) return;
    expect(got.record).toStrictEqual({
      finalUrl: "https://gpl.example.org/c",
      fetchedAt: new Date(T_BODY_END).toISOString(),
      contentType: "Text/HTML; Charset=UTF-8",
      byteCount: 23,
      sha256: sha256Hex(chunks),
    });
    expect(got.record.fetchedAt.endsWith("Z")).toBe(true);
    expect(Buffer.from(got.bytes).equals(Buffer.concat(chunks))).toBe(true);
  });

  it("R4.7: the final URL is the parsed form of the Web_Address when there is no Redirect", async () => {
    const w = world({ "example.com": [A] }, [route("https://example.com/gpl", A, ok200())]);
    const got = await fetchIn("HTTPS://Example.COM/gpl", w);
    expect(w.resolver.calls).toEqual(["example.com"]);
    expect(got.ok).toBe(true);
    if (got.ok) expect(got.record.finalUrl).toBe("https://example.com/gpl");
  });

  it("R4.7: an empty body has byte count 0 and the SHA-256 of no bytes", async () => {
    const w = world({ "example.com": [A] }, [route("https://example.com/gpl", A, ok200("text/html", []))]);
    const got = await fetchIn("https://example.com/gpl", w);
    expect(got.ok).toBe(true);
    if (!got.ok) return;
    expect(got.bytes.length).toBe(0);
    expect(got.record.byteCount).toBe(0);
    expect(got.record.sha256).toBe(createHash("sha256").digest("hex"));
  });
});
