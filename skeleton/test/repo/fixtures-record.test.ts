// Fixture records (spec 02, task 4). The checker is skeleton/test/repo/fixture-records.ts (task 4.2).
//
// Requirement to test map:
//   R14.6  every fixture folder holds a source.json with a source URL, a real retrieval date
//          (YYYY-MM-DD, not after today) and a "changed" flag; the in-memory cases and the
//          real repository case below.
//   R14.7  a text fixture with an email address, a phone number or a street address fails;
//          "changed": true needs a change note.
//
// The rule covers only the folders directly under skeleton/test/fixtures/intake/ and
// server/test/fixtures/. Spec 01's skeleton/test/fixtures/packs/ and the live-gate folder hold
// test code and packs, not documents, so they are outside it.
//
// Every personal-data value below is made up: example.com addresses, 555 phone numbers and a
// "Main Street" address. None belongs to a real person.
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  FIXTURE_ROOTS,
  checkFixtureRecords,
  memoryFixtureReader,
  nodeFixtureReader,
  type FixtureFailure,
} from "./fixture-records.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const TODAY = "2026-11-19";
const INTAKE = "skeleton/test/fixtures/intake";
const SERVER = "server/test/fixtures";

const enc = new TextEncoder();

const GOOD_RECORD = {
  sourceUrl: "https://example.com/price-list",
  retrieved: "2026-11-15",
  changed: false,
  changeNote: "",
};

/** A layout with one fixture folder under `root`, holding `files` and, unless null, a source.json. */
function layout(
  record: unknown,
  files: Record<string, string> = { "page.html": "<p>Basic services fee $1,200.00</p>" },
  root: string = INTAKE,
  folder = "sample",
): Map<string, Uint8Array> {
  const m = new Map<string, Uint8Array>();
  const dir = `${root}/${folder}`;
  for (const [name, text] of Object.entries(files)) m.set(`${dir}/${name}`, enc.encode(text));
  if (record !== null) {
    const raw = typeof record === "string" ? record : JSON.stringify(record);
    m.set(`${dir}/source.json`, enc.encode(raw));
  }
  return m;
}

async function check(files: Map<string, Uint8Array>, today = TODAY): Promise<FixtureFailure[]> {
  return checkFixtureRecords(memoryFixtureReader(files), { today });
}

function codes(failures: readonly FixtureFailure[]): string[] {
  return failures.map((f) => f.code).sort();
}

function without(key: keyof typeof GOOD_RECORD): Record<string, unknown> {
  const r: Record<string, unknown> = { ...GOOD_RECORD };
  delete r[key];
  return r;
}

