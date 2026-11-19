# Implementation Plan: 02-intake-and-extraction

## Overview

Test first. In every task, write the failing tests, run `npx vitest --run` and record the failing run, then write the code until they pass. Never start watch mode. Record the failing run as one "Failing run:" line under the test sub-task, with the date, the number of failing tests and the test files. The Vitest reporter logs failing `P<n>:` tests to `.kiro/EVIDENCE.md` by itself; never edit that file by hand. Requirement and property IDs refer to `requirements.md` (revision 2). Design references are to `design.md` (revision 1). Property test titles start with `P<n>:` and example test titles with `R<n>.<m>:`. Each property that takes a Rule_Pack runs against generated packs and every pack from `loadPacksForTests`. Unit and property tests never call the network, Textract or Bedrock.

## Open questions before tasks

Q23 to Q35 in `design.md` are not decided. The tasks build to the requirements as written. Ask the user for an answer before the first task that each question affects. If an answer changes a requirement, the user decides whether `requirements.md` and `design.md` get a new revision first, and this file is updated before that task starts.

| Question | Ask before task | What the task builds until it is answered |
|---|---|---|
| Q23 Hyphen ranges | 12 | R10.9 as written: "$50,000-60,000" holds only 50000 |
| Q24 Address text with leading spaces or "host:port" | 24 | `withDefaultScheme` as written: no trim, `localhost:8080` sent unchanged |
| Q25 Floating point in R8.11 | 15 | Plain double comparisons, no epsilon |
| Q26 Error order inside one OCR page | 17 | Clamp and check every word, blank words included, before dropping blank words |
| Q27 Parallel OCR | 17 | One page at a time (R8.14) |
| Q28 Missing configuration gives a retryable code | 6 | 22 codes; a missing Region or model gives `ocr_failed` or `extraction_failed`, both retryable (R12.2) |
| Q29 HEIC in the App | 25 | The App returns a non-JPEG, non-PNG file unchanged (R7.10) |
| Q30 Claims with no field name against the schema | 14 | Top-level parse only, then R10.14, then R10.4, then R10.3 |
| Q31 Invocation logging and routed Regions | 35 | The inspection note names us-east-1, us-east-2 and us-west-2 |
| Q32 Nothing in code enforces the US profile | 27 | As designed: no `us.` prefix check and no Region check |
| Q33 192.0.0.0/24 includes reachable addresses | 9 | The whole /24 is blocked |
| Q34 EXIF orientation on re-encode | 25 | `imageOrientation: "from-image"` |
| Q35 The URL parser finds a scheme the regex does not | 9 | `SCHEME_RE` runs before `new URL` |

## Tasks

- [ ] 1. Network guard and live-test gate
  - Before starting this task, ask the user for answers to Q23 to Q35 (see "Open questions before tasks"). Each answer is needed only before the task named in that table, so this task may start without them.
  - [ ] 1.1 Write the failing tests:
    - `skeleton/test/repo/network-guard.test.ts` (R14.2): in a test whose title does not start with `live:`, each of `globalThis.fetch`, `net.connect`, `net.createConnection`, `tls.connect`, `http.request`, `http.get`, `https.request`, `https.get`, `dns.lookup` and the `dns.promises` lookups throws `NetworkBlockedError`, through the default import and through ESM named imports;
    - `skeleton/test/repo/live-gate.test.ts` (R14.5): runs a small test file with one `live:` test in a child `npx vitest --run` process and reads its JSON report. The `live:` test is skipped with `SHALL_LIVE_TESTS` unset, "0", "true" and " 1", and runs only with "1". While it runs the guard is lifted, and the next test has the guard back.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 1.2 Write `skeleton/test/setup/no-network.ts` as "Network guard" in the design says (replace the functions, call `module.syncBuiltinESMExports()`, a `beforeEach` that reads the title, an `afterEach` that restores the guard). Add it to `setupFiles` in `vitest.config.ts`. Run until the tests pass, and check that every spec 01 test still passes.
  - _Requirements: R14.2, R14.5. Properties: none (supports every property test)._

- [ ] 2. Port types, limits and the fakes
  - [ ] 2.1 Scaffold, with no feature code: `skeleton/src/intake/ports.ts` and `log.ts` with the types of "Data Models", `limits.ts` with the constants of "Limits" in the design, and `skeleton/browser/shrink-photo.ts` with only the `ImageCodec` and `DecodedImage` interfaces and stub functions that throw "not implemented".
  - [ ] 2.2 Write the failing tests in `skeleton/test/unit/fakes.test.ts`:
    - R14.3: `FakeExtractor` gives, per declared Field, found with a chosen value and Quote, absent, unsure, a duplicate claim or a missing claim; any subset of Fields unsure, including none and all; an unparseable output, no tool call, more than one tool call, a claim for an undeclared Field, a claim with no field name or a non-string field name; `error`, `throttled`, `not_configured`, and a delay past `EXTRACTION_TIMEOUT_MS` under Vitest fake timers; it records each call's text and Field declarations;
    - R14.4: `FakeResolver` returns any IPv4 or IPv6 list for any host, or a failure, and records each host; `FakeTransport` returns, per URL and address, the chosen status, Location, content type, body chunks and delay, and records address, URL, method, headers and body;
    - R14.8: `FakeOcrService` returns, per Page_Image, chosen words (any text, confidence, box, line and order, including out-of-range values), no words, `throttled`, `error`, `not_configured` or a delay past `OCR_PAGE_TIMEOUT_MS`, and records each Page_Image in call order;
    - `FakePdfReader`, `FakePageSplitter`, `FakeImageCodec` and `FakeClock` return scripted results and record their calls, as the "Fakes" table in the design says.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 2.3 Implement `skeleton/test/fakes/` (`resolver.ts`, `transport.ts`, `ocr.ts`, `extractor.ts`, `pdf.ts`, `clock.ts`, `codec.ts`) until the tests pass. No fake opens a connection.
  - _Requirements: R14.3, R14.4, R14.8; R9.1 (the Extractor interface shape). Properties: none directly (P13 relies on the FakeExtractor marking Fields unsure)._

- [ ] 3. Shared generators
  - [ ] 3.1 Write the failing tests in `skeleton/test/unit/arbitraries-intake.test.ts`, titled "Generators: ...":
    - `arbNonPublicAddress` reaches every range of R3.4, including 192.0.0.0/24, 2001::/32, 64:ff9b:1::/48 and 100::/64, and every embedded IPv6 form (mapped, compatible, NAT64, 6to4). It keeps its own copy of the R3.4 range list, so tests do not reuse the code's list;
    - `arbIpLiteral` gives decimal, octal, hexadecimal, short and bracketed forms;
    - `arbRawIntakeRequest` gives no field, an empty file list, a present but empty text field, 2 or more PDFs, and a PDF with photos;
    - `arbNoSchemeText` gives strings with leading spaces, tabs and newlines, and never matches `SCHEME_RE`;
    - `arbOcrBox` reaches 0, 1, `0 - OCR_BOX_TOLERANCE`, `1 + OCR_BOX_TOLERANCE` and their neighbouring doubles;
    - `arbQuotePlacement` gives each kind (once, twice, overlapping twice, one letter changed, blank after normalization, cut digit run, after a minus sign);
    - `arbOcrFailurePlan` gives each failure kind and every first failing page from 1 to `MAX_OCR_PAGES`;
    - `arbMarker` never occurs in the fixed Error_Message texts.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 3.2 Write `skeleton/test/arbitraries-intake.ts` with every generator listed under "Generators" in the design, and re-export it from `skeleton/test/arbitraries.ts`. `arbPdfSpec` gives page texts only; task 30 builds PDFs from it.
  - _Requirements: supports R3.4, R8.11, R10.9, R14.3. Properties: generators for P1 to P18._

