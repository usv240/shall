// FakeClock and the shared delay helper for the fakes (spec 02 design, "Testing Strategy", "Fakes").
import type { Clock } from "../../src/intake/ports.ts";

/** A Clock with a fixed now(), which a test may set. Records each call. */
export class FakeClock implements Clock {
  #now: number;
  calls = 0;

  constructor(now: number) {
    this.#now = now;
  }

  now(): number {
    this.calls += 1;
    return this.#now;
  }

  set(now: number): void {
    this.#now = now;
  }
}

/**
 * Waits `ms` with setTimeout, so Vitest fake timers control it, or ends early when `signal` aborts.
 * Resolves to true when the signal aborted, and to false when the time ran out. A signal that is
 * already aborted gives true at once. With no delay it uses no timer.
 */
export function waitOrAbort(ms: number | undefined, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(true);
  if (ms === undefined || ms <= 0) return Promise.resolve(false);
  return new Promise((resolve) => {
    const onAbort = (): void => {
      clearTimeout(timer);
      resolve(true);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve(false);
    }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}
