// FakeOcrService (spec 02 design, "Fakes"; R14.8). One scripted result per Page_Image, in call order.
import type { AwsErrorName } from "../../src/intake/log.ts";
import type { OcrService, PageImage, RawOcrWord } from "../../src/intake/ports.ts";
import { waitOrAbort } from "./clock.ts";

/** One page's result. Words may hold any values, including ones R8.6 refuses. */
export type OcrPageScript =
  | { readonly result: "words"; readonly words: readonly RawOcrWord[]; readonly delayMs?: number }
  | { readonly result: "throttled"; readonly awsCode?: AwsErrorName; readonly delayMs?: number }
  | { readonly result: "error"; readonly awsCode?: AwsErrorName; readonly delayMs?: number }
  | { readonly result: "not_configured" };

type ReadResult = Awaited<ReturnType<OcrService["read"]>>;

export class FakeOcrService implements OcrService {
  readonly #script: readonly OcrPageScript[];
  /** Each Page_Image, in call order. */
  readonly calls: PageImage[] = [];

  constructor(script: readonly OcrPageScript[]) {
    this.#script = script;
  }

  async read(page: PageImage, signal: AbortSignal): Promise<ReadResult> {
    const step = this.#script[this.calls.length];
    this.calls.push(page);
    // A call past the end of the script is an error, so a test that sends too many pages sees it.
    if (step === undefined) return { ok: false, failure: "error" };
    if (step.result === "not_configured") return { ok: false, failure: "not_configured" };
    // An abort gives the port's own failure, as the real OcrService does when the caller times out.
    if (await waitOrAbort(step.delayMs, signal)) return { ok: false, failure: "error" };
    if (step.result === "words") return { ok: true, words: step.words };
    return step.awsCode === undefined
      ? { ok: false, failure: step.result }
      : { ok: false, failure: step.result, awsCode: step.awsCode };
  }
}