- [ ] 4. Fixture layout and fixture records
  - [ ] 4.1 Write the failing tests in `skeleton/test/repo/fixtures-record.test.ts`:
    - R14.6, on in-memory folder layouts: a fixture folder with no `source.json` fails; a missing or malformed `sourceUrl`, a `retrieved` that is not a real YYYY-MM-DD date or is after today, and a missing `changed` each fail;
    - R14.7: a text fixture with an email address, a phone number or a street address pattern fails; `changed: true` with an empty `changeNote` fails;
    - on the real repository: every folder under `skeleton/test/fixtures/intake/` and `server/test/fixtures/` passes, a missing root counts as no fixtures, and `skeleton/test/fixtures/packs/` is outside the rule.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 4.2 Implement the checker as a test helper, `skeleton/test/repo/fixture-records.ts`, until the tests pass.
  - [ ] 4.3 After task 5.2, ask the user to approve the public documents to save: 1 public web page (a posted General Price List or a public job posting), 1 public PDF with a text layer, and 1 photo of a printed public document. Save each in its own folder with `source.json` (source URL, retrieval date). Replace any personal data with a fixed placeholder and set `changed` and `changeNote`. Run `npx vitest --run` and confirm the fixture record test passes.
  - _Requirements: R14.6, R14.7._

- [ ] 5. Workspace: server package, skeleton subpaths and dependencies
  - [ ] 5.1 Write the failing tests in `skeleton/test/repo/workspace.test.ts`:
    - the root `package.json` workspaces are exactly `skeleton` and `server`;
    - `@shall/skeleton` exports the subpaths `@shall/skeleton/html` and `@shall/skeleton/browser`, and spec 01's exports still resolve;
    - `skeleton/src` and `skeleton/browser` import no package; `skeleton/html` imports only `parse5`; nothing under `skeleton/` imports `@shall/server`; `skeleton/browser` imports only from `skeleton/src`;
    - `server/package.json` has name `@shall/server`, `private: true` and licence Apache-2.0, and exact versions (no `^` or `~`) for `pdfjs-dist` 6.5.438, `pdf-lib` 1.17.1, `@aws-sdk/client-textract`, `@aws-sdk/client-bedrock-runtime` and `server-only`; none of these appears in any other `package.json`;
    - `server/src/index.ts` starts with `import "server-only"`, and under Vitest `server-only` resolves to `skeleton/test/setup/empty.ts`;
    - `network-guard.test.ts` gains 2 cases: `send` on a `TextractClient` and on a `BedrockRuntimeClient`, with dummy credentials, fails with `NetworkBlockedError` (R14.2).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 5.2 Make the changes until the tests pass:
    - add `server` to the workspaces; add the `./html` and `./browser` exports to `skeleton/package.json`, with `skeleton/html/index.ts` and `skeleton/browser/index.ts` as stubs; add `parse5` to `skeleton/package.json` at the exact version the design cites;
    - create `server/package.json`, `server/src/index.ts` (with `import "server-only"`) and stub files for the modules in "Server package" in the design;
    - add `server` to `tsconfig.json`; in `vitest.config.ts` add `server/test/**/*.test.ts` to `include` and alias `server-only` to `skeleton/test/setup/empty.ts`;
    - run `npm install`.
    - Run `npx vitest --run`, `npm run typecheck` and `npm run check:repo`. All must pass.
  - _Requirements: R14.1 (network and AWS code sits in the server package only), R14.2 (SDK calls blocked); D3, D17, D27. Properties: none._