describe("fixture records, in-memory layouts", () => {
  it("R14.6: a complete record passes, under either root", async () => {
    expect(await check(layout(GOOD_RECORD))).toEqual([]);
    expect(await check(layout(GOOD_RECORD, undefined, SERVER))).toEqual([]);
  });

  it("R14.6: a retrieval date equal to today passes", async () => {
    expect(await check(layout({ ...GOOD_RECORD, retrieved: TODAY }))).toEqual([]);
  });

  it("R14.6: a fixture folder with no source.json fails, naming the folder", async () => {
    const failures = await check(layout(null));
    expect(failures).toEqual([{ code: "source_record_missing", folder: `${INTAKE}/sample` }]);
  });

  it("R14.6: a source.json that is not a JSON object fails", async () => {
    for (const raw of ["{ not json", "[]", "null", '"text"', "42"]) {
      expect(codes(await check(layout(raw)))).toEqual(["source_record_malformed"]);
    }
  });

  it("R14.6: a missing sourceUrl fails", async () => {
    expect(codes(await check(layout(without("sourceUrl"))))).toEqual(["source_url_missing"]);
  });

  it("R14.6: a malformed sourceUrl fails", async () => {
    for (const sourceUrl of ["", "example.com/page", "not a url", "ftp://example.com/file", "file:///C:/x.html", 42, null]) {
      expect(codes(await check(layout({ ...GOOD_RECORD, sourceUrl })))).toEqual(["source_url_malformed"]);
    }
  });

  it("R14.6: an http or https sourceUrl passes", async () => {
    for (const sourceUrl of ["http://example.com/gpl", "https://example.org/jobs/123?gh_jid=4"]) {
      expect(await check(layout({ ...GOOD_RECORD, sourceUrl }))).toEqual([]);
    }
  });

  it("R14.6: a missing retrieved date fails", async () => {
    expect(codes(await check(layout(without("retrieved"))))).toEqual(["retrieved_missing"]);
  });

  it("R14.6: a retrieved value that is not a real YYYY-MM-DD date fails", async () => {
    for (const retrieved of ["2026-02-30", "2026-13-01", "2026-00-10", "2026-1-5", "20261115", "Nov 15, 2026", "2026-11-15T00:00:00Z", "", 20261115]) {
      expect(codes(await check(layout({ ...GOOD_RECORD, retrieved })))).toEqual(["retrieved_malformed"]);
    }
  });

  it("R14.6: a leap day passes only in a leap year", async () => {
    expect(await check(layout({ ...GOOD_RECORD, retrieved: "2024-02-29" }))).toEqual([]);
    expect(codes(await check(layout({ ...GOOD_RECORD, retrieved: "2025-02-29" })))).toEqual(["retrieved_malformed"]);
  });

  it("R14.6: a retrieved date after today fails, with today passed in", async () => {
    expect(codes(await check(layout({ ...GOOD_RECORD, retrieved: "2026-11-20" })))).toEqual(["retrieved_after_today"]);
    // The same record passes once "today" reaches its date, so the check reads no clock.
    expect(await check(layout({ ...GOOD_RECORD, retrieved: "2026-11-20" }), "2026-11-20")).toEqual([]);
  });

  it("R14.6: a missing or non-boolean changed flag fails", async () => {
    expect(codes(await check(layout(without("changed"))))).toEqual(["changed_missing"]);
    for (const changed of ["false", 0, null]) {
      expect(codes(await check(layout({ ...GOOD_RECORD, changed })))).toEqual(["changed_missing"]);
    }
  });

  it("R14.6: every fault in one record is reported", async () => {
    const failures = await check(layout({ sourceUrl: "nope", retrieved: "2026-02-30" }));
    expect(codes(failures)).toEqual(["changed_missing", "retrieved_malformed", "source_url_malformed"]);
    for (const f of failures) expect(f.folder).toBe(`${INTAKE}/sample`);
  });

  it("R14.6: each folder is checked on its own", async () => {
    const files = new Map([
      ...layout(GOOD_RECORD, undefined, INTAKE, "good"),
      ...layout(null, undefined, INTAKE, "bare"),
      ...layout(without("retrieved"), undefined, SERVER, "textract-photo"),
    ]);
    const failures = await check(files);
    expect(failures.map((f) => [f.folder, f.code]).sort()).toEqual(
      [
        [`${INTAKE}/bare`, "source_record_missing"],
        [`${SERVER}/textract-photo`, "retrieved_missing"],
      ].sort(),
    );
  });

  it("R14.6: a missing root counts as no fixtures", async () => {
    expect(await check(new Map())).toEqual([]);
    expect(await check(layout(GOOD_RECORD, undefined, SERVER))).toEqual([]);
  });

  it("R14.6: folders outside the 2 fixture roots are outside the rule", async () => {
    const files = new Map([
      ...layout(null, { "pack.ts": "export const pack = {};" }, "skeleton/test/fixtures/packs", "ca-432-3-test"),
      ...layout(null, { "live-gate.fixture.ts": "it('live: x', () => {});" }, "skeleton/test/fixtures", "live-gate"),
    ]);
    expect(await check(files)).toEqual([]);
  });

  it("R14.6: the rule applies to the folders under exactly the 2 fixture roots", () => {
    expect([...FIXTURE_ROOTS].sort()).toEqual([SERVER, INTAKE].sort());
  });

  it("R14.7: a text fixture with an email address fails", async () => {
    const files = layout(GOOD_RECORD, { "page.html": "<p>Write to info@example.com for a copy.</p>" });
    expect(await check(files)).toEqual([{ code: "email_address", folder: `${INTAKE}/sample`, file: "page.html" }]);
  });

  it("R14.7: a text fixture with a phone number fails", async () => {
    for (const phone of ["(555) 555-0123", "555-555-0123", "555.555.0123", "+1 555 555 0123"]) {
      const files = layout(GOOD_RECORD, { "posting.txt": `Call ${phone} to apply.` });
      expect(codes(await check(files))).toEqual(["phone_number"]);
    }
  });

  it("R14.7: a text fixture with a street address fails", async () => {
    for (const street of ["123 Main Street", "45 Main St.", "7 Example Avenue", "900 Sample Rd"]) {
      const files = layout(GOOD_RECORD, { "page.html": `<p>Visit us at ${street}, Springfield.</p>` });
      expect(codes(await check(files))).toEqual(["street_address"]);
    }
  });

  it("R14.7: prices, dates, pay ranges and placeholders are not personal data", async () => {
    const text = [
      "Basic services of funeral director and staff $1,200.00",
      "Retrieved 2026-11-19. Prices effective 11/19/2026.",
      "Pay range: $50,000 - $60,000 per year. Up to 40 hours a week.",
      "Contact: [EMAIL]. Phone: [PHONE]. Address: [ADDRESS].",
    ].join("\n");
    expect(await check(layout({ ...GOOD_RECORD, changed: true, changeNote: "Replaced the email, phone and address with placeholders." }, { "page.html": text }))).toEqual([]);
  });

  it("R14.7: binary fixtures are not scanned for text patterns", async () => {
    const files = layout(GOOD_RECORD, { "scan.pdf": "%PDF-1.7 info@example.com 555-555-0123", "photo.jpg": "info@example.com" });
    expect(await check(files)).toEqual([]);
  });

  it("R14.7: changed true with an empty or missing changeNote fails", async () => {
    for (const changeNote of ["", "   ", undefined, 7]) {
      const record: Record<string, unknown> = { ...GOOD_RECORD, changed: true };
      if (changeNote === undefined) delete record.changeNote;
      else record.changeNote = changeNote;
      expect(codes(await check(layout(record)))).toEqual(["change_note_missing"]);
    }
  });

  it("R14.7: changed true with a change note passes", async () => {
    const record = { ...GOOD_RECORD, changed: true, changeNote: "Replaced 1 phone number with [PHONE]." };
    expect(await check(layout(record))).toEqual([]);
  });

  it("R14.6, R14.7: a failure names the folder, the file and a code, never the fixture text", async () => {
    const secret = "pat.doe@example.com";
    const files = layout({ ...GOOD_RECORD, sourceUrl: "https://example.com/?q=hidden-marker" }, { "page.html": `<p>${secret}</p>` });
    const failures = await check(files);
    expect(codes(failures)).toEqual(["email_address"]);
    for (const f of failures) {
      for (const key of Object.keys(f)) expect(["code", "folder", "file"]).toContain(key);
      const shown = JSON.stringify(f);
      expect(shown).not.toContain(secret);
      expect(shown).not.toContain("hidden-marker");
    }
  });
});

