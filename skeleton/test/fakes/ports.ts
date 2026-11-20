// A full set of fake IntakePorts for tests that run intakeDocument (spec 02 design, "Fakes").
// Every fake records its calls. Each port fake is built with a script that names nothing, so any
// call it gets fails the way the real port would fail, and the test sees the call in its list.
import type { IntakeEvent, IntakeLogger } from "../../src/intake/log.ts";
import type { IntakeErrorCode, IntakePorts } from "../../src/intake/ports.ts";
import { FakeClock } from "./clock.ts";
import { FakeExtractor } from "./extractor.ts";
import { FakeOcrService } from "./ocr.ts";
import { FakePageSplitter, FakePdfReader } from "./pdf.ts";
import { FakeResolver } from "./resolver.ts";
import { FakeTransport } from "./transport.ts";

/** An IntakeLogger that keeps every event in call order. */
export class RecordingLogger implements IntakeLogger {
  readonly events: IntakeEvent[] = [];

  log(event: IntakeEvent): void {
    this.events.push(event);
  }
}

export interface FakeSet {
  readonly resolver: FakeResolver;
  readonly transport: FakeTransport;
  readonly pdfReader: FakePdfReader;
  readonly pageSplitter: FakePageSplitter;
  readonly ocr: FakeOcrService;
  readonly extractor: FakeExtractor;
  readonly logger: RecordingLogger;
  readonly clock: FakeClock;
}

/** A new set of fakes, and the IntakePorts made from them. */
export function makeFakePorts(): { readonly fakes: FakeSet; readonly ports: IntakePorts } {
  const fakes: FakeSet = {
    resolver: new FakeResolver({}),
    transport: new FakeTransport([]),
    pdfReader: new FakePdfReader({ ok: false, failure: "unreadable" }),
    pageSplitter: new FakePageSplitter({ kind: "fail" }),
    ocr: new FakeOcrService([]),
    extractor: new FakeExtractor({}),
    logger: new RecordingLogger(),
    clock: new FakeClock(0),
  };
  return { fakes, ports: fakes };
}

/**
 * The number of calls each port fake recorded, for the 6 ports that read or send document data:
 * Resolver, transport, PDF reader, page splitter, OCR_Service and Extractor.
 * The logger and the clock are left out. See refusalLogOk.
 */
export function portCalls(fakes: FakeSet): Readonly<Record<string, number>> {
  return {
    resolver: fakes.resolver.calls.length,
    transport: fakes.transport.calls.length,
    pdfReader: fakes.pdfReader.calls.length,
    pageSplitter: fakes.pageSplitter.calls.length,
    ocr: fakes.ocr.calls.length,
    extractor: fakes.extractor.calls.length,
  };
}

export const NO_PORT_CALLS: Readonly<Record<string, number>> = {
  resolver: 0,
  transport: 0,
  pdfReader: 0,
  pageSplitter: 0,
  ocr: 0,
  extractor: 0,
};

/**
 * The logger rule for a refused request. R1.9 forbids calls to the Resolver, Web_Fetcher,
 * OCR_Service and Extractor, and does not name the logger. The design's log events include
 * "intake_refused", which carries only a code, a time and counts (R13.1, R13.2). So the logger
 * may record nothing, or only "intake_refused" events with the code that was returned. The clock
 * may be read, because each event holds a time in ms.
 */
export function refusalLogOk(fakes: FakeSet, code: IntakeErrorCode): boolean {
  return fakes.logger.events.every((e) => e.name === "intake_refused" && e.code === code);
}
