// FakeResolver (spec 02 design, "Fakes"; R14.4). Answers from a script and records every host.
import type { Resolver } from "../../src/intake/ports.ts";

/** Per host: a list of IPv4 or IPv6 addresses, possibly empty, or "fail". */
export type ResolverScript = Readonly<Record<string, readonly string[] | "fail">>;

export class FakeResolver implements Resolver {
  readonly #script: ReadonlyMap<string, readonly string[] | "fail">;
  /** Every host asked, in call order. */
  readonly calls: string[] = [];

  constructor(script: ResolverScript) {
    this.#script = new Map(Object.entries(script));
  }

  async resolve(host: string, signal: AbortSignal): Promise<{ readonly ok: true; readonly addresses: readonly string[] } | { readonly ok: false }> {
    this.calls.push(host);
    if (signal.aborted) return { ok: false };
    const answer = this.#script.get(host);
    // A host the script does not name fails, as a real lookup of an unknown name would.
    if (answer === undefined || answer === "fail") return { ok: false };
    return { ok: true, addresses: [...answer] };
  }
}