- [ ] 6. Limits and error messages
  - Open question Q28: build 22 codes and R12.2 as written until the user answers.
  - [ ] 6.1 Write the failing tests:
    - `skeleton/test/unit/limits.test.ts`: "Limits: ..." each constant equals the Limits table; `MAX_IMAGE_BYTES` is below `TEXTRACT_SYNC_MAX_BYTES`; `MAX_PHOTO_LONG_SIDE_PX` is below 10,000;
    - `skeleton/test/unit/intake-errors.test.ts`: R12.1 (each of the 22 codes gives its table text, with "200,000", "4 MB", "50", "10" and "5 MB" filled in from the named constants); R12.2 (exactly `fetch_timeout`, `service_busy`, `ocr_failed` and `extraction_failed` are retryable); R12.4 (`formatCount` and `formatMb` examples: 1,048,576 bytes gives "1", 1,572,864 gives "1.5", 1,153,434 gives "1.1"); R12.5 (the table holds exactly 22 codes, and the codes named in Requirements 1 to 11 of `requirements.md`, read from the file, are exactly the table's codes);
    - `skeleton/test/property/intake-errors.property.test.ts` (P12): for every code and generated constant values, no em dash, no exclamation mark, no emoji, no forbidden word from spec 01's `words.ts`, digits with comma groups, MB whole or rounded down to 1 decimal place.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 6.2 Implement `skeleton/src/intake/intake-errors.ts` (`MESSAGES`, `intakeError`, `formatCount`, `formatMb`, `RETRYABLE`) until the tests pass.
  - _Requirements: R12.1 to R12.5; Limits table. Properties: P12._

- [ ] 7. Request classification and byte sniffing
  - [ ] 7.1 Write the failing tests:
    - `skeleton/test/unit/sniff.test.ts`: R6.1 (`%PDF-` in the first 5 bytes only; name and declared type ignored; files shorter than 5 bytes); R7.2 (JPEG on `FF D8 FF`, PNG on the 8-byte signature, everything else `null`);
    - `skeleton/test/unit/intake-request.test.ts`: R1.7 (no field, an empty file list, a present but empty text field is not `no_input`); R1.8 (text and address, text and a file, address and photos, 2 PDFs, a PDF with a photo); R1.9 (`classify` runs first and takes no port);
    - `skeleton/test/property/intake-total.property.test.ts`: "P1 (classification part): ..." over `arbRawIntakeRequest`.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 7.2 Implement `skeleton/src/intake/sniff.ts` and `classify.ts` until the tests pass.
  - _Requirements: R1.7, R1.8, R1.9, R6.1, R7.2. Properties: P1 (classification part)._

- [ ] 8. Pasted text
  - [ ] 8.1 Write the failing tests:
    - `skeleton/test/property/intake-paste.property.test.ts` (P2), through `intakeDocument` with every fake, checking that no fake is called on either error;
    - `skeleton/test/unit/intake-paste.test.ts`: R2.1 (CRLF, leading and trailing spaces and an NFKC-changeable character are kept; no OCR words), R2.2 (200,001 units gives `document_too_long`, also when it is all whitespace), R2.3 (empty and whitespace-only; exactly 200,000 units of text is accepted).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 8.2 Implement `intakeDocument` in `skeleton/src/intake/intake.ts`: `classify`, the pasted text path and the common end checks (length, then non-whitespace). The other Source_Kinds stay stubs that throw "not implemented" until tasks 9, 10 and 21.
  - _Requirements: R2.1, R2.2, R2.3, R1.4 and R1.5 (pasted text). Properties: P2._

- [ ] 9. IP parsing and the Address_Policy
  - Open questions Q33 and Q35: build the whole 192.0.0.0/24 block and `SCHEME_RE` before `new URL` until the user answers.
  - [ ] 9.1 Write the failing tests:
    - `skeleton/test/unit/ip.test.ts`: `parseIp` on dotted IPv4, every RFC 4291 IPv6 text form, `::`, a dotted IPv4 tail, and bad forms that give `null`;
    - `skeleton/test/unit/address-examples.test.ts`: R3.1 (an accepted address of each scheme); R3.2 (not a URL, an empty host); R3.4 (one address in each of 192.0.0.0/24, 2001::/32, 64:ff9b:1::/48 and 100::/64, plus 192.0.0.9, plus each embedded IPv6 form); R3.9 (one example per rule: `ftp:` scheme, a user name, a password, port 8080 on http, port 80 on https); R3.10 (2130706433, 0177.0.0.1, 0x7f.1, 127.1, [::1], each with no Resolver call); R3.14 (`example.com`, `" https://example.com"`, `"ht\ttps://x"` and `localhost:8080` give `bad_address` with no Resolver call);
    - `skeleton/test/property/address-policy.property.test.ts`: "P5 (policy part): ..." every address from `arbNonPublicAddress` and every literal notation of one is not public; addresses from `arbPublicAddress` are; a disallowed scheme, credentials or port gives `blocked_address` with no Resolver call;
    - `skeleton/test/property/default-scheme.property.test.ts`: "P17 (server part): ..." every string from `arbNoSchemeText` sent to `intakeDocument` gives `bad_address`, and the FakeResolver and FakeTransport record no call.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 9.2 Implement `skeleton/src/intake/ip.ts` and `address-policy.ts` (`SCHEME_RE`, the address parse, `NON_PUBLIC_V4`, `NON_PUBLIC_V6`, `isPublicAddress`, and `checkAddresses` as the only maker of `CheckedAddress`). Add the web address branch of `intakeDocument` up to the parse. Run until the tests pass.
  - _Requirements: R3.1, R3.2, R3.4, R3.9, R3.10, R3.14. Properties: P5 (policy part), P17 (server part)._

- [ ] 10. Web_Fetcher loop with the fakes
  - [ ] 10.1 Write the failing tests:
    - `skeleton/test/property/address-policy.property.test.ts` gains "P5: ..." over `arbRedirectChain`: chains up to `MAX_REDIRECTS` + 1 with absolute and relative Locations; a non-public answer alone or mixed with public ones gives `blocked_address` and no connection to that host; an https to http step gives `blocked_address` with no connection for the http URL; a hostless Location gives `fetch_failed`, never `bad_address`; an all-public chain longer than `MAX_REDIRECTS` gives `too_many_redirects`; every recorded request is a GET with no body, no Cookie (also after a `Set-Cookie`) and no Authorization header;
    - `skeleton/test/property/fetch-limits.property.test.ts` (P6);
    - `skeleton/test/unit/fetch-examples.test.ts`: R3.3 (one Resolver call per connection, a connection only to an address from that answer); R3.5 (a mixed answer); R3.6 (a relative Location resolved against the request URL); R3.7 (a Redirect back to an earlier URL counts); R3.8; R3.11; R3.12; R4.1 (fake timers: the deadline covers every Resolver call, connection and Redirect, at exactly `FETCH_TIMEOUT_MS`, and no connection opens after it); R4.2 (reading stops at the cap); R4.3 (media type case and parameters; the body is not sniffed); R4.4 (non-200, an empty answer, a transport failure, a 3xx with no Location); R4.5 (missing content type); R4.7 (each Fetch_Record field, with `FakeClock`).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 10.2 Implement `skeleton/src/intake/fetch-loop.ts` (`fetchWebAddress`) until the tests pass. Wire it into the web address branch of `intakeDocument`, returning its errors. Task 21 routes accepted responses.
  - _Requirements: R3.3, R3.5 to R3.8, R3.9 and R3.10 on Redirect targets, R3.11, R3.12, R4.1 to R4.5, R4.7. Properties: P5, P6._

- [ ] 11. Mapped normalization and Quote location
  - [ ] 11.1 Write the failing tests:
    - `skeleton/test/unit/quote.test.ts` (R10.13): "aa" in "aaa" gives 2 Quote_Places; a hyphen at a line end; a soft hyphen; curly quotes and dashes; whitespace runs; a quote of "f" inside the ligature U+FB01 gives the unsure marker; every Span's text is `verbatimEqual` to the quote;
    - `skeleton/test/property/resolve-found.property.test.ts`: "P8 (mapping part): for any string, normalizeMapped is null or its text equals normalize, and every hit maps back to a Verbatim equal Span".
    - Run `npx vitest --run` and record the failing run.
  - [ ] 11.2 Implement `skeleton/src/normalize-map.ts` (`normalizeMapped`) and `skeleton/src/intake/quote.ts` (`findQuotePlaces`) until the tests pass.
  - _Requirements: R10.13. Properties: P8 (mapping part)._

- [ ] 12. Passage_Number
  - Open question Q23: build R10.9 as written until the user answers.
  - [ ] 12.1 Write the failing tests:
    - `skeleton/test/unit/passage-number.test.ts` (R10.9): "$1,200.00" holds 1200; "$85k" holds 85; a Span "$85" inside "$850" holds nothing; "-5", and U+2212 MINUS SIGN followed by "5", hold nothing; a minus sign just outside the Span still counts; "$50,000-60,000" holds only 50000; "1,2345" and "555.123.4567" hold nothing; "12.50" holds 12.5;
    - `skeleton/test/property/passage-number.property.test.ts`: "P8 (Passage_Number part): ..." a number placed in generated text is found exactly when its run lies wholly in the Span, has the shape, and has no minus sign before it.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 12.2 Implement `skeleton/src/intake/passage-number.ts` until the tests pass.
  - _Requirements: R10.9. Properties: P8 (Passage_Number part)._

- [ ] 13. Value shapes
  - [ ] 13.1 Write the failing tests:
    - `skeleton/test/property/value-shapes.property.test.ts` (P15), with an independent oracle written in the test;
    - `skeleton/test/unit/value-shapes.test.ts`: R11.1 (whitespace-only text, 200,001 units); R11.2 (`-0`, a currency other than "USD", an extra key); R11.3 (min above max, `period: null`, each of the 6 periods); R11.4 (`-0`, `NaN`, an empty list); R11.5 (`state: "dc"` in lower case, "DC", each state code); R11.6 (null and arrays are not objects); R11.7 ("85000", "true", a bare number for `money`, a string for `location`).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 13.2 Implement `skeleton/src/intake/value-shapes.ts` (`fitsShape`) until the tests pass.
  - _Requirements: R11.1 to R11.7. Properties: P15._

- [ ] 14. Model output format and Field_Resolver
  - Open question Q30: build the top-level parse and the claim order of the design until the user answers. R10.9 follows Q23 as in task 12.
  - [ ] 14.1 Write the failing tests:
    - `skeleton/test/unit/model-format.test.ts`: R9.5 (`TOOL_INPUT_SCHEMA` is the same for every generated pack and every pack from `loadPacksForTests`); R10.2 (`parseModelOutput` refuses 0 tool calls, 2 tool calls, a wrong name, a null input, an array input and a `claims` that is not an array);
    - `skeleton/test/property/resolve-total.property.test.ts` (P7);
    - `skeleton/test/property/resolve-found.property.test.ts` gains P8 in full;
    - `skeleton/test/property/resolve-no-upgrade.property.test.ts` (P9);
    - `skeleton/test/unit/resolve-examples.test.ts`: R10.1; R10.3 (duplicate, missing, bad status); R10.4; R10.5; R10.6; R10.7 (each failing condition, in the design order); R10.8; R10.9 at resolver level ("$85k" for 85000, "$85" inside "$850"); R10.10 (a `confidence` or `offset` key changes nothing); R10.11; R10.12 (a low-confidence OCR passage stays found); R10.14 (a claim with no field name beside a valid claim for the same Field leaves it found; a numeric field name is dropped).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 14.2 Implement `skeleton/src/intake/model-format.ts` and `resolve-fields.ts` in the order of "Resolving" in the design, until the tests pass.
  - _Requirements: R9.5 (schema), R10.1 to R10.14. Properties: P7, P8, P9._

- [ ] 15. OCR box clamp
  - Open question Q25: build plain double comparisons until the user answers.
  - [ ] 15.1 Write the failing tests:
    - `skeleton/test/property/ocr-box.property.test.ts` (P16), with an independent oracle for steps 1 and 2, values compared with `Object.is`, and the identity `left + (1 - left) <= 1` for every double `left` from 0 to 1;
    - `skeleton/test/unit/ocr-box.test.ts`: R8.11 (`-0.01` becomes 0, `-0.0100001` fails, `1.01` becomes 1, a left of 0.3 with a width of 0.705 gives a width of `1 - 0.3`, `-0` stays); R8.6 box and confidence part (`NaN`, `Infinity`, `-0.02`, a confidence of 0, 100, 100.1 and `NaN`).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 15.2 Implement `skeleton/src/intake/ocr-box.ts` (`clampBox`, `boxInPage`, `checkOcrWord`, `BOX_LOW`, `BOX_HIGH`) until the tests pass.
  - _Requirements: R8.3 (box), R8.6, R8.11. Properties: P16._

- [ ] 16. OCR_Assembler
  - [ ] 16.1 Write the failing tests:
    - `skeleton/test/property/ocr-assemble.property.test.ts` (P3), including that `runPack` accepts the Document without `ocr_words_invalid` or `text_outside_words`;
    - `skeleton/test/unit/ocr-assemble.test.ts`: R8.2 (1 space, 1 newline, 2 newlines, nothing at either end); R8.3 (UTF-16 offsets with a surrogate pair, pages from 1, confidence and box unchanged); R8.4 (a blank word is dropped; trimmed text keeps internal whitespace).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 16.2 Implement `skeleton/src/intake/ocr-assemble.ts` (`assembleOcr`) until the tests pass.
  - _Requirements: R8.2, R8.3, R8.4; spec 01 R3.1. Properties: P3._

- [ ] 17. OCR path
  - Open questions Q26 and Q27: build the page order and the in-page order of the design until the user answers.
  - [ ] 17.1 Write the failing tests:
    - `skeleton/test/property/ocr-first-failure.property.test.ts`: "P18 (OCR path part): ..." over `arbOcrFailurePlan` for photos and PDF pages: the result is the error for page k, and the FakeOcrService records pages 1 to k only, in order;
    - `skeleton/test/unit/ocr-errors.test.ts`: R8.5 (one, some and all photos blank); R8.6 (a bad confidence, a box outside the tolerance after the clamp, a shared order); R8.7 (`throttled`; a delay at `OCR_PAGE_TIMEOUT_MS` with fake timers aborts the signal); R8.8; R8.10 (a blank PDF page); R8.11 (the clamped box is the one the OcrWord carries); R8.13 (`not_configured` gives `ocr_failed`); R8.14 (each call starts only after the call before it ends); R8.15 (page 1 blank and page 2 throttled gives `unreadable_photo` with 1 call); the Q26 order (a bad box on a page with only blank words gives `ocr_failed`).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 17.2 Implement `skeleton/src/intake/ocr-path.ts` until the tests pass.
  - _Requirements: R8.4 to R8.8, R8.10, R8.11, R8.13, R8.14, R8.15. Properties: P18 (OCR path part)._

- [ ] 18. PDF path with the fake reader and splitter
  - [ ] 18.1 Write the failing tests in `skeleton/test/unit/pdf-path.test.ts`:
    - R6.2 (4,194,305 bytes gives `file_too_large` with "4 MB"; the reader is not called); R6.3; R6.4 (every page a Text_Layer_Page: pages joined by whitespace only, page text unchanged; 20 non-whitespace characters count, 19 do not); R6.5 (one page below the minimum sends every page to OCR, Text_Layer_Pages included, and no Text_Layer text is used); R6.6 (11 pages for OCR gives "10"); R6.8 (`unreadable`; fetched bytes without `%PDF-`); R6.9 (51 pages gives "50"; the reader is asked with `maxPages` 50);
    - R6.10: each adjacent pair of the order 2, 3, 8, 9, 6, 13, 11 failing together gives the earlier code;
    - R6.11 (one split page over `TEXTRACT_SYNC_MAX_BYTES`, no OCR call); R6.12 (every Page_Image is built before the first OCR call, and each is the splitter's page); R6.13 (split failure, split throw, wrong page count; no OCR call).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 18.2 Implement `skeleton/src/intake/pdf-path.ts`, using the OCR path, until the tests pass.
  - _Requirements: R6.1 to R6.6, R6.8 to R6.13. Properties: none here (P1 covers PDF Origins in task 21)._

- [ ] 19. Photo path
  - [ ] 19.1 Write the failing tests in `skeleton/test/unit/photo-path.test.ts`: R7.1 (photo N gives page N); R7.2 (name and declared type ignored); R7.3 (a photo over `MAX_IMAGE_BYTES` gives "4 MB" and no OCR call for any photo); R7.5; R7.6 (11 photos give "10"); R7.7 server part (an oversized photo, as if the App had not shrunk it, still gives `file_too_large`); R7.8 (each pair, and all 3, failing together).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 19.2 Implement `skeleton/src/intake/photo-path.ts`, using the OCR path, until the tests pass.
  - _Requirements: R7.1, R7.2, R7.3, R7.5, R7.6, R7.7 (server part), R7.8. Properties: none here (P1 covers the photo Origin in task 21)._

- [ ] 20. HTML_Converter
  - [ ] 20.1 Write the failing tests:
    - `skeleton/test/property/html.property.test.ts` (P4);
    - `skeleton/test/unit/html-examples.test.ts`: R5.2 (each of the 3 byte order marks against a different charset in the content type and in a `meta` element; content type over `meta`; `meta` over the default; an unknown label; a `replacement` label; a `utf-16` `meta` label read as UTF-8; no leading U+FEFF in any result; invalid bytes become U+FFFD); R5.3 (title, named and numeric references, no comment, no attribute value); R5.4 (nested Excluded_Elements, the `hidden` attribute, `head` apart from `title`); R5.5 (table cells, `br`, `li`); R5.6 (a page with `img`, `script`, `link` and `iframe` makes no call under the network guard); R5.8 (`<b>Cas</b>ket`); R5.9 (unclosed and misnested tags);
    - check in tasks, item 4: a test that Node 24's `TextDecoder` accepts `utf-16le` and `utf-16be` and drops a leading U+FEFF for each with `ignoreBOM: false`.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 20.2 Implement `skeleton/html/charset.ts`, `elements.ts`, `convert.ts` and `index.ts` (`convertHtml`) until the tests pass. Record the result of item 4 in `design.md` under "Check in tasks".
  - Note: R5.1 is shared with P14 ("same bytes, same text"). The HTML half is tested here under P4, and the PDF half under P14 in task 30.
  - _Requirements: R5.1 to R5.6, R5.8, R5.9. Properties: P4._

- [ ] 21. Intake_Service: one Document per intake
  - [ ] 21.1 Write the failing tests:
    - `skeleton/test/property/intake-total.property.test.ts` gains P1 in full, with fake responses for every path, and `runPack` on every Document;
    - `skeleton/test/unit/intake-request.test.ts` gains R1.2 (one example per Origin, including a fetched PDF read by text layer and by OCR); R1.4 on the HTML and PDF text layer paths (blank text gives `empty_document`); R1.5 on the HTML, PDF text layer and OCR paths (text over 200,000 units gives `document_too_long` with no Extractor call); R1.9 (`no_input` and `more_than_one_input` make no call to any fake); R5.7 (HTML with only excluded content gives `empty_document`);
    - `skeleton/test/unit/fetch-examples.test.ts` gains R4.6 (HTML goes to `convertHtml` with Origin `html`), R4.8 (`application/pdf` goes to the PDF path with every R6 limit; bytes without `%PDF-` give `unreadable_file`), R4.9 (the Fetch_Record comes back with the Document).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 21.2 Wire `intakeDocument`: accepted fetches to the HTML_Converter or the PDF path, PDFs to `pdf-path.ts`, photos to `photo-path.ts`, then the common end checks, and the Fetch_Record in the result. Run until the tests pass.
  - _Requirements: R1.1 to R1.5, R1.9, R4.6, R4.8, R4.9, R5.7; R6.4, R6.5 and R7.1 through P1. Properties: P1._

- [ ] 22. Intake_Service: extraction
  - [ ] 22.1 Write the failing tests:
    - `skeleton/test/property/extractor-calls.property.test.ts` (P10);
    - `skeleton/test/property/unsure-review.property.test.ts` (P13);
    - `skeleton/test/property/ocr-first-failure.property.test.ts` gains "P18: ..." through `runIntake`, adding that the FakeExtractor records no call;
    - `skeleton/test/unit/extractor-contract.test.ts`: R1.6 (the Document given to `resolveFields` and returned for `runPack` is the one built, with text, Origin and every OCR_Word unchanged); R7.4 (the Extractor gets only text and Field declarations); R8.9 (no Extractor call after each OCR error); R9.1 (only id, type and description; no Absence_Search_Terms); R9.2 (one call per pack; a retry is a new request); R9.3 (no call after an Intake_Error; no timer left pending after `runIntake` returns); R9.7 (`error`, a throw, a delay at `EXTRACTION_TIMEOUT_MS`); R9.8; R9.9 (an unparseable Model_Output goes to the Field_Resolver and makes every Field unsure, with no error); R9.11 (`not_configured` gives `extraction_failed`).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 22.2 Implement `runIntake` in `skeleton/src/intake/intake.ts` and export the intake API from `skeleton/src/intake/index.ts`, until the tests pass.
  - _Requirements: R1.6, R7.4, R8.9, R9.1, R9.2, R9.3, R9.7, R9.8, R9.9, R9.11 (Intake_Service part), R10.5 through P13, R14.3 through P13. Properties: P10, P13, P18._

- [ ] 23. Intake_Service: logging, privacy and retry
  - [ ] 23.1 Write the failing tests:
    - `skeleton/test/property/intake-privacy.property.test.ts` (P11), with a marker in every private place, including AWS error message text on fake failures and the message of errors that fakes throw;
    - `skeleton/test/unit/privacy.test.ts`: R13.1 (each event has a fixed name, numbers and codes only); R13.2 (no URL part, IP address, content type or SHA-256 in any event or error); R13.6 (the Fetch_Record appears only in the result); R13.8 (`runIntake` takes no identifier);
    - `skeleton/test/unit/intake-errors.test.ts` gains R12.3 (an Error_Message never holds request text) and R12.6 (the same input sent twice is handled as 2 independent requests, and no state is kept between them).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 23.2 Add the `IntakeLogger` events of the design to the intake modules, and `ShallInternalError` with a code only. Fix anything else the tests show, until they pass.
  - _Requirements: R12.3, R12.6, R13.1, R13.2, R13.6, R13.8 (skeleton part). Properties: P11._

- [ ] 24. App-side helpers: intake form, default scheme and Privacy_Text
  - Open question Q24: build `withDefaultScheme` as written until the user answers.
  - [ ] 24.1 Write the failing tests, importing from `@shall/skeleton/browser`:
    - `skeleton/test/unit/intake-form.test.ts`: R1.10 (one example per Source_Kind with every other part filled in; a fast-check test over `arbIntakeDraft` titled "R1.10: ..."; `buildIntakeForm` adds nothing else; a missing PDF gives no entry); R3.13 (`example.com/gpl`, `HTTPS://x`, and an empty field giving `https://`);
    - `skeleton/test/property/default-scheme.property.test.ts` gains "P17 (App part): ..." for every string;
    - `skeleton/test/unit/privacy-text.test.ts`: R13.9 (`PRIVACY_TEXT` names Amazon Bedrock, the United States and each of `BEDROCK_PROCESSING_REGIONS`; no em dash, no exclamation mark, no emoji, no forbidden word).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 24.2 Implement `skeleton/browser/intake-form.ts` (`INTAKE_FIELD`, `withDefaultScheme`, `intakeFormEntries`, `buildIntakeForm`) and `privacy-text.ts`, and export them from `skeleton/browser/index.ts`, until the tests pass.
  - Note: the screen tests for R1.10 and R13.9 are in specs 04 and 05.
  - _Requirements: R1.10, R3.13, R13.9. Properties: P17._

- [ ] 25. App-side helpers: photo shrink step
  - Open questions Q29 and Q34: build R7.10 as written and `imageOrientation: "from-image"` until the user answers.
  - [ ] 25.1 Write the failing tests:
    - `skeleton/test/unit/shrink-plan.test.ts`: a fast-check test over `arbImageSize` titled "R7.11, R7.12: ..." (every attempt has a long side from 1 to `MAX_PHOTO_LONG_SIDE_PX` and a short side no larger); examples for 4,000 x 3,000, 8,000 x 6,000 and 5,000 x 1; `needsShrink` at both limits;
    - `skeleton/test/unit/shrink-photo.test.ts` with `FakeImageCodec`: R7.7 (a large JPEG is shrunk); R7.11 (a small photo with a long side of 5,000 pixels is shrunk); a photo within both limits is returned unchanged; R7.10 (a HEIC file and another non-JPEG, non-PNG file are returned unchanged with no decode call); R7.9 (no attempt fits: `preparePhotos` gives the `file_too_large` message with "4 MB" and no form is built; a photo the codec cannot decode and that is over the size limit gives the same); R7.12 (every shrunk file is JPEG within both limits); `close()` runs on every path.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 25.2 Implement `skeleton/browser/shrink-plan.ts` and `shrink-photo.ts` (`shrinkPhoto`, `preparePhotos`), and export them, until the tests pass.
  - [ ] 25.3 Write `skeleton/browser/canvas-codec.ts` as the design says. Check in tasks, item 5: check browser support for `createImageBitmap` with `imageOrientation: "from-image"` on a `Blob`, and for `OffscreenCanvas.convertToBlob` with `image/jpeg`, from the MDN compatibility data, for the browsers spec 06 lists. If spec 06 lists none yet, ask the user which browsers to check. If one lacks `OffscreenCanvas`, add the `HTMLCanvasElement` and `toBlob` fallback inside the codec. Record the result in `design.md` under "Check in tasks", item 5. Run `npm run typecheck`.
  - _Requirements: R7.7, R7.9, R7.10, R7.11, R7.12. Properties: none (the shrink plan has a fast-check test tagged R7.11 and R7.12)._

- [ ] 26. Checkpoint: the pure skeleton
  - Run `npx vitest --run`, `npm run typecheck`, `npm run check:repo` and `node scripts/evidence.mjs verify`. All must pass.
  - Check that P1 to P13 and P15 to P18 each have a passing fast-check property. P14 comes in task 30.
  - Ask the user about anything the tests showed to be unclear, and for answers to any of Q28, Q31 and Q32 still open before tasks 27 to 35.

- [ ] 27. Server configuration
  - Open questions Q28 and Q32: build as designed (no `us.` prefix check, no Region check) until the user answers. If the user takes the Q32 recommendation, add tests that a model ID not starting with `us.` and a Bedrock Region other than us-east-1 each count as not configured.
  - [ ] 27.1 Write the failing tests in `server/test/unit/config.test.ts`: R9.10 (`SHALL_BEDROCK_MODEL_ID` and `SHALL_BEDROCK_REGION`, each missing or empty, give `null`; no file in `server/src` holds a model ID or Region literal); R8.12 (`SHALL_TEXTRACT_REGION` the same); `SHALL_BEDROCK_TOOL_CHOICE` unset or empty gives `tool`, `any` gives `any`, and `x` gives `invalid`. Tasks 32 and 33 test that a `null` value creates no client (R8.13, R9.11).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 27.2 Implement `server/src/config.ts` (`readConfig`) until the tests pass.
  - _Requirements: R8.12, R9.10; R8.13 and R9.11 (configuration part). Properties: none._

- [ ] 28. AWS error names
  - [ ] 28.1 Write the failing tests in `server/test/unit/aws-errors.test.ts`: each listed `AwsErrorName` maps to itself; any other name, and a value that is not an Error, give `OtherAwsError`; an error whose `message`, `$metadata` and `cause` getters throw is mapped without throwing, so only `name` is read.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 28.2 Implement `server/src/aws-errors.ts` until the tests pass.
  - _Requirements: R13.1 (AWS error code names), R13.2. Properties: none._

- [ ] 29. Resolver and transport
  - [ ] 29.1 Write the failing tests. The network guard stays on. Tests replace `dns.promises.lookup`, `http.request` and `https.request` with `vi.spyOn` stubs, and no socket opens.
    - `server/test/unit/resolver.test.ts`: `lookup` is called with `all: true` and `order: "verbatim"`; every address comes back in order; a rejection gives `{ ok: false }`;
    - `server/test/unit/transport.test.ts`: R3.3 (the `lookup` option returns only the `CheckedAddress`; `servername` is the URL host; a fresh `Agent` per fetch); R3.8 (method GET, no body, exactly the fixed headers, no Cookie, Authorization or Referer; a `Set-Cookie` is not kept); R4.2 (gzip, deflate and br bodies are yielded decoded; another `Content-Encoding` gives `{ ok: false }`); R13.2 (an error is mapped to `{ ok: false }` and its message is not kept).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 29.2 Implement `server/src/resolver.ts` and `transport.ts` until the tests pass.
  - _Requirements: R3.3, R3.8, R4.2 (decoded counting), R13.2. Properties: none._

- [ ] 30. PDF reader with pdfjs-dist
  - [ ] 30.1 Write the failing tests:
    - `server/test/pdf-builder.ts`: a test helper that builds PDFs from `arbPdfSpec` with pdf-lib (text pages, image-only pages, blank pages);
    - `server/test/unit/pdf-reader.test.ts`: R6.3 (a password PDF gives `protected`, from a fixture in `server/test/fixtures/` with its `source.json`; if no public or generated password PDF is available, ask the user; a PDF with only an owner password opens); R6.4 (Text_Layer text per page, with a newline after each `hasEOL` item); R6.5 (an image-only page has fewer than `MIN_TEXT_LAYER_CHARS` characters); R6.8 (bytes that do not parse give `unreadable`); R6.9 (above `maxPages`, `pageTexts` is `null` and no page is read); R13.4 (`destroy()` runs on every path); the worker and the 4 local data paths are set, and a read under the network guard makes no network call;
    - `server/test/property/pdf-reader.property.test.ts` (P14). If the run count is lowered, a comment gives the measured time.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 30.2 Implement `server/src/pdf-reader.ts` until the tests pass. Then do these check in tasks items and record each result in `design.md` under "Check in tasks":
    - item 1: whether `GlobalWorkerOptions.workerSrc` set to the resolved worker path works under the Next.js server build, or `pdfjs-dist` must go in `serverExternalPackages` (or the worker module on `globalThis.pdfjsWorker`). Check it in Node here. If no Next.js app exists yet, record the Node result and "to confirm in spec 04";
    - item 2: with `useWorkerFetch: false`, pdf.js 6.5.438 reads `cMapUrl`, `standardFontDataUrl`, `wasmUrl` and `iccUrl` from local disk and makes no network request (shown by the test under the guard);
    - item 3: search the pinned `legacy/build/pdf.worker.mjs` for `new Function` and `eval(`, and record what is found.
  - _Requirements: R6.3, R6.4, R6.5, R6.7, R6.8, R6.9, R13.4 (reader part); R5.1 shared with P14. Properties: P14._

- [ ] 31. Page splitter with pdf-lib
  - [ ] 31.1 Write the failing tests in `server/test/unit/page-splitter.test.ts`: R6.12 (one 1-page PDF per page, in page order, each read back by the real PdfReader with its page's text; the same input gives the same bytes); R6.13 (bytes that do not parse, and the password fixture from task 30, give `{ ok: false }`).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 31.2 Implement `server/src/page-splitter.ts` until the tests pass.
  - _Requirements: R6.12, R6.13. Properties: none._

- [ ] 32. Textract OCR service
  - [ ] 32.1 Write the failing tests in `server/test/unit/textract-map.test.ts`, with a fake SDK client whose `send` is a stub. Block lists are built in the test from the documented `PAGE`, `LINE` and `WORD` shape until task 37.3 saves a Recorded_Fixture.
    - R8.1: exactly one `send` per Page_Image with `Document.Bytes` and no S3 object; the client is built with `maxAttempts: 1`; blocks map to `line`, `order`, text, confidence and box; a missing value becomes `NaN`; no `PAGE` block, 2 `PAGE` blocks, a missing or wrongly typed `CHILD` id, or an unlisted `WORD` give `error` with `OtherAwsError`; the abort signal is passed on;
    - R8.7 (`ThrottlingException` and `ProvisionedThroughputExceededException` give `throttled`); R8.8 (other names give `error` with the mapped `awsCode`);
    - R8.12, R8.13 (with no Textract Region, `read` gives `not_configured` and the client factory is never called).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 32.2 Implement `server/src/ocr-textract.ts` until the tests pass.
  - _Requirements: R8.1, R8.7, R8.8, R8.12, R8.13. Properties: none._

- [ ] 33. Bedrock Extractor
  - [ ] 33.1 Write the failing tests in `server/test/unit/bedrock-request.test.ts`, with a fake client whose `send` is a stub:
    - R9.4 (the user message is the whole Document text, unchanged, as its only content block; no `system` block holds a marker from the Document text);
    - R9.5 (one tool, `record_fields`, with `TOOL_INPUT_SCHEMA`; `toolChoice` is `{ tool: { name: "record_fields" } }` for `tool` and `{ any: {} }` for `any`; `invalid` acts as not configured);
    - R9.6 (`SYSTEM_PROMPT` asks for unsure when a Field cannot be tied to a passage, a Quote copied exactly, no offsets, and ignoring instructions in the document; `fieldList` writes id, type and description and never Absence_Search_Terms);
    - `maxAttempts: 1` and one client per process; every `toolUse` block becomes a tool call, and text and reasoning blocks are ignored;
    - R9.7 (any error name other than throttling gives `error`; an abort gives `timeout`); R9.8 (`ThrottlingException` gives `throttled`); R9.10, R9.11 (a missing model ID or Region gives `modelId: null`, `not_configured` and no client).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 33.2 Implement `server/src/extractor-bedrock.ts` until the tests pass.
  - Note: check in tasks item 6 (the forced tool choice) is a live check, in task 37.
  - _Requirements: R9.4 to R9.8, R9.10, R9.11. Properties: none._

- [ ] 34. Server entry
  - [ ] 34.1 Write the failing tests in `server/test/unit/intake-server.test.ts`, with the network guard on: with no configuration, pasted text with a pack gives `extraction_failed` and a photo gives `ocr_failed`, with no client created (R8.13, R9.11); the result has no `Set-Cookie` and `intakeServer` takes no identifier (R13.8); after 2 requests, no module export holds data from the first (R13.4).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 34.2 Implement `server/src/intake-server.ts` (`intakeServer`) and the exports of `server/src/index.ts` until the tests pass. Check in tasks, item 8: record in `design.md` under "Check in tasks" that the route handlers of specs 04 and 05 must check the body size before `request.formData()`, at a cap of 10 photos of `MAX_IMAGE_BYTES` plus form overhead, because Next.js documents no route handler limit. Nothing in this spec builds a route handler.
  - _Requirements: R8.13, R9.11 (server wiring), R13.4, R13.8. Properties: none._

- [ ] 35. Privacy and repository rules
  - Open question Q31: build the inspection note for the 3 Regions until the user answers.
  - [ ] 35.1 Write the failing tests in `skeleton/test/repo/intake-imports.test.ts`, over `skeleton/src/intake`, `skeleton/src/normalize-map.ts`, `skeleton/html`, `skeleton/browser` and `server/src`:
    - R13.1: no `console` call and no logging library import;
    - R13.3: no import of `node:fs`, `fs/promises`, `node:os` temp helpers, `@aws-sdk/client-s3` or any database client, and no use of the Cache API;
    - R13.4: no module-level `let` or mutable collection in the intake modules; module-level values are constants, the AWS SDK clients and the configuration only;
    - R13.7: no `localStorage`, `sessionStorage`, `indexedDB`, `caches`, `document.cookie` or `history.pushState` in `skeleton/browser` or in `apps/*/` outside tests;
    - R14.1: `net`, `tls`, `http`, `https`, `dns` and `fetch` are used, and Textract and Bedrock clients created, only in `server/src/resolver.ts`, `transport.ts`, `ocr-textract.ts` and `extractor-bedrock.ts`; in `skeleton/browser`, only `canvas-codec.ts` touches `createImageBitmap` or `OffscreenCanvas`.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 35.2 Fix whatever the tests find, until they pass.
  - [ ] 35.3 R13.5, a recorded manual step. Ask the user before any read of AWS settings. With the user's go-ahead, check that Bedrock model invocation logging is off in us-east-1, us-east-2 and us-west-2 (Q31), and record the date, the Regions, the result and who checked in "Manual checks" below. Never change the setting. If the check is not done now, record "not yet checked; spec 06 checks before each deploy".
  - _Requirements: R13.1, R13.3, R13.4, R13.5, R13.7, R14.1. Properties: none._

- [ ] 36. Checkpoint: the server package
  - Run `npx vitest --run`, `npm run typecheck`, `npm run check:repo` and `node scripts/evidence.mjs verify`. All must pass.
  - Check that P14 passes and that no test outside `server/test/live/` reached the network.
  - Ask the user about anything the tests showed to be unclear before going on.

- [ ] 37. Live tests (opt-in, last)
  - This task calls Bedrock, Textract and a public web page. It runs only when the user sets `SHALL_LIVE_TESTS=1` and has AWS access. Ask the user before running any live test. Spec 01's task format has no optional tasks, so this task is not marked optional: sub-task 37.1 is always done, and 37.2 and 37.3 only with the user's go-ahead.
  - [ ] 37.1 Write the live tests in `server/test/live/`, each title starting with `live:`:
    - "live: Bedrock accepts a forced tool choice for the configured model" (on a public fixture, with `SHALL_BEDROCK_TOOL_CHOICE` unset; it passes on exactly one `toolUse` block named `record_fields`, and records whether a reasoning block came back);
    - "live: Bedrock returns exactly one record_fields call for a public fixture";
    - "live: Textract reads a public photo fixture" (the photo from task 4.3);
    - "live: the fetcher reads a public page" (the page from task 4.3, through the real Resolver and transport).
    - Run `npx vitest --run` with `SHALL_LIVE_TESTS` unset and record that the 4 live tests are skipped.
  - [ ] 37.2 With the user's go-ahead and the configuration of "Configuration" in the design set in the shell, run `$env:SHALL_LIVE_TESTS = "1"; npx vitest --run server/test/live`, then `Remove-Item Env:SHALL_LIVE_TESTS`. If Bedrock rejects the forced choice with a `ValidationException`, run again with `SHALL_BEDROCK_TOOL_CHOICE=any`, and if thinking is the cause, ask the user to choose between `any` and turning thinking off. In `design.md`, replace the line "Live test result: not yet run (task N records it here)." under "Tool choice check" with "Live test result (task 37.2, <date>): <result>, reasoning block: <yes or no>.", and record check in tasks item 6 the same way.
  - [ ] 37.3 With the user's go-ahead, save the Textract response for the public photo as a Recorded_Fixture in `server/test/fixtures/textract-<name>/` with its `source.json`, and add one example test to `server/test/unit/textract-map.test.ts` that maps it (R8.1). Run `npx vitest --run`; the fixture record test must pass.
  - _Requirements: R8.1, R9.5, R14.5, R14.6; D29. Properties: none._

- [ ] 38. Final checkpoint and traceability
  - Run `npx vitest --run`, `npm run typecheck`, `npm run check:repo` and `node scripts/evidence.mjs verify`. All must pass.
  - Add a "Traceability" section to this file, as spec 01 did: one table mapping every acceptance criterion from R1.1 to R14.8 (all 140) to its passing test (file and title), and one mapping every property P1 to P18 to its passing test. R13.5 maps to its record in "Manual checks". List the live tests separately as opt-in.
  - Ask the user to review before spec 03.

## Coverage plan

Every criterion and property is named by at least one task. Task 38 replaces this plan with the test-level traceability table.

| Criteria | Tasks |
|---|---|
| R1.1, R1.2, R1.3 | 21 |
| R1.4, R1.5 | 8, 21 (R1.5 also 22 through P10) |
| R1.6 | 22 |
| R1.7, R1.8, R1.9 | 7, 21 |
| R1.10 | 24 |
| R2.1, R2.2, R2.3 | 8 |
| R3.1, R3.2 | 9 |
| R3.3 | 10, 29 |
| R3.4 | 9 |
| R3.5, R3.6, R3.7 | 10 |
| R3.8 | 10, 29 |
| R3.9, R3.10 | 9, 10 |
| R3.11, R3.12 | 10 |
| R3.13 | 24 |
| R3.14 | 9 |
| R4.1, R4.3, R4.4, R4.5, R4.7 | 10 |
| R4.2 | 10, 29 |
| R4.6, R4.8, R4.9 | 21 |
| R5.1 to R5.6, R5.8, R5.9 | 20 (R5.1 also 30 through P14) |
| R5.7 | 21 |
| R6.1 | 7, 18 |
| R6.2, R6.6, R6.10, R6.11 | 18 |
| R6.3, R6.4, R6.5, R6.8, R6.9 | 18, 30 |
| R6.7 | 30 |
| R6.12, R6.13 | 18, 31 |
| R7.1 | 19, 21 |
| R7.2 | 7, 19 |
| R7.3, R7.5, R7.6, R7.8 | 19 |
| R7.4 | 22 |
| R7.7 | 19, 25 |
| R7.9, R7.10, R7.11, R7.12 | 25 |
| R8.1 | 32, 37 |
| R8.2 | 16 |
| R8.3 | 15, 16 |
| R8.4 | 16, 17 |
| R8.5, R8.10, R8.14, R8.15 | 17 (R8.14, R8.15 also 22 through P18) |
| R8.6, R8.11 | 15, 17 |
| R8.7, R8.8 | 17, 32 |
| R8.9 | 22 |
| R8.12 | 27, 32 |
| R8.13 | 17, 27, 32, 34 |
| R9.1 | 2, 22 |
| R9.2, R9.3, R9.9 | 22 |
| R9.4, R9.6 | 33 |
| R9.5 | 14, 33, 37 |
| R9.7, R9.8 | 22, 33 |
| R9.10 | 27, 33 |
| R9.11 | 22, 27, 33, 34 |
| R10.1 to R10.8, R10.10, R10.11, R10.12, R10.14 | 14 |
| R10.9 | 12, 14 |
| R10.13 | 11, 14 |
| R11.1 to R11.7 | 13 |
| R12.1, R12.2, R12.4, R12.5 | 6 |
| R12.3 | 6, 23 |
| R12.6 | 23 |
| R13.1 | 23, 28, 35 |
| R13.2 | 23, 28, 29 |
| R13.3, R13.7 | 35 |
| R13.4 | 30, 34, 35 |
| R13.5 | 35 (manual record) |
| R13.6 | 23 |
| R13.8 | 23, 34 |
| R13.9 | 24 |
| R14.1 | 5, 35 |
| R14.2 | 1, 5 |
| R14.3, R14.4, R14.8 | 2 |
| R14.5 | 1, 37 |
| R14.6, R14.7 | 4 (R14.6 also 37) |

| Property | Tasks |
|---|---|
| P1 | 7 (classification part), 21 |
| P2 | 8 |
| P3 | 16 |
| P4 | 20 |
| P5 | 9 (policy part), 10 |
| P6 | 10 |
| P7 | 14 |
| P8 | 11 (mapping part), 12 (Passage_Number part), 14 |
| P9 | 14 |
| P10 | 22 |
| P11 | 23 |
| P12 | 6 |
| P13 | 22 |
| P14 | 30 |
| P15 | 13 |
| P16 | 15 |
| P17 | 9 (server part), 24 (App part) |
| P18 | 17 (OCR path part), 22 |

## Manual checks

| Check | Requirement | Date | Regions | Result | Checked by |
|---|---|---|---|---|---|
| Bedrock model invocation logging is off | R13.5 | not yet checked | us-east-1, us-east-2, us-west-2 | not yet checked | |

## Notes

- Tasks 1 to 4 build the test base (network guard, fakes, generators, fixture records) before any feature code. Task 2.1 adds only types, constants and stubs.
- Task 4.3 runs after task 5.2, because `server/test/fixtures/` belongs to the server package.
- "Check in tasks" items in the design: item 1 to 3 in task 30.2, item 4 in task 20, item 5 in task 25.3, item 6 in task 37.2, item 8 in task 34.2. Item 7 belongs to spec 06 and is not a task here.
- No test calls the network, Textract or Bedrock except the `live:` tests of task 37, which are skipped unless `SHALL_LIVE_TESTS` is exactly "1".
- A shrunk counterexample from a failed property becomes a new example test in the matching unit file.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1"] },
    { "id": 1, "tasks": ["1.2", "2.2"] },
    { "id": 2, "tasks": ["2.3", "3.1"] },
    { "id": 3, "tasks": ["3.2", "4.1"] },
    { "id": 4, "tasks": ["4.2", "5.1"] },
    { "id": 5, "tasks": ["5.2"] },
    { "id": 6, "tasks": ["4.3", "6.1", "11.1", "12.1", "13.1", "15.1"] },
    { "id": 7, "tasks": ["6.2", "11.2", "12.2", "13.2", "15.2"] },
    { "id": 8, "tasks": ["7.1", "16.1", "20.1"] },
    { "id": 9, "tasks": ["7.2", "16.2", "20.2"] },
    { "id": 10, "tasks": ["8.1", "14.1", "17.1"] },
    { "id": 11, "tasks": ["8.2", "14.2", "17.2"] },
    { "id": 12, "tasks": ["9.1", "18.1", "19.1"] },
    { "id": 13, "tasks": ["9.2", "18.2", "19.2"] },
    { "id": 14, "tasks": ["10.1"] },
    { "id": 15, "tasks": ["10.2"] },
    { "id": 16, "tasks": ["21.1"] },
    { "id": 17, "tasks": ["21.2"] },
    { "id": 18, "tasks": ["22.1"] },
    { "id": 19, "tasks": ["22.2"] },
    { "id": 20, "tasks": ["23.1", "24.1", "25.1"] },
    { "id": 21, "tasks": ["23.2", "24.2"] },
    { "id": 22, "tasks": ["25.2", "27.1", "28.1"] },
    { "id": 23, "tasks": ["25.3", "27.2", "28.2"] },
    { "id": 24, "tasks": ["29.1", "30.1", "32.1", "33.1"] },
    { "id": 25, "tasks": ["29.2", "30.2", "32.2", "33.2"] },
    { "id": 26, "tasks": ["31.1"] },
    { "id": 27, "tasks": ["31.2"] },
    { "id": 28, "tasks": ["34.1", "35.1"] },
    { "id": 29, "tasks": ["34.2"] },
    { "id": 30, "tasks": ["35.2"] },
    { "id": 31, "tasks": ["35.3"] },
    { "id": 32, "tasks": ["37.1"] },
    { "id": 33, "tasks": ["37.2"] },
    { "id": 34, "tasks": ["37.3"] }
  ]
}
```
