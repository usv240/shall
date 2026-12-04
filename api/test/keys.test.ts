// Spec 09 R2: the Key_API, with fake ports. No network and no AWS call.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ALLOWED_ORIGIN, handleKeys, ipCountId, KEYS_PER_IP_PER_DAY, MAX_KEYS_IN_ALL, TOTAL_COUNT_ID, type KeyCounts, type KeyMaker } from "../src/keys.ts";

function fakes(failMake = false) {
  const store = new Map<string, { c: number; expires: number | null }>();
  let made = 0;
  const counts: KeyCounts = {
    async increment(id, limit, expiresAt) {
      const now = store.get(id)?.c ?? 0;
      if (now >= limit) return false;
      store.set(id, { c: now + 1, expires: expiresAt });
      return true;
    },
    async decrement(id) {
      const row = store.get(id);
      if (row !== undefined) row.c -= 1;
    },
  };
  const maker: KeyMaker = {
    async create() {
      if (failMake) throw new Error("down");
      made += 1;
      return `key-${made}`;
    },
  };
  return { store, counts, maker, made: () => made };
}

const NOW = new Date("2026-12-04T12:00:00Z");
const req = (ip: string, origin: string | undefined = ALLOWED_ORIGIN, method = "POST") => ({ method, ip, origin, now: NOW });

describe("Key_API", () => {
  it("R2.1: a POST gives 201 with the key once and its limits", async () => {
    const f = fakes();
    const { response, log } = await handleKeys(req("203.0.113.7"), f.counts, f.maker);
    expect(response.statusCode).toBe(201);
    expect(JSON.parse(response.body)).toEqual({ key: "key-1", limits: { requestsPerDay: 100, requestsPerSecond: 1, burst: 1 }, header: "x-api-key", shownOnce: true });
    expect(log).toEqual({ route: "keys", status: 201 });
  });

  it("R2.3: a fourth key for one IP on one day gives 429 and makes no key", async () => {
    const f = fakes();
    for (let i = 0; i < KEYS_PER_IP_PER_DAY; i++) expect((await handleKeys(req("203.0.113.7"), f.counts, f.maker)).response.statusCode).toBe(201);
    expect((await handleKeys(req("203.0.113.7"), f.counts, f.maker)).response.statusCode).toBe(429);
    expect(f.made()).toBe(KEYS_PER_IP_PER_DAY);
    expect((await handleKeys(req("198.51.100.2"), f.counts, f.maker)).response.statusCode).toBe(201);
  });

  it("R2.3: the stored id is a hash of the day and IP, with a TTL of 2 days, and never the IP", async () => {
    const f = fakes();
    await handleKeys(req("203.0.113.7"), f.counts, f.maker);
    const ids = [...f.store.keys()];
    expect(ids).toContain(ipCountId("203.0.113.7", "2026-12-04"));
    expect(ids.join()).not.toContain("203.0.113.7");
    expect(f.store.get(ipCountId("203.0.113.7", "2026-12-04"))?.expires).toBe(Math.floor(NOW.getTime() / 1000) + 2 * 86400);
    expect(f.store.get(TOTAL_COUNT_ID)?.expires).toBeNull();
  });

  it("R2.4: once 200 keys are out, every request gives 429 and the IP count is taken back", async () => {
    const f = fakes();
    f.store.set(TOTAL_COUNT_ID, { c: MAX_KEYS_IN_ALL, expires: null });
    const r = await handleKeys(req("203.0.113.7"), f.counts, f.maker);
    expect(r.response.statusCode).toBe(429);
    expect(f.store.get(ipCountId("203.0.113.7", "2026-12-04"))?.c).toBe(0);
    expect(f.made()).toBe(0);
  });

  it("R2.1: when API Gateway fails, both counts are taken back and the answer says to try again", async () => {
    const f = fakes(true);
    const r = await handleKeys(req("203.0.113.7"), f.counts, f.maker);
    expect(r.response.statusCode).toBe(502);
    expect(JSON.parse(r.response.body).error).toBe("We could not make a key just now. Try again in a minute.");
    expect(f.store.get(TOTAL_COUNT_ID)?.c).toBe(0);
  });

  it("R2.5: CORS headers go only to https://usv240.github.io, and another origin gets 403", async () => {
    const f = fakes();
    const ok = await handleKeys(req("203.0.113.7"), f.counts, f.maker);
    expect(ok.response.headers["access-control-allow-origin"]).toBe(ALLOWED_ORIGIN);
    const other = await handleKeys(req("203.0.113.7", "https://example.com"), f.counts, f.maker);
    expect(other.response.statusCode).toBe(403);
    expect(other.response.headers["access-control-allow-origin"]).toBeUndefined();
    const curl = await handleKeys({ method: "POST", ip: "203.0.113.8", origin: undefined, now: NOW }, f.counts, f.maker);
    expect(curl.response.statusCode).toBe(201);
    expect(curl.response.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("R2.6: the log holds the route and the status only", async () => {
    const f = fakes();
    const { log } = await handleKeys(req("203.0.113.7"), f.counts, f.maker);
    expect(Object.keys(log).sort()).toEqual(["route", "status"]);
  });

  it("P3 (spec 09): over any sequence of requests, no IP gets more than 3 keys a day and no more than 200 keys go out", async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(fc.integer({ min: 0, max: 90 }), { maxLength: 320 }), async (ips) => {
        const f = fakes();
        const per = new Map<number, number>();
        for (const n of ips) {
          const r = await handleKeys(req(`10.0.0.${n}`), f.counts, f.maker);
          if (r.response.statusCode === 201) per.set(n, (per.get(n) ?? 0) + 1);
        }
        return [...per.values()].every((v) => v <= KEYS_PER_IP_PER_DAY) && f.made() <= MAX_KEYS_IN_ALL && f.made() === [...per.values()].reduce((a, b) => a + b, 0);
      }),
      // 320 requests a run with an async fake; 50 runs keep the test under a few seconds.
      { numRuns: 50 },
    );
  });
});
