// Example tests for the Intake_Error codes and Error_Messages of spec 02-intake-and-extraction
// (Requirement 12, D61, D64; design.md, "Error messages"; tasks.md sub-task 6.1).
//
// Every Error_Message text, the retryable list and the code lists are read from requirements.md, so
// no message text is retyped here. The IntakeErrorCode union is read from the source text of ports.ts.
//
// Mapping:
// | Requirement | Tests |
// |---|---|
// | R12.1 | "R12.1: MESSAGES ...", "R12.1: <code> gives ...", "R12.1 (D61): ...", "R12.1 (D64): ..." |
// | R12.2 | "R12.2: <code> ...", "R12.2: RETRYABLE ...", "R12.2 (D64): ...", "R12.2 (D44): ..." |
// | R12.3 | "R12.3: ..." |
// | R12.4 | "R12.4: ..." |
// | R12.5 | "R12.5: ..." (task 38 checks that each code is returned by at least one path test) |
// | R12.6 | spec 04 and 05 screens; the retry is a new Intake_Request (task 38) |

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as limits from "../../src/intake/limits.ts";
import type { IntakeErrorCode, LimitKey } from "../../src/intake/ports.ts";
import { MESSAGES, RETRYABLE, formatCount, formatMb, intakeError } from "../../src/intake/intake-errors.ts";

const REPO = fileURLToPath(new URL("../../../", import.meta.url));
const read = (rel: string) => readFileSync(`${REPO}${rel}`, "utf8");
const REQUIREMENTS = read(".kiro/specs/02-intake-and-extraction/requirements.md");
const PORTS = read("skeleton/src/intake/ports.ts");

const section = (from: string, to: string) => REQUIREMENTS.slice(REQUIREMENTS.indexOf(from), REQUIREMENTS.indexOf(to));
const R12 = section("### Requirement 12", "### Requirement 13");
const R1_TO_R11 = section("### Requirement 1:", "### Requirement 12");

interface Row {
  readonly code: IntakeErrorCode;
  readonly text: string;
  /** The constants named in the third column, in order. Empty for "none". */
  readonly keys: readonly LimitKey[];
}

const rows: readonly Row[] = [...R12.matchAll(/^\s*\| `([a-z_]+)` \| (.+?) \| (.+?) \|\s*$/gm)].map((m) => ({
  code: m[1] as IntakeErrorCode,
  text: m[2]!,
  keys: [...m[3]!.matchAll(/`([A-Z_]+)`/g)].map((k) => k[1] as LimitKey),
}));
const rowOf = (code: string): Row => {
  const row = rows.find((r) => r.code === code);
  if (!row) throw new Error(`no R12.1 row for ${code}`);
  return row;
};
const tableCodes = rows.map((r) => r.code);

/** The retryable codes, read from the R12.2 sentence up to "and SHALL mark". */
const retryableFromFile: readonly string[] = (() => {
  const line = R12.split(/\r?\n/).find((l) => l.startsWith("2. THE Intake_Service SHALL mark an Intake_Error as retryable"));
  if (!line) throw new Error("R12.2 not found");
  return [...line.slice(0, line.indexOf("and SHALL mark")).matchAll(/`([a-z_]+)`/g)].map((m) => m[1]!);
})();

/** What each named constant fills in for <limit> under R12.4. These are limit values, not message text. */
const FILLS: Readonly<Record<LimitKey, string>> = {
  MAX_DOCUMENT_CHARS: "200,000",
  MAX_PDF_BYTES: "4",
  MAX_IMAGE_BYTES: "4",
  MAX_PDF_PAGES: "50",
  MAX_OCR_PAGES: "10",
  MAX_FETCH_BYTES: "5",
};

const filled = (row: Row, key: LimitKey) => row.text.replace("<limit>", FILLS[key]);

/** Builds the Intake_Error for a row, naming the first constant of its third column when it has one. */
const errorFor = (row: Row) => (row.keys.length === 0 ? intakeError(row.code) : intakeError(row.code, row.keys[0]));

