// FakeExtractor (spec 02 design, "Fakes"; R14.3). Builds one record_fields call from a plan per
// declared Field, so a test can mark any set of Fields unsure. It never calls a model.
import type { AwsErrorName } from "../../src/intake/log.ts";
import type { Extractor, ExtractorInput, ExtractorResult, ModelId, ModelOutput } from "../../src/intake/ports.ts";
import { waitOrAbort } from "./clock.ts";

/** The tool name of the fixed output format (design, "Field_Resolver"). model-format.ts is not written yet. */
const TOOL_NAME = "record_fields";

/** What the fake claims for one declared Field. */
export type FieldPlan =
  | { readonly kind: "found"; readonly value: unknown; readonly quote: string }
  | { readonly kind: "absent" }
  | { readonly kind: "unsure" }
  /** No claim for the Field. */
  | { readonly kind: "missing" }
  /** The claims of `of`, given twice. */
  | { readonly kind: "duplicate"; readonly of: FieldPlan };

export interface FakeExtractorOptions {
  /** Plans by Field id. A declared Field with no plan gets `defaultField`. */
  readonly fields?: Readonly<Record<string, FieldPlan>>;
  /** Defaults to unsure. */
  readonly defaultField?: FieldPlan;
  /** Raw claims added after the planned ones, as given: undeclared Fields, no field name, and so on. */
  readonly extraClaims?: readonly unknown[];
  /** Replaces the whole output with one that breaks the fixed output format. */
  readonly output?: "unparseable" | "no_tool_call" | "many_tool_calls";
  /** Returns this failure in place of an output. */
  readonly fail?: { readonly failure: "error" | "throttled" | "timeout" | "not_configured"; readonly awsCode?: AwsErrorName };
  /** Defaults to a fixed fake ID. null stands for an Extractor that is not configured. */
  readonly modelId?: ModelId | null;
  /** Time before the result comes back, under setTimeout. */
  readonly delayMs?: number;
}

const UNSURE: FieldPlan = { kind: "unsure" };

function claimsFor(field: string, plan: FieldPlan): unknown[] {
  switch (plan.kind) {
    case "found":
      return [{ field, status: "found", value: plan.value, quote: plan.quote }];
    case "absent":
      return [{ field, status: "absent" }];
    case "unsure":
      return [{ field, status: "unsure" }];
    case "missing":
      return [];
    case "duplicate": {
      const once = claimsFor(field, plan.of);
      return [...once, ...once];
    }
  }
}

export class FakeExtractor implements Extractor {
  readonly modelId: ModelId | null;
  readonly #options: FakeExtractorOptions;
  /** Each call's text and Field declarations. */
  readonly calls: ExtractorInput[] = [];

  constructor(options: FakeExtractorOptions) {
    this.#options = options;
    this.modelId = options.modelId === undefined ? ("us.fake-model" as ModelId) : options.modelId;
  }

  async extract(input: ExtractorInput, signal: AbortSignal): Promise<ExtractorResult> {
    this.calls.push({ text: input.text, fields: input.fields });
    const o = this.#options;
    // An abort gives the port's own timeout failure, as the real Extractor does.
    if (await waitOrAbort(o.delayMs, signal)) return { ok: false, failure: "timeout" };
    if (o.fail !== undefined) {
      return o.fail.awsCode === undefined
        ? { ok: false, failure: o.fail.failure }
        : { ok: false, failure: o.fail.failure, awsCode: o.fail.awsCode };
    }
    return { ok: true, output: this.#output(input) };
  }

  #output(input: ExtractorInput): ModelOutput {
    const o = this.#options;
    const claims: unknown[] = [];
    for (const f of input.fields) {
      const id = f.id as string;
      const plan = (o.fields !== undefined && Object.hasOwn(o.fields, id) ? o.fields[id] : undefined) ?? o.defaultField ?? UNSURE;
      claims.push(...claimsFor(id, plan));
    }
    claims.push(...(o.extraClaims ?? []));
    switch (o.output) {
      case "unparseable":
        // One record_fields call whose claims is not an array, so R10.2 makes every Field unsure.
        return { toolCalls: [{ name: TOOL_NAME, input: { claims: "not a list" } }] };
      case "no_tool_call":
        return { toolCalls: [] };
      case "many_tool_calls":
        return { toolCalls: [{ name: TOOL_NAME, input: { claims } }, { name: TOOL_NAME, input: { claims } }] };
      default:
        return { toolCalls: [{ name: TOOL_NAME, input: { claims } }] };
    }
  }
}