describe("fixture records on this repository", () => {
  it("R14.6, R14.7: every folder under the 2 fixture roots passes", async () => {
    const today = new Date().toISOString().slice(0, 10);
    expect(await checkFixtureRecords(nodeFixtureReader(ROOT), { today })).toEqual([]);
  });

  it("R14.6: a root that does not exist on disk counts as no fixtures", async () => {
    const reader = nodeFixtureReader(ROOT);
    expect(await reader.listDirs("server/test/no-such-fixture-root")).toEqual([]);
    expect(await checkFixtureRecords(reader, { today: TODAY, roots: ["server/test/no-such-fixture-root"] })).toEqual([]);
  });

  it("R14.6: spec 01's packs folder and the live-gate folder are outside the rule", async () => {
    const reader = nodeFixtureReader(ROOT);
    // Both folders exist and hold no source.json, so they would fail if they were checked.
    expect(await reader.listDirs("skeleton/test/fixtures/packs")).toContain("ca-432-3-test");
    expect(await reader.listDirs("skeleton/test/fixtures")).toContain("live-gate");
    for (const root of FIXTURE_ROOTS) {
      expect(root.startsWith("skeleton/test/fixtures/packs")).toBe(false);
      expect(root.startsWith("skeleton/test/fixtures/live-gate")).toBe(false);
    }
  });
});