describe("R12.1: the Error_Message table", () => {
  it("R12.1: the table in requirements.md has 24 rows", () => {
    expect(rows.length).toBe(24);
  });

  it("R12.1: MESSAGES equals the R12.1 table, with <limit> kept as the placeholder", () => {
    expect(MESSAGES).toEqual(Object.fromEntries(rows.map((r) => [r.code, r.text])));
  });

  it("R12.1: the constants named in the third column are exactly the ones R12.4 fills", () => {
    expect([...new Set(rows.flatMap((r) => r.keys))].sort()).toEqual(Object.keys(FILLS).sort());
  });

  it("R12.1: the filled limit values come from the named constants", () => {
    expect(formatCount(limits.MAX_DOCUMENT_CHARS)).toBe(FILLS.MAX_DOCUMENT_CHARS);
    expect(formatMb(limits.MAX_PDF_BYTES)).toBe(FILLS.MAX_PDF_BYTES);
    expect(formatMb(limits.MAX_IMAGE_BYTES)).toBe(FILLS.MAX_IMAGE_BYTES);
    expect(formatCount(limits.MAX_PDF_PAGES)).toBe(FILLS.MAX_PDF_PAGES);
    expect(formatCount(limits.MAX_OCR_PAGES)).toBe(FILLS.MAX_OCR_PAGES);
    expect(formatMb(limits.MAX_FETCH_BYTES)).toBe(FILLS.MAX_FETCH_BYTES);
  });

  it.each(rows.filter((r) => r.keys.length === 0))("R12.1: $code gives exactly its table text", (row) => {
    expect(intakeError(row.code).message).toBe(row.text);
  });

  it.each(rows.flatMap((r) => r.keys.map((key) => ({ code: r.code, key }))))(
    "R12.1: $code with $key gives its table text with <limit> filled",
    ({ code, key }) => {
      expect(intakeError(code, key).message).toBe(filled(rowOf(code), key));
    },
  );

  it("R12.1: each filled message reads the limit with its unit, such as 200,000 characters and 4 MB", () => {
    expect(intakeError("document_too_long", "MAX_DOCUMENT_CHARS").message).toContain("200,000 characters");
    expect(intakeError("file_too_large", "MAX_PDF_BYTES").message).toContain("4 MB");
    expect(intakeError("file_too_large", "MAX_IMAGE_BYTES").message).toContain("4 MB");
    expect(intakeError("too_many_pages", "MAX_PDF_PAGES").message).toContain("50 pages");
    expect(intakeError("too_many_pages", "MAX_OCR_PAGES").message).toContain("10 pages");
    expect(intakeError("fetch_too_large", "MAX_FETCH_BYTES").message).toContain("5 MB");
  });

  it("R12.1: document_too_long and fetch_too_large use their one constant when no limit is named", () => {
    expect(intakeError("document_too_long").message).toBe(filled(rowOf("document_too_long"), "MAX_DOCUMENT_CHARS"));
    expect(intakeError("fetch_too_large").message).toBe(filled(rowOf("fetch_too_large"), "MAX_FETCH_BYTES"));
  });

  it("R12.1 (D61): service_not_configured gives exactly its table text and names no setting, Region or model", () => {
    const row = rowOf("service_not_configured");
    expect(MESSAGES.service_not_configured).toBe(row.text);
    const message = intakeError("service_not_configured").message;
    expect(message).toBe(row.text);
    for (const name of ["SHALL_", "Bedrock", "Textract", "Region", "region", "us-east-1", "us.", "model", "Haiku", "tool"]) {
      expect(message.includes(name), name).toBe(false);
    }
  });

  it("R12.1 (D64): unreadable_request gives exactly its table text and names no file", () => {
    const row = rowOf("unreadable_request");
    expect(MESSAGES.unreadable_request).toBe(row.text);
    const message = intakeError("unreadable_request").message;
    expect(message).toBe(row.text);
    expect(/file/i.test(message)).toBe(false);
  });

  it("R12.1 (D64): the unreadable_file text is unchanged and differs from unreadable_request", () => {
    const row = rowOf("unreadable_file");
    expect(MESSAGES.unreadable_file).toBe(row.text);
    expect(intakeError("unreadable_file").message).toBe(row.text);
    expect(row.text).not.toBe(rowOf("unreadable_request").text);
  });
});

