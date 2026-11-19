// RecordingBody (spec 02 design, "Fakes"; supports R1.11, R1.12, P19).
// IntakeBody belongs in server/src/intake-server.ts, which does not exist yet. The minimal shape is
// written here, and task 34 aligns the 2.
import type { RawIntakeRequest } from "../../src/intake/ports.ts";

/** The request body, not yet read. */
export interface IntakeBody {
  read(): Promise<RawIntakeRequest>;
}

type Variant = "readable" | "throwing" | "rejecting";

/** An IntakeBody that holds a chosen request and counts its read calls. */
export class RecordingBody implements IntakeBody {
  readonly request: RawIntakeRequest;
  readonly #variant: Variant;
  readCalls = 0;

  private constructor(request: RawIntakeRequest, variant: Variant) {
    this.request = request;
    this.#variant = variant;
  }

  /** read() returns the held request. */
  static readable(request: RawIntakeRequest): RecordingBody {
    return new RecordingBody(request, "readable");
  }

  /** read() throws before it returns. */
  static throwing(request: RawIntakeRequest): RecordingBody {
    return new RecordingBody(request, "throwing");
  }

  /** read() returns a promise that rejects. */
  static rejecting(request: RawIntakeRequest): RecordingBody {
    return new RecordingBody(request, "rejecting");
  }

  // Not async, so the throwing variant throws before any promise exists.
  // Error messages name the variant only, never any part of the request (R13.2).
  read(): Promise<RawIntakeRequest> {
    this.readCalls += 1;
    if (this.#variant === "throwing") throw new Error("RecordingBody: the throwing variant failed to read the body.");
    if (this.#variant === "rejecting") return Promise.reject(new Error("RecordingBody: the rejecting variant failed to read the body."));
    return Promise.resolve(this.request);
  }
}
