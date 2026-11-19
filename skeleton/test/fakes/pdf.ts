// FakePdfReader and FakePageSplitter (spec 02 design, "Fakes"). Scripted results, recorded calls.
import type { PageSplitter, PdfReader } from "../../src/intake/ports.ts";

export type PdfReadScript =
  | { readonly ok: false; readonly failure: "protected" | "unreadable" }
  | { readonly ok: true; readonly pageCount: number; readonly pageTexts: readonly string[] };

type ReadResult = Awaited<ReturnType<PdfReader["read"]>>;

export class FakePdfReader implements PdfReader {
  readonly #script: PdfReadScript;
  readonly calls: { readonly bytes: Uint8Array; readonly maxPages: number }[] = [];

  constructor(script: PdfReadScript) {
    this.#script = script;
  }

  async read(bytes: Uint8Array, maxPages: number): Promise<ReadResult> {
    this.calls.push({ bytes, maxPages });
    const s = this.#script;
    if (!s.ok) return { ok: false, failure: s.failure };
    // Above maxPages the reader reads no page, as the PdfReader port says (R6.9).
    return { ok: true, pageCount: s.pageCount, pageTexts: s.pageCount > maxPages ? null : s.pageTexts };
  }
}

export type SplitScript =
  | { readonly kind: "pages"; readonly pages: readonly Uint8Array[] }
  | { readonly kind: "fail" }
  | { readonly kind: "throw" };

export class FakePageSplitter implements PageSplitter {
  readonly #script: SplitScript;
  readonly calls: Uint8Array[] = [];

  constructor(script: SplitScript) {
    this.#script = script;
  }

  async split(bytes: Uint8Array): Promise<{ readonly ok: true; readonly pages: readonly Uint8Array[] } | { readonly ok: false }> {
    this.calls.push(bytes);
    const s = this.#script;
    if (s.kind === "throw") throw new Error("FakePageSplitter: scripted throw");
    if (s.kind === "fail") return { ok: false };
    return { ok: true, pages: s.pages };
  }
}