describe("R12.2: which Intake_Errors are retryable", () => {
  const EXPECTED_RETRYABLE = ["fetch_timeout", "service_busy", "ocr_failed", "extraction_failed", "unreadable_request"];

  it("R12.2: the R12.2 sentence in requirements.md names exactly the 5 retryable codes", () => {
    expect([...retryableFromFile].sort()).toEqual([...EXPECTED_RETRYABLE].sort());
  });

  it("R12.2: RETRYABLE holds exactly fetch_timeout, service_busy, ocr_failed, extraction_failed and unreadable_request", () => {
    expect([...RETRYABLE].sort()).toEqual([...EXPECTED_RETRYABLE].sort());
  });

  it.each(rows)("R12.2: $code carries its code and the retryable mark of R12.2", (row) => {
    const error = errorFor(row);
    expect(error.code).toBe(row.code);
    expect(error.retryable).toBe(EXPECTED_RETRYABLE.includes(row.code));
  });

  it("R12.2 (D64): unreadable_request is retryable", () => {
    expect(intakeError("unreadable_request").retryable).toBe(true);
  });

  it("R12.2 (D44): service_not_configured is not retryable", () => {
    expect(intakeError("service_not_configured").retryable).toBe(false);
    expect(RETRYABLE.has("service_not_configured")).toBe(false);
  });
});

describe("R12.3: messages hold only fixed text and the named constant", () => {
  it.each(rows)("R12.3: the $code Intake_Error has only code, message and retryable", (row) => {
    expect(Object.keys(errorFor(row)).sort()).toEqual(["code", "message", "retryable"]);
  });

  it.each(rows)("R12.3: the $code message is its table text with at most the constant filled in", (row) => {
    const message = errorFor(row).message;
    const allowed = row.keys.length === 0 ? [row.text] : row.keys.map((k) => filled(row, k));
    expect(allowed).toContain(message);
  });

  it("R12.3: intakeError takes a code and at most one limit name, and no free text", () => {
    expect(intakeError.length).toBeLessThanOrEqual(2);
    // Type check only, run by `npm run typecheck`: a free text argument is not a LimitKey.
    const typeOnly = () => {
      // @ts-expect-error free text is not a LimitKey
      intakeError("bad_address", "text from the request");
    };
    expect(typeof typeOnly).toBe("function");
  });
});

describe("R12.4: how <limit> is written", () => {
  it("R12.4: formatCount writes digits with a comma between groups of 3", () => {
    expect(formatCount(200_000)).toBe("200,000");
    expect(formatCount(50)).toBe("50");
    expect(formatCount(10)).toBe("10");
    expect(formatCount(999)).toBe("999");
    expect(formatCount(1_000)).toBe("1,000");
    expect(formatCount(1_234_567)).toBe("1,234,567");
  });

  it("R12.4: formatMb writes 1,048,576 bytes as 1", () => {
    expect(formatMb(1_048_576)).toBe("1");
  });

  it("R12.4: formatMb writes 1,572,864 bytes as 1.5", () => {
    expect(formatMb(1_572_864)).toBe("1.5");
  });

  it("R12.4: formatMb rounds 1,153,434 bytes down to 1.1", () => {
    expect(formatMb(1_153_434)).toBe("1.1");
  });

  it("R12.4: formatMb writes the 4 MB and 5 MB constants as whole numbers", () => {
    expect(formatMb(4_194_304)).toBe("4");
    expect(formatMb(5_242_880)).toBe("5");
  });
});

describe("R12.5: exactly 24 codes", () => {
  /** The members of the IntakeErrorCode union, read from the source text of ports.ts. */
  const unionCodes: readonly string[] = (() => {
    const start = PORTS.indexOf("export type IntakeErrorCode =");
    if (start < 0) throw new Error("IntakeErrorCode not found in ports.ts");
    const body = PORTS.slice(start, PORTS.indexOf(";", start));
    return [...body.matchAll(/"([a-z_]+)"/g)].map((m) => m[1]!);
  })();

  it("R12.5: the IntakeErrorCode union in ports.ts holds exactly 24 codes, each once", () => {
    expect(unionCodes.length).toBe(24);
    expect(new Set(unionCodes).size).toBe(24);
  });

  it("R12.5: the R12.1 table holds exactly 24 codes, each once, unreadable_request included", () => {
    expect(tableCodes.length).toBe(24);
    expect(new Set(tableCodes).size).toBe(24);
    expect(tableCodes).toContain("unreadable_request");
  });

  it("R12.5: the union and the table hold the same codes", () => {
    expect([...unionCodes].sort()).toEqual([...tableCodes].sort());
  });

  it("R12.5: the codes MESSAGES holds are exactly the table's codes", () => {
    expect(Object.keys(MESSAGES).sort()).toEqual([...tableCodes].sort());
  });

  it("R12.5: the codes named in Requirements 1 to 11 are exactly the table's codes", () => {
    const named = new Set([...R1_TO_R11.matchAll(/Intake_Error `([a-z_]+)`/g)].map((m) => m[1]!));
    expect([...named].sort()).toEqual([...tableCodes].sort());
  });
});
