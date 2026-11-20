// Fixture record checker (spec 02, task 4.2). A test helper, not production code.
//
// R14.6: every fixture folder holds a source.json with a source URL, a retrieval date and a
// "changed" flag. R14.7: a text fixture holds no email address, phone number or street address,
// and "changed": true comes with a change note.
//
// A failure names a code, a folder and, for the text scan, a file. It never holds fixture text
// or a value from source.json, so a failing run cannot copy personal data into the test output.
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { memoryRepoReader, nodeRepoReader } from "../../repo-check/repo-reader.ts";
import type { RepoReader } from "../../repo-check/types.ts";

/** The 2 folders whose direct subfolders are fixtures. Spec 01's packs and live-gate folders sit elsewhere. */
export const FIXTURE_ROOTS: readonly string[] = ["skeleton/test/fixtures/intake", "server/test/fixtures"];

/** The record file inside each fixture folder. */
export const SOURCE_RECORD = "source.json";

/**
 * Files scanned for personal data, by extension, in lower case. These are the formats a fixture
 * holds as plain text: web pages, job-board API answers, pasted text and notes. PDFs and photos
 * are binary and are not scanned (see "Known limits" below). source.json is the record itself and
 * is not scanned either.
 */
export const TEXT_EXTENSIONS: readonly string[] = [".txt", ".html", ".htm", ".xhtml", ".xml", ".json", ".md", ".csv"];

export type FixtureFailureCode =
  | "source_record_missing"
  | "source_record_malformed"
  | "source_url_missing"
  | "source_url_malformed"
  | "retrieved_missing"
  | "retrieved_malformed"
  | "retrieved_after_today"
  | "changed_missing"
  | "change_note_missing"
  | "email_address"
  | "phone_number"
  | "street_address";

/** Names a code, a folder and, for the text scan, a file. Never fixture text or record values. */
export interface FixtureFailure {
  readonly code: FixtureFailureCode;
  /** Repo-relative fixture folder, such as "skeleton/test/fixtures/intake/sample". */
  readonly folder: string;
  /** File name inside the folder, for the text scan only. */
  readonly file?: string;
}

/** Spec 01's RepoReader, plus the names of the folders directly inside a directory. */
export interface FixtureReader extends RepoReader {
  /** Folder names directly inside a repo-relative directory. Empty when it does not exist. */
  listDirs(dir: string): Promise<string[]>;
}

export interface FixtureCheckOptions {
  /** Today's date as YYYY-MM-DD. The checker reads no clock. */
  readonly today: string;
  /** Defaults to FIXTURE_ROOTS. */
  readonly roots?: readonly string[];
}

/** Reads from an in-memory map of repo-relative paths. */
export function memoryFixtureReader(files: ReadonlyMap<string, Uint8Array>): FixtureReader {
  return {
    ...memoryRepoReader(files),
    async listDirs(dir) {
      const prefix = dir.endsWith("/") ? dir : `${dir}/`;
      const names = new Set<string>();
      for (const p of files.keys()) {
        if (!p.startsWith(prefix)) continue;
        const rest = p.slice(prefix.length);
        const slash = rest.indexOf("/");
        if (slash > 0) names.add(rest.slice(0, slash));
      }
      return [...names].sort();
    },
  };
}

/** Reads from the real repository under `root`. */
export function nodeFixtureReader(root: string): FixtureReader {
  return {
    ...nodeRepoReader(root),
    async listDirs(dir) {
      try {
        const entries = await readdir(join(root, ...dir.split("/")), { withFileTypes: true });
        return entries.filter((e) => e.isDirectory()).map((e) => e.name).sort();
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
        throw e;
      }
    },
  };
}

// ---- Personal data patterns (R14.7) ----------------------------------------
//
// Each pattern is kept simple on purpose. It aims at the common US forms and leaves alone the
// numbers a price list or a job posting is full of: prices such as "$1,200.00", dates such as
// "2026-11-19" and "11/19/2026", pay ranges such as "$50,000 - $60,000", hour counts such as
// "40 hours", and the placeholders "[EMAIL]", "[PHONE]" and "[ADDRESS]".

/** A local part, "@", and a domain with at least one dot and a top-level part of 2 or more letters. */
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/;

/**
 * A 10-digit US number: an optional "+1" or "1", a 3-digit area code with or without
 * parentheses, then 3 digits and 4 digits. The last 4 digits must follow a space, a dot or a
 * hyphen. No digit may touch either end, so a longer digit run does not match.
 */
