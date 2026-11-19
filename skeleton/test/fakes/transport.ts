// FakeTransport (spec 02 design, "Fakes"; R14.4). Answers per URL and address from a script,
// records every request and every cancel, and opens no connection.
import type { CheckedAddress, FetchTransport, TransportResponse } from "../../src/intake/ports.ts";
import { waitOrAbort } from "./clock.ts";

export interface ResponseScript {
  readonly status: number;
  readonly location?: string;
  readonly contentType?: string;
  /** Body chunks after content decoding. None means an empty body. */
  readonly chunks?: readonly Uint8Array[];
  /** Time before the response comes back, under setTimeout. */
  readonly delayMs?: number;
}

export interface TransportRoute {
  /** Compared with URL.href. */
  readonly url: string;
  readonly address: string;
  readonly response: ResponseScript | "fail";
}

/** What the fake saw of one request. The port carries no headers and no body. */
export interface TransportCall {
  readonly address: string;
  readonly url: string;
  readonly method: "GET";
  readonly headers: Readonly<Record<string, string>>;
  readonly body: null;
}

type GetResult = { readonly ok: true; readonly response: TransportResponse } | { readonly ok: false };

export class FakeTransport implements FetchTransport {
  readonly #routes: readonly TransportRoute[];
  readonly calls: TransportCall[] = [];
  /** The URL of each response whose cancel() was called, in call order. */
  readonly cancelled: string[] = [];

  constructor(routes: readonly TransportRoute[]) {
    this.#routes = routes;
  }

  async get(url: URL, address: CheckedAddress, signal: AbortSignal): Promise<GetResult> {
    const href = url.href;
    this.calls.push({ address, url: href, method: "GET", headers: {}, body: null });
    const route = this.#routes.find((r) => r.url === href && r.address === address);
    // A request the script does not name fails, as a refused connection would.
    if (route === undefined || route.response === "fail") return { ok: false };
    const script = route.response;
    if (await waitOrAbort(script.delayMs, signal)) return { ok: false };
    return { ok: true, response: this.#response(href, script) };
  }

  #response(href: string, script: ResponseScript): TransportResponse {
    const chunks = script.chunks ?? [];
    let stopped = false;
    const cancelled = this.cancelled;
    return {
      status: script.status,
      location: script.location ?? null,
      contentType: script.contentType ?? null,
      body: {
        async *[Symbol.asyncIterator]() {
          for (const chunk of chunks) {
            if (stopped) return;
            yield chunk;
          }
        },
      },
      cancel() {
        stopped = true;
        cancelled.push(href);
      },
    };
  }
}
