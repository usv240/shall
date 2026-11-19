// Fixture for skeleton/test/repo/live-gate.test.ts (R14.5). It is not a test of its own: its name
// does not end in ".test.ts", so the main run never collects it. live-gate.test.ts runs it in a
// child Vitest process through vitest.live-gate.config.ts and reads the JSON report.
//
// Each test probes the guard with a fetch whose signal is already aborted. The real fetch rejects
// with AbortError before it opens any socket, and the guarded fetch throws NetworkBlockedError.
// So the probe never reaches the network, whether the guard is on or off.
import { expect, it } from "vitest";

async function probeErrorName(): Promise<string> {
  try {
    await globalThis.fetch("http://192.0.2.1:9/", { signal: AbortSignal.abort() });
  } catch (e) {
    return (e as Error).name;
  }
  return "no error";
}

it("live: R14.5 fixture: the guard is lifted while this test runs", async () => {
  expect(await probeErrorName()).toBe("AbortError");
});

it("R14.5 fixture: the guard is back in the test after a live: test", async () => {
  expect(await probeErrorName()).toBe("NetworkBlockedError");
});