const PHONE_RE = /(?<!\d)(?:\+?1[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]\d{4}(?!\d)/;

/** Common street suffixes, in the forms the US Postal Service lists most often. */
const STREET_SUFFIXES = [
  "Street", "St", "Avenue", "Ave", "Road", "Rd", "Boulevard", "Blvd", "Drive", "Dr",
  "Lane", "Ln", "Way", "Court", "Ct", "Place", "Pl", "Parkway", "Pkwy", "Highway", "Hwy",
  "Circle", "Cir", "Terrace", "Ter",
];

/**
 * A house number of 1 to 6 digits, then 1 to 3 street name words, then a suffix. A name word
 * starts with a capital letter or is an ordinal such as "5th". The suffix must be capitalized
 * and end at a word boundary.
 */
const STREET_RE = new RegExp(
  String.raw`\b\d{1,6}\s+(?:(?:[A-Z][A-Za-z]*|\d+(?:st|nd|rd|th))\s+){1,3}(?:${STREET_SUFFIXES.join("|")})\b`,
);

const PERSONAL_DATA: readonly { readonly code: FixtureFailureCode; readonly re: RegExp }[] = [
  { code: "email_address", re: EMAIL_RE },
  { code: "phone_number", re: PHONE_RE },
  { code: "street_address", re: STREET_RE },
];

// Known limits of the scan:
// - It reads only files whose extension is in TEXT_EXTENSIONS, directly inside each fixture
//   folder. A PDF text layer, words in a photo and files in nested folders are not read. The
//   person who saves those fixtures checks them by eye (task 4.3).
// - Text is read as UTF-8 as stored. An email written with an HTML entity, such as "&#64;", or
//   split by tags slips past.
// - A 7-digit local number such as "555-1234", a 10-digit run with no separator, and numbers
//   outside the US slip past. An ID written like a phone number, such as "123-456-7890", is
//   flagged.
// - An address with no suffix ("123 Broadway"), in lower case, or a PO box slips past. A
//   capitalized phrase after a number that ends in a suffix word, such as "3 Main Way", is
//   flagged whatever it means.

function isTextFile(name: string): boolean {
  if (name === SOURCE_RECORD) return false;
  const lower = name.toLowerCase();
  return TEXT_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

// ---- source.json (R14.6, R14.7) -------------------------------------------

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return leap ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** True for a real calendar date written as YYYY-MM-DD. */
function isRealDate(v: unknown): v is string {
  if (typeof v !== "string") return false;
  const m = DATE_RE.exec(v);
  if (m === null) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

function isWebUrl(v: unknown): boolean {
  if (typeof v !== "string") return false;
  try {
    const u = new URL(v);
    return (u.protocol === "http:" || u.protocol === "https:") && u.hostname !== "";
  } catch {
    return false;
  }
}

function checkRecord(record: Record<string, unknown>, today: string): FixtureFailureCode[] {
  const out: FixtureFailureCode[] = [];
  if (!("sourceUrl" in record)) out.push("source_url_missing");
  else if (!isWebUrl(record.sourceUrl)) out.push("source_url_malformed");

  if (!("retrieved" in record)) out.push("retrieved_missing");
  else if (!isRealDate(record.retrieved)) out.push("retrieved_malformed");
  // Both are YYYY-MM-DD, so string order is date order.
  else if (record.retrieved > today) out.push("retrieved_after_today");

  if (typeof record.changed !== "boolean") out.push("changed_missing");
  else if (record.changed) {
    const note = record.changeNote;
    if (typeof note !== "string" || note.trim() === "") out.push("change_note_missing");
  }
  return out;
}

function parseRecord(bytes: Uint8Array): Record<string, unknown> | null {
  try {
    const v: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

// ---- The check -------------------------------------------------------------

/** Checks every folder directly under each root. A root that does not exist holds no fixtures. */
export async function checkFixtureRecords(reader: FixtureReader, options: FixtureCheckOptions): Promise<FixtureFailure[]> {
  const failures: FixtureFailure[] = [];
  const decoder = new TextDecoder();
  for (const root of options.roots ?? FIXTURE_ROOTS) {
    for (const dir of await reader.listDirs(root)) {
      const folder = `${root}/${dir}`;
      const files = await reader.list(folder);

      const recordBytes = files.includes(SOURCE_RECORD) ? await reader.read(`${folder}/${SOURCE_RECORD}`) : null;
      if (recordBytes === null) {
        failures.push({ code: "source_record_missing", folder });
      } else {
        const record = parseRecord(recordBytes);
        if (record === null) failures.push({ code: "source_record_malformed", folder });
        else for (const code of checkRecord(record, options.today)) failures.push({ code, folder });
      }

      for (const file of files.filter(isTextFile)) {
        const bytes = await reader.read(`${folder}/${file}`);
        if (bytes === null) continue;
        const text = decoder.decode(bytes);
        for (const { code, re } of PERSONAL_DATA) {
          if (re.test(text)) failures.push({ code, folder, file });
        }
      }
    }
  }
  return failures;
}
