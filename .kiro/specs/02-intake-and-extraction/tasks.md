# Implementation Plan: 02-intake-and-extraction

## Overview

Test first. In every task, write the failing tests, run `npx vitest --run` and record the failing run, then write the code until they pass. Never start watch mode. Record the failing run as one "Failing run:" line under the test sub-task, with the date, the number of failing tests and the test files. The Vitest reporter logs failing `P<n>:` and `P<n> (label):` tests to `.kiro/EVIDENCE.md` by itself; never edit that file by hand. Requirement and property IDs refer to `requirements.md` (revision 10). Design references are to `design.md` (revision 12). Property test titles start with `P<n>:` or `P<n> (label):`, and the evidence reporter logs both forms. Example test titles start with `R<n>.<m>:`. Each property that takes a Rule_Pack runs against generated packs and every pack from `loadPacksForTests`. Unit and property tests never call the network, Textract or Bedrock.

This file follows D52: it holds no literal U+2013 EN DASH, U+2014 EM DASH or U+2212 MINUS SIGN character. It writes each by name in brackets, for example "$50,000[U+2013]60,000" and "[U+2212]5". A "-" in this file is always U+002D HYPHEN-MINUS. Tests and generators build these characters, and U+00A0, U+0085, U+2028, U+3000 and U+FEFF, with escapes such as `"\u2013"`, `"\u2212"`, `"\u00A0"` and `"\uFEFF"`, never as literals.

## Open questions

There are none. Q36 and Q37 are decided as D53 and D55 in `requirements.md` revision 4, D62 and D63 are recorded in revision 5, and D64 is recorded in revision 6. The tasks below build those decisions.

## Test infrastructure

Nov 20, 2026. Two spec 01 property tests failed only under load. Vitest's default test timeout is 5,000 ms, and with no worker cap it starts up to 21 workers on this 22-logical-CPU machine, which had about 3.6 GB of free memory. The test "generated cases reach every verdict, so P2, P5 and P8 are not vacuous" in `skeleton/test/property/engine-report.property.test.ts` takes about 5.2 s in a full run and timed out in 1 of 4 runs. The P12 `property_failure` entry at 2026-11-20T05:06:12Z has no seed line, unlike every fast-check counterexample entry, so it was most likely a timeout too.

The fixes are these. The evidence reporter adds a `cause: timeout` field to a failed property with no seed whose error says "Test timed out". `vitest.config.ts` sets `testTimeout` to 20000 and `maxWorkers` to 4. The one slow test gets its own 30000 ms timeout and keeps all 2,000 samples. A manual evidence note records that the P12 entry was most likely a timeout.

Failing run: Nov 20, 2026, 1 failing test in scripts/test/evidence-reporter.test.ts (the timeout case had no `cause: timeout` field; the seed case and the no-seed, no-timeout case already pass and guard the current output). Failing run: Nov 20, 2026, 1 failing test in scripts/test/evidence.test.ts (`appendEntry` threw "field "cause" is not allowed for property_failure").

Nov 20, 2026. The evidence reporter's title match was widened to `/^P\d+(?: \([^)]*\))?:/` because 11 titles of the `P<n> (label):` form could never be logged. Failing run: Nov 20, 2026, 2 failing tests in scripts/test/evidence-reporter.test.ts (the "P5 (policy part): x" and "P17 (server part, trim and no scheme): x" cases wrote no entry; the 4 cases that must not be logged already pass).

## Tasks

- [x] 1. Network guard and live-test gate
  - [x] 1.1 Write the failing tests:
    - `skeleton/test/repo/network-guard.test.ts` (R14.2): in a test whose title does not start with `live:`, each of `globalThis.fetch`, `net.connect`, `net.createConnection`, `tls.connect`, `http.request`, `http.get`, `https.request`, `https.get`, `dns.lookup` and the `dns.promises` lookups throws `NetworkBlockedError`, through the default import and through ESM named imports;
    - `skeleton/test/repo/live-gate.test.ts` (R14.5): runs a small test file with one `live:` test in a child `npx vitest --run` process and reads its JSON report. The `live:` test is skipped with `SHALL_LIVE_TESTS` unset, "0", "true" and " 1", and runs only with "1". While it runs the guard is lifted, and the next test has the guard back.
    - Run `npx vitest --run` and record the failing run.
    - Failing run: Nov 19, 2026, 5 failing tests and 1 failing file (`skeleton/test/repo/live-gate.test.ts`, 5 tests; `skeleton/test/repo/network-guard.test.ts` fails to load because `skeleton/test/setup/no-network.ts` does not exist), 208 spec 01 tests passing.
  - [x] 1.2 Write `skeleton/test/setup/no-network.ts` as "Network guard" in the design says (replace the functions, call `module.syncBuiltinESMExports()`, a `beforeEach` that reads the title, an `afterEach` that restores the guard). Add it to `setupFiles` in `vitest.config.ts`. Run until the tests pass, and check that every spec 01 test still passes.
  - _Requirements: R14.2, R14.5. Properties: none (supports every property test)._

- [x] 2. Port types, limits, the fakes and the network guard extension
  - [x] 2.1 Scaffold, with no feature code: `skeleton/src/intake/ports.ts` and `log.ts` with the types of "Data Models", `limits.ts` with the constants of "Limits" in the design, and `skeleton/browser/shrink-photo.ts` with only the `ImageCodec` and `DecodedImage` interfaces and stub functions that throw "not implemented".
  - [x] 2.2 Write the failing tests in `skeleton/test/unit/fakes.test.ts`:
    - R14.3: `FakeExtractor` gives, per declared Field, found with a chosen value and Quote, absent, unsure, a duplicate claim or a missing claim; any subset of Fields unsure, including none and all; an unparseable output, no tool call, more than one tool call, a claim for an undeclared Field, a claim with no field name or a non-string field name; `error`, `throttled`, `not_configured`, and a delay past `EXTRACTION_TIMEOUT_MS` under Vitest fake timers; it records each call's text and Field declarations;
    - R14.4: `FakeResolver` returns any IPv4 or IPv6 list for any host, or a failure, and records each host; `FakeTransport` returns, per URL and address, the chosen status, Location, content type, body chunks and delay, and records address, URL, method, headers and body;
    - R14.8: `FakeOcrService` returns, per Page_Image, chosen words (any text, confidence, box, line and order, including out-of-range values), no words, `throttled`, `error`, `not_configured` or a delay past `OCR_PAGE_TIMEOUT_MS`, and records each Page_Image in call order;
    - `FakePdfReader`, `FakePageSplitter`, `FakeImageCodec` and `FakeClock` return scripted results and record their calls, as the "Fakes" table in the design says. `FakeImageCodec` gives, per attempt, an encoded Blob of a chosen size and first bytes, with or without an APP1 Exif segment, or `null`;
    - `RecordingBody` is an `IntakeBody` that holds a chosen RawIntakeRequest and records each `read` call, as the "Fakes" table in the design says. It has 3 variants, and each records the call: the readable variant returns the request; the throwing variant throws from `read` before it returns; the rejecting variant returns a promise that rejects. The tests check each variant's behaviour and its recorded call count. Task 34 uses them for R1.11, R1.12 and P19: under an invalid configuration no `read` is recorded, so a test sees at once if the body was read, and under a valid one the throwing and rejecting variants give `unreadable_file`;
    - `skeleton/test/repo/network-guard.test.ts` gains the cases of "Network guard" in the design (R14.2), each titled "R14.2: ...", one test per function and owner (with `it.each`), each in a test whose title does not start with `live:`. A promise function is called inside an `async` wrapper, so a throw and a rejection both count, and each test expects `NetworkBlockedError`:
      - `net.Socket.prototype.connect`, through `new net.Socket().connect({ host: "192.0.2.1", port: 9 })`. 192.0.2.1 is in TEST-NET-1 (RFC 5737) and is not routed. The test adds an `error` listener and calls `socket.destroy()` in a `finally`, so if the guard is missing the connect attempt ends at once, no data is sent, and the test fails because no `NetworkBlockedError` was thrown;
      - `dns.lookupService`, `dns.promises.lookupService` and `lookupService` on the `node:dns/promises` default import, each called with the address "not-an-ip" and port 9. If the guard is missing, Node refuses the address with its own argument error before it asks the system resolver anything, so no query leaves the machine, and the test fails because the error is not a `NetworkBlockedError`;
      - every resolve function and `reverse` on each of the 5 owners of the design: `dns`, `dns.promises`, the `node:dns/promises` default import, `dns.Resolver.prototype` and `dns.promises.Resolver.prototype`. For the 2 prototypes the test calls the method on a new Resolver instance built with `{ timeout: 100, tries: 1 }`, so the check holds wherever the method is defined. Resolve functions get the name "localhost" and `reverse` gets "192.0.2.1". So that no query can reach a real DNS server if the guard is missing, a `beforeAll` saves the servers of `dns`, `dns.promises` and each test Resolver with `getServers()`, sets each to `["192.0.2.1:9"]` with `setServers` (which the guard leaves alone), and checks with `getServers()` that the change took effect; an `afterAll` puts the saved servers back. Each Resolver instance is cancelled with `cancel()` after its test. A missing guard then sends at most one packet to the unroutable 192.0.2.1 port 9, and the test fails;
      - for each of the 5 owners, "R14.2: the derived resolve names on <owner> equal the named list": the test holds its own fixed list of the 15 names measured on Node 24.13.1 (`resolve`, `resolve4`, `resolve6`, `resolveAny`, `resolveCaa`, `resolveCname`, `resolveMx`, `resolveNaptr`, `resolveNs`, `resolvePtr`, `resolveSoa`, `resolveSrv`, `resolveTlsa`, `resolveTxt`, `reverse`), derives the names with its own code (every own property name from `Object.getOwnPropertyNames` whose value is a function and which starts with "resolve" or equals "reverse"), and checks that the 2 are equal as sets. So a name that a Node version adds or removes fails a test, and a person must update the list and the design;
      - the existing cases stay, and the cases above are added beside them.
    - Run `npx vitest --run` and record the failing run.
    - Failing run: Nov 19, 2026, 79 failing tests and 2 failing files (`skeleton/test/repo/network-guard.test.ts`, 79 tests: `net.Socket.prototype.connect`, the 3 `lookupService` cases and the 75 resolve and `reverse` cases; `skeleton/test/unit/fakes.test.ts` fails to load because `skeleton/test/fakes/clock.ts` and the other fakes do not exist), 239 tests passing (the 234 earlier tests and the 5 new derived-names tests, which check Node, not the guard).
  - [x] 2.3 Implement `skeleton/test/fakes/` (`resolver.ts`, `transport.ts`, `ocr.ts`, `extractor.ts`, `pdf.ts`, `clock.ts`, `codec.ts`, `body.ts`) until the fakes tests pass. No fake opens a connection. Then extend `skeleton/test/setup/no-network.ts` as "Network guard" in the design says, until the network guard tests pass:
    - add the fixed entries `net.Socket.prototype.connect`, `dns.lookupService`, `dns.promises.lookupService` and `lookupService` on the `node:dns/promises` default import to `GUARDED`, keeping every module-level entry so a blocked call names the function the code called;
    - at load time, derive one entry for each resolve name and `reverse` on each of the 5 owners, with `Object.getOwnPropertyNames`, labelled with the owner path and the name, such as `dns.Resolver.prototype.resolve4`;
    - the error message names only the blocked function, never an argument (R13.2); call `module.syncBuiltinESMExports()` after each install and each lift; save the real functions once, on `globalThis`, before the first install; lifting for a `live:` test puts back every fixed and derived entry, and `afterEach` installs them again; never replace `net.Socket`, a Resolver class or any other constructor, and leave `cancel`, `getServers`, `setServers` and `setLocalAddress` alone;
    - check in tasks, item 9: run the whole suite with `npx vitest --run` under the default pool (`forks`, since `vitest.config.ts` sets no `pool`) and once with `npx vitest --run --pool=threads`. Record both results in `design.md` under "Check in tasks", item 9, with the date, the Node and Vitest versions, the number of passing tests, and that no run failed with a `NetworkBlockedError` from Vitest or Node internals. Confirm there again that the derived names on each owner equal the 15 names in "Network guard". If either run fails with such an error, stop and ask the user;
    - check that `skeleton/test/repo/live-gate.test.ts` and every spec 01 test still pass.
  - _Requirements: R14.2 (the extended guard), R14.3, R14.4, R14.8; R9.1 (the Extractor interface shape); supports R1.11 and R1.12. Properties: none directly (P13 relies on the FakeExtractor marking Fields unsure, and P19 on `RecordingBody`)._

- [x] 3. Shared generators
  - [x] 3.1 Write the failing tests in `skeleton/test/unit/arbitraries-intake.test.ts`, titled "Generators: ...":
    - `arbNonPublicAddress` reaches every range of R3.4, including 192.0.0.0/24, 2001::/32, 64:ff9b:1::/48 and 100::/64, and every embedded IPv6 form (mapped, compatible, NAT64, 6to4). It keeps its own copy of the R3.4 range list, so tests do not reuse the code's list;
    - `arbIpLiteral` gives decimal, octal, hexadecimal, short and bracketed forms;
    - `arbRawIntakeRequest` gives no field, an empty file list, a present but empty text field, 2 or more PDFs, and a PDF with photos;
    - `arbWhiteSpaceRun` gives runs of 1 or more White_Space characters and reaches each of U+0020, tab, line feed, U+0085, U+00A0, U+2028 and U+3000; every character it gives matches `/\p{White_Space}/u`, and it never gives U+FEFF;
    - `arbNoSchemeText` gives a tab inside the scheme, a U+FEFF before the scheme, and "scheme:" with no "//", with any `arbWhiteSpaceRun` at either end. After a White_Space_Trim oracle written in the test from the Glossary (it removes characters matching `/\p{White_Space}/u` at each end and keeps every other character), it never matches the regex literal `/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//` (written in the test, not imported as `SCHEME_PREFIX_RE`). It no longer gives a valid address after leading White_Space, because the server trims that (D57);
    - `arbAddressText` reaches any string, a leading and a trailing `arbWhiteSpaceRun`, U+FEFF at either end, mixed letter case in "http" and "https", other schemes followed by "://", "host:port" forms such as "localhost:8080", and "scheme:" with no "//";
    - `arbGoodConfig` gives environment maps for `readConfig` with `SHALL_BEDROCK_MODEL_ID` starting with "us.", `SHALL_BEDROCK_REGION` "us-east-1", a set `SHALL_TEXTRACT_REGION`, and `SHALL_BEDROCK_TOOL_CHOICE` unset, empty, "tool" or "any";
    - `arbBadConfig` reaches each fault of R1.11 and R9.11 to R9.13 alone and in combination: a missing or empty model ID, Bedrock Region or Textract Region, a model ID without "us." (such as "US." or "global."), a Bedrock Region other than "us-east-1" (such as "us-west-2" or "us-east-1 " with a trailing space), and a tool choice other than "tool" or "any" (such as "Tool", "none" or " tool"); every map it gives has at least one fault, checked by an oracle in the test;
    - `arbPhotoList` gives 1 to 2 times `MAX_OCR_PAGES` photos, reaching both ends, each with a JPEG, PNG, HEIC or other header and a size at most or above `MAX_IMAGE_BYTES`; no photo has a `%PDF-` header; it also mixes in 0 or more files that start with `%PDF-`, at any position and of any size, including sizes above `MAX_IMAGE_BYTES`, and keeps them apart in the generated value, so a test can run the list with and without them (D63, for P20);
    - `arbOcrBox` reaches 0, 1, `0 - OCR_BOX_TOLERANCE`, `1 + OCR_BOX_TOLERANCE` and their neighbouring doubles, and sums exactly at 1 and at `1 + OCR_BOX_TOLERANCE`;
    - `arbQuotePlacement` gives each kind (once, twice, overlapping twice, one letter changed, blank after normalization, cut digit run);
    - `arbNumberContext` gives the ranges "a-b", "a - b" and "a -b", each with U+002D and with U+2013, with any `arbWhiteSpaceRun` in place of each space; digit runs joined by U+002D, such as "555-1234" and "2026-11-19"; a leading U+002D, U+2013 or U+2212 at the Span start, just outside the Span, after a letter or punctuation, after a U+FEFF, and after only White_Space of the Span (such as "  -5" or "[U+00A0]-5"); and U+2212 between 2 digit runs, with or without White_Space around it. The test checks that every dash and minus character the generator gives comes from an escape, by reading the generator source for the literal characters U+2013 and U+2212 and finding none;
      - Superseded in part by D67 (requirements revision 9): a run after the sign and White_Space is a Passage_Number.
    - `arbOcrFailurePlan` gives each failure kind and every first failing page from 1 to `MAX_OCR_PAGES`, including a page of blank words with one bad box and a page of only blank words;
    - `arbMarker` never occurs in the fixed Error_Message texts.
    - Run `npx vitest --run` and record the failing run.
    - Failing run: Nov 19, 2026, 36 failing tests and 1 failing file (`skeleton/test/unit/arbitraries-intake.test.ts`, 36 tests: every generator is missing from `skeleton/test/arbitraries.ts`, and the source scan cannot open `skeleton/test/arbitraries-intake.ts`), 346 tests passing (the 345 earlier tests and the new check that the test's own R3.4 range list matches `requirements.md`).
    - Test fix (Nov 19, 2026, during 3.2): `esc` in the arbNumberContext shape test escaped "-" as "\\-", which is invalid in a u-mode RegExp; it now leaves "-" as it is. No check was weakened.
  - [x] 3.2 Write `skeleton/test/arbitraries-intake.ts` with every generator listed under "Generators" in the design, `arbWhiteSpaceRun`, `arbGoodConfig`, `arbBadConfig` and `arbPhotoList` included, and re-export it from `skeleton/test/arbitraries.ts`. Build every U+2013, U+2212, U+00A0, U+0085, U+2028, U+3000 and U+FEFF character with an escape. `arbPdfSpec` gives page texts only; task 30 builds PDFs from it.
  - _Requirements: supports R1.11, R3.4, R3.13, R3.14, R7.15 (with D63), R8.11, R8.16, R9.11 to R9.13, R10.9, R14.3. Properties: generators for P1 to P20._

- [ ] 4. Fixture layout and fixture records
  - [x] 4.1 Write the failing tests in `skeleton/test/repo/fixtures-record.test.ts`:
    - R14.6, on in-memory folder layouts: a fixture folder with no `source.json` fails; a missing or malformed `sourceUrl`, a `retrieved` that is not a real YYYY-MM-DD date or is after today, and a missing `changed` each fail;
    - R14.7: a text fixture with an email address, a phone number or a street address pattern fails; `changed: true` with an empty `changeNote` fails;
    - on the real repository: every folder under `skeleton/test/fixtures/intake/` and `server/test/fixtures/` passes, a missing root counts as no fixtures, and `skeleton/test/fixtures/packs/` is outside the rule.
    - Run `npx vitest --run` and record the failing run.
    - Failing run: Nov 19, 2026, 1 failing file (`skeleton/test/repo/fixtures-record.test.ts`, 28 tests, fails to load because `skeleton/test/repo/fixture-records.ts` does not exist), 40 files and 382 existing tests passing.
    - Test fix (Nov 19, 2026, during 4.2): "R14.6: each folder is checked on its own" sorted the received pairs but not the expected ones, so the expected order did not match the default string sort; both sides are now sorted the same way. No check was weakened.
  - [x] 4.2 Implement the checker as a test helper, `skeleton/test/repo/fixture-records.ts`, until the tests pass.
  - [ ] 4.3 After task 5.2, ask the user to approve the public documents to save: 1 public web page (a posted General Price List or a public job posting), 1 public PDF with a text layer, and 1 photo of a printed public document. Save each in its own folder with `source.json` (source URL, retrieval date). Replace any personal data with a fixed placeholder and set `changed` and `changeNote`. Run `npx vitest --run` and confirm the fixture record test passes.
  - _Requirements: R14.6, R14.7._

- [x] 5. Workspace: server package, skeleton subpaths and dependencies
  - [x] 5.1 Write the failing tests in `skeleton/test/repo/workspace.test.ts`:
    - the root `package.json` workspaces are exactly `skeleton` and `server`;
    - `@shall/skeleton` exports the subpaths `@shall/skeleton/html` and `@shall/skeleton/browser`, and spec 01's exports still resolve;
    - `skeleton/src` imports no package; `skeleton/html` imports only `parse5`; nothing under `skeleton/` imports `@shall/server`; `skeleton/browser` imports only from `skeleton/src`, by relative path or through `@shall/skeleton` (the design's `intake-form.ts` imports `whiteSpaceTrim`, `SCHEME_PREFIX_RE` and `HTTP_PREFIX_RE` from `@shall/skeleton`, and `shrink-photo.ts` imports `firstPhotoError`, `photoCheckError` and `SIZE_STEP_DEFERRED` from it), and no other package;
    - `server/package.json` has name `@shall/server`, `private: true` and licence Apache-2.0, and exact versions (no `^` or `~`) for `pdfjs-dist` 6.5.438, `pdf-lib` 1.17.1, `@aws-sdk/client-textract`, `@aws-sdk/client-bedrock-runtime` and `server-only`; none of these appears in any other `package.json`;
    - `server/src/index.ts` starts with `import "server-only"`, and under Vitest `server-only` resolves to `skeleton/test/setup/empty.ts`;
    - `network-guard.test.ts` gains 2 cases: `send` on a `TextractClient` and on a `BedrockRuntimeClient`, with dummy credentials, fails with `NetworkBlockedError` (R14.2).
    - Run `npx vitest --run` and record the failing run.
    - Failing run: Nov 20, 2026, 17 failing tests in 2 files (`skeleton/test/repo/workspace.test.ts`, 15 tests: no `server` workspace, no `./html` and `./browser` exports, no parse5 pin, no `skeleton/html` files, no `server/package.json`, no `server/src/index.ts`, no `server-only` alias; `skeleton/test/repo/network-guard.test.ts`, 2 tests: the AWS SDK packages are not installed), 419 tests passing. Run with `--maxWorkers=4`: the default worker count failed to start workers on this machine (spawn error, exit code 3221225773, with about 3.6 GB of RAM free), which is not a test result.
  - [x] 5.2 Make the changes until the tests pass:
    - add `server` to the workspaces; add the `./html` and `./browser` exports to `skeleton/package.json`, with `skeleton/html/index.ts` and `skeleton/browser/index.ts` as stubs; add `parse5` to `skeleton/package.json` at the exact version the design cites;
    - create `server/package.json`, `server/src/index.ts` (with `import "server-only"`) and stub files for the modules in "Server package" in the design;
    - add `server` to `tsconfig.json`; in `vitest.config.ts` add `server/test/**/*.test.ts` to `include` and alias `server-only` to `skeleton/test/setup/empty.ts`;
    - run `npm install`.
    - Run `npx vitest --run`, `npm run typecheck` and `npm run check:repo`. All must pass.
  - _Requirements: R14.1 (network and AWS code sits in the server package only), R14.2 (SDK calls blocked); D3, D17, D27. Properties: none._

- [x] 6. Limits and error messages
  - [x] 6.1 Write the failing tests:
    - `skeleton/test/unit/limits.test.ts`: "Limits: ..." each constant equals the Limits table; `MAX_IMAGE_BYTES` is below `TEXTRACT_SYNC_MAX_BYTES`; `MAX_PHOTO_LONG_SIDE_PX` is below 10,000;
    - `skeleton/test/unit/intake-errors.test.ts`: R12.1 (`MESSAGES` equals the 24-row table of R12.1, read from `requirements.md` so the text is not retyped, with "200,000", "4 MB", "50", "10" and "5 MB" filled in from the named constants; "R12.1 (D61): ..." `service_not_configured` gives exactly the D61 text of the R12.1 table, read from `requirements.md` in the same way and not retyped, which is "Shall cannot read documents right now, because its reading service is not set up. Nothing in your document caused this.", and names no setting, Region or model; "R12.1 (D64): ..." `unreadable_request` gives exactly the text of its row in the R12.1 table, read from `requirements.md` in the same way and not retyped, and names no file; "R12.1 (D64): ..." the `unreadable_file` text is unchanged, compared with its row of the R12.1 table read from `requirements.md`); R12.2 (one example per code; `RETRYABLE` holds exactly the 5 codes `fetch_timeout`, `service_busy`, `ocr_failed`, `extraction_failed` and `unreadable_request`; "R12.2 (D64): ..." `unreadable_request` is retryable; `service_not_configured` is not retryable); R12.4 (`formatCount` and `formatMb` examples: 1,048,576 bytes gives "1", 1,572,864 gives "1.5", 1,153,434 gives "1.1"); R12.5 (the `IntakeErrorCode` union in `ports.ts` and the table each hold exactly 24 codes, `unreadable_request` included, each code appears once in the table, and the codes named in Requirements 1 to 11 of `requirements.md`, read from the file, are exactly the table's codes; task 38 checks that each code is returned by at least one path test, from the list of test titles);
    - `skeleton/test/property/intake-errors.property.test.ts` (P12): for every one of the 24 codes, `service_not_configured` and `unreadable_request` included, and generated constant values, no em dash, no exclamation mark, no emoji, no forbidden word from spec 01's `words.ts`, digits with comma groups, MB whole or rounded down to 1 decimal place.
    - Run `npx vitest --run` and record the failing run.
    - Failing run: Nov 20, 2026, 2 failing files and no failing test (`skeleton/test/unit/intake-errors.test.ts` and `skeleton/test/property/intake-errors.property.test.ts` each fail to load because `skeleton/src/intake/intake-errors.ts` does not exist), 459 tests passing (the 440 earlier tests and the 19 new tests in `skeleton/test/unit/limits.test.ts`, which pass already because `limits.ts` exists from task 2.1). A first run had 1 failing limits test, a miscount in the test (16 rows in place of the table's 15); the test was fixed and no check was weakened.
    - Test fix (Nov 20, 2026, during 6.2): `cases` in the P12 error message property took its flatMap element type from the first branch only, which failed typecheck (TS2322); it now names the element type. A typing change only; no check was weakened.
  - [x] 6.2 Implement `skeleton/src/intake/intake-errors.ts` (`MESSAGES` as a `Record<IntakeErrorCode, string>` of 24 entries, `intakeError`, `formatCount`, `formatMb`, `RETRYABLE` with the 5 codes, `unreadable_request` included) until the tests pass. The `IntakeErrorCode` union in `skeleton/src/intake/ports.ts` already holds the 24 codes; check that it still does, and change nothing else in it.
  - _Requirements: R12.1 to R12.5 (24 codes, D64); Limits table. Properties: P12._

- [x] 7. Request classification and byte sniffing
  - [x] 7.1 Write the failing tests:
    - `skeleton/test/unit/sniff.test.ts`: R6.1 (`%PDF-` in the first 5 bytes only; name and declared type ignored; files shorter than 5 bytes); R7.2 (JPEG on `FF D8 FF`, PNG on the 8-byte signature, everything else `null`);
    - `skeleton/test/unit/intake-request.test.ts`: R1.7 (no field, an empty file list, a present but empty text field is not `no_input`); R1.8 (text and address, text and a file, address and photos, 2 PDFs, a PDF with a photo); R1.9 (`classify` is the first step of `runIntake` and takes no port; the configuration check and the body read that come before it on the server are built in task 34);
    - `skeleton/test/property/intake-total.property.test.ts`: "P1 (classification part): ..." over `arbRawIntakeRequest`, run on `classify` and `intakeDocument` in the skeleton: a request with no field gives `no_input`, and a request with more than one Source_Kind, or more than one file that `isPdf` accepts, gives `more_than_one_input`, with no fake call. Its input is the RawIntakeRequest a successful body read returns under a valid configuration (R1.11, R1.12). This part stays in the skeleton, because the skeleton never imports `@shall/server`. The full P1 is in `server/test/property/intake-total.property.test.ts`, as "Property test files" in the design says: task 21 adds the readable `RecordingBody` variant there, and task 34 adds the throwing and rejecting variants through `intakeServer`, which give `unreadable_request`. The invalid configuration case is P19, in task 34. A comment block at the top of this file says so.
    - Run `npx vitest --run` and record the failing run.
    - Failing run: Nov 20, 2026, 3 failing files and no failing test (`skeleton/test/unit/sniff.test.ts` fails to load because `skeleton/src/intake/sniff.ts` does not exist; `skeleton/test/unit/intake-request.test.ts` and `skeleton/test/property/intake-total.property.test.ts` fail to load because `skeleton/src/intake/classify.ts` does not exist), 45 files and 586 existing tests passing. One run. `intakeDocument` does not exist yet, so R1.9 and P1 here run on `classify` alone; the `intakeDocument` half (no fake call when `classify` refuses) comes in task 8.
  - [x] 7.2 Implement `skeleton/src/intake/sniff.ts` and `classify.ts` until the tests pass.
  - _Requirements: R1.7, R1.8, R1.9, R6.1, R7.2. Properties: P1 (classification part, skeleton)._

- [x] 8. Pasted text
  - [x] 8.1 Write the failing tests:
    - `skeleton/test/property/intake-paste.property.test.ts` (P2), through `intakeDocument` with every fake, checking that no fake is called on either error;
    - `skeleton/test/unit/intake-paste.test.ts`: R2.1 (CRLF, leading and trailing spaces and an NFKC-changeable character are kept; no OCR words), R2.2 (200,001 units gives `document_too_long`, also when it is all whitespace), R2.3 (empty and whitespace-only; exactly 200,000 units of text is accepted).
    - Run `npx vitest --run` and record the failing run.
    - Failing run: Nov 20, 2026, 7 failing tests and 2 failing files (`skeleton/test/unit/intake-request.test.ts`, 7 tests: the R1.9 `intakeDocument` half, one per refused request, cannot load `skeleton/src/intake/intake.ts`; `skeleton/test/property/intake-paste.property.test.ts` and `skeleton/test/unit/intake-paste.test.ts` fail to load because `skeleton/src/intake/intake.ts` does not exist), 47 files and 604 existing tests passing. One run.
    - Added test (Nov 20, 2026, requirements revision 7, D65): "R2.3: pasted text of only U+FEFF gives empty_document" passes against the current code, which uses /\S/u; no code changed.
    - Added test (Nov 20, 2026, requirements revision 8, D66): "R2.1: pasted text of only U+0085 is accepted as a Document" passes against the current code, which uses /\S/u; no code changed.
  - [x] 8.2 Implement `intakeDocument` in `skeleton/src/intake/intake.ts`: `classify`, the pasted text path and the common end checks (length, then non-whitespace). The other Source_Kinds stay stubs that throw "not implemented" until tasks 9, 10 and 21.
  - _Requirements: R2.1, R2.2, R2.3, R1.4 and R1.5 (pasted text). Properties: P2._

- [x] 9. IP parsing and the Address_Policy
  - [x] 9.1 Write the failing tests:
    - `skeleton/test/unit/ip.test.ts`: `parseIp` on dotted IPv4, every RFC 4291 IPv6 text form, `::`, a dotted IPv4 tail, and bad forms that give `null`;
    - `skeleton/test/unit/address-examples.test.ts`: R3.1 (an accepted address of each scheme); R3.2 (not a URL, an empty host); R3.4 (one address in each of 192.0.0.0/24, 2001::/32, 64:ff9b:1::/48 and 100::/64, plus 192.0.0.9 and 192.0.0.10 under D49, plus each embedded IPv6 form); R3.9 (one example per rule: `ftp:` scheme, a user name, a password, port 8080 on http, port 80 on https); R3.10 (2130706433, 0177.0.0.1, 0x7f.1, 127.1, [::1], each with no Resolver call);
      - "R3.14: whiteSpaceTrim ..." (the Glossary's White_Space_Trim, D57): it removes U+0020, tab, line feed, U+0085, U+00A0, U+2028 and U+3000 at the start and at the end; it keeps U+FEFF at either end, unlike `String.prototype.trim`; it keeps White_Space inside the text; it is one function, `whiteSpaceTrim` in `address-policy.ts`, matching `/\p{White_Space}/u` one UTF-16 unit at a time; each character is built with an escape;
      - "R3.14: ..." (D57: the scheme test runs after the trim and before `new URL`): `"https://example.com "` and `" https://example.com"` each pass the scheme test after the trim and parse to the same URL as `"https://example.com"`, so they are fetched like it (the fetch half of this example is in task 10.1); `"example.com"`, `"ht\ttps://x"`, `"https:example.com"`, `"localhost:8080"` and `"\uFEFFhttps://example.com"` (U+FEFF is kept by the trim) each give `bad_address` with no Resolver call; `"localhost:8080"` has no "://", so the server gives `bad_address` and never parses it;
      - `whiteSpaceTrim`, `SCHEME_PREFIX_RE` and `HTTP_PREFIX_RE` are exported from `@shall/skeleton`, and every string that `HTTP_PREFIX_RE` matches is also matched by `SCHEME_PREFIX_RE`;
    - `skeleton/test/property/address-policy.property.test.ts`: "P5 (policy part): ..." every address from `arbNonPublicAddress` and every literal notation of one is not public; addresses from `arbPublicAddress` are; a disallowed scheme, credentials or port gives `blocked_address` with no Resolver call;
    - `skeleton/test/property/default-scheme.property.test.ts`: "P17 (server part, trim and no scheme): ..." for every s from `arbAddressText`, `whiteSpaceTrim(s)` equals the White_Space_Trim oracle written in the test from the Glossary, and removes exactly the White_Space characters at each end; every string from `arbNoSchemeText` (whose trimmed form does not match `/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//`, including a tab inside the scheme and a U+FEFF before it) sent to `intakeDocument` gives `bad_address`, and the FakeResolver and FakeTransport record no call. Task 10.1 adds the part of P17 that compares s and its trimmed form through the fetch.
    - Run `npx vitest --run` and record the failing run.
    - Failing run: Nov 20, 2026, 127 failing tests in 4 files (`skeleton/test/unit/ip.test.ts`, 44 tests; `skeleton/test/unit/address-examples.test.ts`, 75 tests; `skeleton/test/property/address-policy.property.test.ts`, 6 tests; `skeleton/test/property/default-scheme.property.test.ts`, 2 tests). Tests that call the Address_Policy fail because `skeleton/src/intake/ip.ts` and `address-policy.ts` do not exist. Tests that go through `intakeDocument` fail because its web address branch still throws "not implemented". 50 files and 619 existing tests passing. One run.
  - [x] 9.2 Implement `skeleton/src/intake/ip.ts` and `address-policy.ts` (`whiteSpaceTrim`, `SCHEME_PREFIX_RE` and `HTTP_PREFIX_RE` as the design names them; the address parse that applies `whiteSpaceTrim` first, then the `SCHEME_PREFIX_RE` test on the trimmed text, then `new URL` on the trimmed text; `NON_PUBLIC_V4`, `NON_PUBLIC_V6`, `isPublicAddress`, and `checkAddresses` as the only maker of `CheckedAddress`). Export `whiteSpaceTrim`, `SCHEME_PREFIX_RE` and `HTTP_PREFIX_RE` from `skeleton/src/index.ts`, so task 24 imports them from `@shall/skeleton`. Add the web address branch of `intakeDocument` up to the parse, using the trimmed text from then on. Run until the tests pass.
  - _Requirements: R3.1, R3.2, R3.4, R3.9, R3.10, R3.14. Properties: P5 (policy part), P17 (server part, trim and no scheme)._

- [x] 10. Web_Fetcher loop with the fakes
  - [x] 10.1 Write the failing tests:
    - `skeleton/test/property/address-policy.property.test.ts` gains "P5: ..." over `arbRedirectChain`: chains up to `MAX_REDIRECTS` + 1 with absolute and relative Locations; a non-public answer alone or mixed with public ones gives `blocked_address` and no connection to that host; an https to http step gives `blocked_address` with no connection for the http URL; a hostless Location gives `fetch_failed`, never `bad_address`; an all-public chain longer than `MAX_REDIRECTS` gives `too_many_redirects`; every recorded request is a GET with no body, no Cookie (also after a `Set-Cookie`) and no Authorization header. The skeleton port carries no response headers, so this test checks that every recorded request is a GET with an empty header map and no body; the `Set-Cookie` half is tested on the real transport in task 29.1.
    - `skeleton/test/property/fetch-limits.property.test.ts` (P6);
    - `skeleton/test/unit/fetch-examples.test.ts`: R3.3 (one Resolver call per connection, a connection only to an address from that answer); R3.5 (a mixed answer); R3.6 (a relative Location resolved against the request URL); R3.7 (a Redirect back to an earlier URL counts); R3.8; R3.11; R3.12; R4.1 (fake timers: the deadline covers every Resolver call, connection and Redirect, at exactly `FETCH_TIMEOUT_MS`, and no connection opens after it); R4.2 (reading stops at the cap); R4.3 (media type case and parameters; the body is not sniffed); R4.4 (non-200, an empty answer, a transport failure, a 3xx with no Location); R4.5 (missing content type); R4.7 (each Fetch_Record field, with `FakeClock`);
    - `skeleton/test/unit/address-examples.test.ts` gains the fetch half of R3.14 (D57): `"https://example.com "` and `" https://example.com"` are each fetched like `"https://example.com"`, with the same Resolver call and the same recorded request; and a repository check that `fetch-loop.ts` and `intake.ts` call `whiteSpaceTrim` from `address-policy.ts` and call no `.trim(` on the address;
    - `skeleton/test/property/default-scheme.property.test.ts` gains "P17 (server part): ..." for every s from `arbAddressText`, sent straight to `intakeDocument` with the FakeResolver and FakeTransport, the result, the Resolver calls and the recorded requests equal those for `whiteSpaceTrim(s)` sent the same way.
    - Run `npx vitest --run` and record the failing run.
    - Failing run: Nov 20, 2026, 80 failing tests in 5 files (`skeleton/test/unit/fetch-examples.test.ts`, 67 tests; `skeleton/test/property/address-policy.property.test.ts`, 6 "P5: ..." tests; `skeleton/test/unit/address-examples.test.ts`, 3 tests; `skeleton/test/property/fetch-limits.property.test.ts`, 3 tests; `skeleton/test/property/default-scheme.property.test.ts`, 1 test). Tests that call `fetchWebAddress` fail because `skeleton/src/intake/fetch-loop.ts` does not exist, and the repository check fails for the same reason. "P17 (server part): ..." fails because the web address branch of `intakeDocument` still throws "not implemented" after the address checks. All 753 existing tests pass, the 6 "P5 (policy part): ..." tests among them. The reporter logged 10 `property_failure` entries (6 P5, 3 P6, 1 P17). One run.
    - Test fix (Nov 20, 2026, during 10.2): "R4.5: a 200 with no content type gives unsupported_content_type" called ok200(undefined), and a default parameter turns undefined into "text/html", so the response always had a content type; the test now builds the response with no content type. No check was weakened.
  - [x] 10.2 Implement `skeleton/src/intake/fetch-loop.ts` (`fetchWebAddress`, which parses the person's address with `whiteSpaceTrim`, then `SCHEME_PREFIX_RE`, then `new URL`) until the tests pass. Wire it into the web address branch of `intakeDocument`, returning its errors. Task 21 routes accepted responses.
  - _Requirements: R3.3, R3.5 to R3.8, R3.9 and R3.10 on Redirect targets, R3.11, R3.12, R3.14 (fetch half), R4.1 to R4.5, R4.7. Properties: P5, P6, P17 (server part)._

- [x] 11. Mapped normalization and Quote location
  - [x] 11.1 Write the failing tests:
    - `skeleton/test/unit/quote.test.ts` (R10.13): "aa" in "aaa" gives 2 Quote_Places; a hyphen at a line end; a soft hyphen; curly quotes and dashes; whitespace runs; a quote of "f" inside the ligature U+FB01 gives `{ ok: false, cause: "split_expansion" }`; every Span's text is `verbatimEqual` to the quote;
    - `skeleton/test/property/resolve-found.property.test.ts`: "P8 (mapping part): for any string, normalizeMapped is null or its text equals normalize, and every hit maps back to a Verbatim equal Span".
    - Run `npx vitest --run` and record the failing run.
    - Failing run: Nov 20, 2026, 2 failing test files (`skeleton/test/unit/quote.test.ts`, 14 tests; `skeleton/test/property/resolve-found.property.test.ts`, 1 test). Both files fail on import because `skeleton/src/normalize-map.ts` does not exist (and `skeleton/src/intake/quote.ts` does not either), so Vitest collects none of their 15 tests and reports 0 failing tests. 56 files and 834 existing tests passing, among them the new "Generators: arbMappingCase ..." test for the new `arbMappingCase` generator in `skeleton/test/arbitraries-intake.ts`. The reporter logged no `property_failure` entry, because a file that fails on import runs no property. One run.
  - [x] 11.2 Implement `skeleton/src/normalize-map.ts` (`normalizeMapped`) and `skeleton/src/intake/quote.ts` (`findQuotePlaces`), and export `LINE_END_HYPHEN` from `skeleton/src/normalize.ts`, until the tests pass.
  - _Requirements: R10.13. Properties: P8 (mapping part)._

- [x] 12. Passage_Number
  - The rule (R10.9, D39, D53, D54, D59, D60): U+2212 directly before a run is always a minus sign. A U+002D or U+2013 directly before a run is a minus sign when it lies outside the Span, when no character of the Span comes before it, when every character of the Span before it is White_Space (D53), or when the nearest character before it in the Span, skipping every White_Space character (D54), is not a digit. Otherwise it joins a range. In the tests, "[U+2013]", "[U+2212]", "[U+00A0]" and "[U+FEFF]" are built with the escapes `"\u2013"`, `"\u2212"`, `"\u00A0"` and `"\uFEFF"`, and a tab with `"\t"`.
  - [x] 12.1 Write the failing tests:
    - `skeleton/test/unit/passage-number.test.ts` (R10.9), one test per row of the table in "Passage_Number" in the design, each with the whole passage as the Span unless the row says "inside":
      - "$1,200.00" holds 1200; "12.50" holds 12.5; "$85k" holds 85; a Span "$85" inside "$850" holds nothing, because the run crosses the Span's end; "1,2345" and "555.123.4567" hold nothing;
      - minus signs: "-5", "pay: -5", "[U+2013]5" and "[U+2212]5" hold nothing; "x -5" holds nothing (the nearest character before the dash in the Span, skipping the space, is not a digit);
      - "R10.9 (D53): ..." a Span "  -5" and a Span "[U+00A0]-5" hold nothing, because only White_Space of the Span comes before the dash;
      - ranges: "$50,000-60,000", "$50,000 - 60,000", "$50,000 [U+2013]60,000" and "$50,000[U+2013]60,000" each hold 50000 and 60000; "$50,000 -60,000" holds 50000 and 60000;
      - "R10.9 (D54): ..." the look-back skips every White_Space character, so a tab or a no-break space before a dash is skipped and the range holds both numbers: "$50,000[U+00A0]-[U+00A0]60,000" holds 50000 and 60000, and "50,000\t-60,000" holds 50000 and 60000;
      - "R10.9 (D54): ..." "555-1234" holds 555 and 1234; "2026-11-19" holds 2026, 11 and 19;
      - "R10.9 (D60): ..." "50,000[U+2212]60,000" holds 50000 only, and "5[U+2212]6" holds 5 only, because U+2212 is always a minus sign;
      - "R10.9: ..." "5[U+FEFF]-6" holds 5 only, because U+FEFF is not White_Space and stops the look-back;
      - "R10.9 (D59): ..." a Quote "60,000" inside "50,000-60,000" holds nothing, because the dash lies outside the Span;
    - `skeleton/test/property/passage-number.property.test.ts`: "P8 (Passage_Number part): ..." over `arbNumberContext`, `passageNumbers` equals an independent oracle written in the test from the words of R10.9. The generators include the range forms ("a-b", "a - b" and "a -b", each with U+002D and with U+2013, with any `arbWhiteSpaceRun` in place of each space), which give both numbers; digit runs joined by U+002D, such as "555-1234" and "2026-11-19", which give every run; and the leading minus forms (U+002D, U+2013 or U+2212 at the Span start, just outside the Span, after only White_Space of the Span, after a character that is neither a digit nor White_Space, U+FEFF included, and U+2212 between 2 runs and directly before the second run, with or without White_Space before the sign), which give nothing for the run after the sign; and the form "U+2212, then White_Space, then a run", which gives that run (D67).
    - Run `npx vitest --run` and record the failing run.
    - Failing run: Nov 21, 2026, 2 failing test files (`skeleton/test/unit/passage-number.test.ts`, 17 tests; `skeleton/test/property/passage-number.property.test.ts`, 1 test). Both files fail on import because `skeleton/src/intake/passage-number.ts` does not exist, so Vitest collects none of their 18 tests and reports 0 failing tests. 58 files and 849 existing tests passing. For D67, `arbNumberContext` in `skeleton/test/arbitraries-intake.ts` now puts U+2212 directly before the second run in `minus_sign_between` (spacing "none" or "before"), and gains the kind `minus_sign_then_white_space` ("a[U+2212]<White_Space run>b"), for which the property expects both runs; "Generators: arbNumberContext ..." in `skeleton/test/unit/arbitraries-intake.test.ts` checks the new shapes and reaches the new form, and both pass. The reporter logged no `property_failure` entry, because a file that fails on import runs no property. One run. Count corrected on Nov 22, 2026: the record first said 16 tests for passage-number.test.ts, but the file holds 17 `it` calls.
  - [x] 12.2 Implement `skeleton/src/intake/passage-number.ts` (`passageNumbers`, with `RUN`, `SHAPE`, `MINUS_SIGN`, `DASHES`, `WHITE_SPACE_CHAR_RE` and `minusBefore` as in the design, each dash and minus character written as an escape) until the tests pass.
  - _Requirements: R10.9. Properties: P8 (Passage_Number part)._

- [x] 13. Value shapes
  - [x] 13.1 Write the failing tests:
    - `skeleton/test/property/value-shapes.property.test.ts` (P15), with an independent oracle written in the test;
    - `skeleton/test/unit/value-shapes.test.ts`: R11.1 (whitespace-only text, 200,001 units); R11.2 (`-0`, a currency other than "USD", an extra key); R11.3 (min above max, `period: null`, each of the 6 periods); R11.4 (`-0`, `NaN`, an empty list); R11.5 (`state: "dc"` in lower case, "DC", each state code); R11.6 (null and arrays are not objects); R11.7 ("85000", "true", a bare number for `money`, a string for `location`).
    - Run `npx vitest --run` and record the failing run.
    - Failing run: Nov 22, 2026, 2 failing test files (`skeleton/test/unit/value-shapes.test.ts`, 78 tests: 21 `it` calls, 6 cases of `it.each` over the periods and 51 cases of `it.each` over the state codes; `skeleton/test/property/value-shapes.property.test.ts`, 2 tests). Both files fail on import because `skeleton/src/intake/value-shapes.ts` does not exist, so Vitest collects none of their 80 tests and reports 0 failing tests. 60 files and 869 existing tests passing. For D68, the new helper `skeleton/test/state-codes.ts` reads the 51 codes from "State codes" in requirements.md and throws unless it finds 51 unique codes; `skeleton/test/arbitraries-intake.ts` and `skeleton/test/unit/arbitraries-intake.test.ts` now use it in place of their typed lists. The new generators `arbNumericString` and `arbWithExtraKey` in `skeleton/test/arbitraries-intake.ts` each have one "Generators: ..." test in `skeleton/test/unit/arbitraries-intake.test.ts`, and both pass. The reporter logged no `property_failure` entry, because a file that fails on import runs no property. One run.
    - Added test: Nov 22, 2026, `skeleton/test/unit/value-shapes.test.ts` gains 1 test (R11.5, the product state code list equals the requirements.md list, so an extra code such as "PR" fails it). The state code constant in `skeleton/src/intake/value-shapes.ts` is now exported for test verification only (D68). The test passes. One run.
  - [x] 13.2 Implement `skeleton/src/intake/value-shapes.ts` (`fitsShape`) until the tests pass.
  - _Requirements: R11.1 to R11.7. Properties: P15._


## Deferred after Dec 4

Tasks 14 to 38 (model output, OCR, PDF, photo, HTML, Bedrock, Textract, the server package, live tests) are deferred. Submission closes Dec 4, 2:00 PM PT. Spec 03 builds browser-only checks on pasted text using the existing normalization, absence detection and passage-number code. No model, no network, no AWS services.
- [ ] 14. Model output format and Field_Resolver
  - [ ] 14.1 Write the failing tests:
    - `skeleton/test/unit/model-format.test.ts`: R9.5 (`TOOL_INPUT_SCHEMA` is the same for every generated pack and every pack from `loadPacksForTests`); R10.2 (`parseModelOutput` refuses 0 tool calls, 2 tool calls, a wrong name, a null input, an array input and a `claims` that is not an array, and checks only the top level: a `claims` array whose items break the item schema is accepted);
    - `skeleton/test/property/resolve-total.property.test.ts` (P7): as before, plus, for every Model_Output with a valid top level (one `record_fields` call whose input is an object with a `claims` array) whose claims break the schema for one Model_Claim (not an object, no field name, a non-string field name, a status outside the 3, a missing value or quote, values of any type), each declared Field gets the status an independent oracle gives by applying R10.14, then R10.4, then R10.3, then R10.5 to R10.9 and R10.13, and not every Field is unsure unless the oracle says so;
    - `skeleton/test/property/resolve-found.property.test.ts` gains P8 in full, with `arbNumberContext`: a `money_range` of a to b quoted as "a-b", "a - b" or "a -b", each with U+002D and with U+2013, and with any `arbWhiteSpaceRun` in place of each space, gives found when the rest of R10.7 holds; for digit runs joined by U+002D, such as "555-1234" and "2026-11-19", each run is a Passage_Number of a Span that holds them all; a value number that appears only after a minus sign under R10.9 (at the Span start, just outside the Span, after only White_Space of the Span, after a character that is neither a digit nor White_Space, U+FEFF included, or after U+2212) gives unsure;
    - `skeleton/test/property/resolve-no-upgrade.property.test.ts` (P9);
    - `skeleton/test/unit/resolve-examples.test.ts`: R10.1; R10.3 (duplicate, missing, bad status); R10.4; R10.5; R10.6; R10.7 (each failing condition, in the design order); R10.8; R10.9 at resolver level, each dash, minus and space character built with an escape ("$85k" for 85000 and "$85" inside "$850" give unsure; "$50,000-60,000", "$50,000 - 60,000", "$50,000 [U+2013]60,000" and "$50,000[U+00A0]-[U+00A0]60,000" give found for a `money_range` of 50000 to 60000; "555-1234" holds 555 and 1234, and "2026-11-19" holds 2026, 11 and 19, as `number` values; a Quote "60,000" inside "50,000-60,000", "pay: -5", "  -5" and "[U+00A0]-5" give unsure for a value of 60000 or 5; "5[U+2212]6" and "5[U+FEFF]-6" hold 5 only, so a value of 6 gives unsure); R10.10 (a `confidence` or `offset` key changes nothing); R10.11; R10.12 (a low-confidence OCR passage stays found); R10.14 (a claim with no field name beside a valid claim for the same Field leaves it found; a numeric field name is dropped); R10.15 (D46, one example per adjacent pair of the order: a top level with 2 tool calls makes every Field unsure even when the claims are valid; a nameless claim and a claim for an undeclared Field are both dropped before R10.3 counts claims; a duplicate claim with a bad status gives unsure under R10.3; a claim with `status` 5 for one Field leaves another Field found).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 14.2 Implement `skeleton/src/intake/model-format.ts` and `resolve-fields.ts` in the order of "Resolving" in the design (R10.2 on the top level only, then R10.14, then R10.4, then R10.3, then R10.5 to R10.9 and R10.13), until the tests pass.
  - _Requirements: R9.5 (schema), R10.1 to R10.15. Properties: P7, P8, P9._

- [ ] 15. OCR box clamp
  - [ ] 15.1 Write the failing tests:
    - `skeleton/test/property/ocr-box.property.test.ts` (P16), over `arbOcrBox`, with an independent oracle for steps 1 and 2 and values compared with `Object.is`. Every comparison and sum is a plain double comparison with no epsilon (D41). When step 2 changes width, the new width equals `Math.min` of the width after step 1 and `1 - left`, and `left` plus the new width is at most 1 under the exact check of R8.6; the same holds for height and top. A box already inside the page is unchanged. A value below `BOX_LOW` or above `BOX_HIGH`, or a sum above `BOX_HIGH` after step 1, gives a failed check. For every double `left` from 0 to 1, `left + (1 - left) <= 1`, and for every `width` with `left + width > 1`, `Math.min(width, 1 - left) === 1 - left`;
    - `skeleton/test/unit/ocr-box.test.ts`: R8.11 (D41: `BOX_LOW` and `BOX_HIGH` are each computed once as `0 - OCR_BOX_TOLERANCE` and `1 + OCR_BOX_TOLERANCE`; `-0.01` becomes 0, `-0.0100001` fails, `1.01` becomes 1, a left of 0.3 with a width of 0.705 gives a width of `Math.min(0.705, 1 - 0.3)`, `-0` stays; a sum exactly at 1 and exactly at `BOX_HIGH`, and the doubles next to each); R8.6 box and confidence part (`NaN`, `Infinity`, `-0.02`, a confidence of 0, 100, 100.1 and `NaN`; `left + width <= 1` and `top + height <= 1` checked exactly).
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
  - [ ] 17.1 Write the failing tests:
    - `skeleton/test/property/ocr-first-failure.property.test.ts`: "P18 (OCR path part): ..." over `arbOcrFailurePlan` for photos and PDF pages, with valid words on the other pages: the result is the error for page k, and the FakeOcrService records pages 1 to k only, in order. For every page whose words include at least one word that fails R8.6 after the clamp of R8.11, mixed with any number of blank words and good words, the error for that page is `ocr_failed`. For every page whose words are all blank and pass R8.6, the error is `unreadable_photo` for a photo or `unreadable_page` for a PDF page;
    - `skeleton/test/unit/ocr-errors.test.ts`: R8.5 (one, some and all photos blank); R8.6 (a bad confidence, a box outside the tolerance after the clamp, a shared order); R8.7 (`throttled`; a delay at `OCR_PAGE_TIMEOUT_MS` with fake timers aborts the signal); R8.8; R8.10 (a blank PDF page); R8.11 (D41: the clamped box is the one the OcrWord carries; a left of 0.3 with a width of 0.705 gives an OcrWord width of `Math.min(0.705, 1 - 0.3)`); R8.13 (`not_configured` gives `service_not_configured`, with 1 OCR call and no Extractor call); R8.14 (each call starts only after the call before it ends); R8.15 (page 1 blank and page 2 throttled gives `unreadable_photo` with 1 call); R8.16 (D42, the in-page order: a page with only blank words and one bad box gives `ocr_failed`; a page with only blank words gives `unreadable_photo` or `unreadable_page`; a shared order between a blank word and a good word gives `ocr_failed`).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 17.2 Implement `skeleton/src/intake/ocr-path.ts` in the order of "OCR path" in the design (service result, then the clamp and the checks on every word, blank words included, then dropping blank words, then the no-words check), until the tests pass.
  - _Requirements: R8.4 to R8.8, R8.10, R8.11, R8.13, R8.14, R8.15, R8.16. Properties: P18 (OCR path part)._

- [ ] 18. PDF path with the fake reader and splitter
  - [ ] 18.1 Write the failing tests in `skeleton/test/unit/pdf-path.test.ts`:
    - R6.2 (4,194,305 bytes gives `file_too_large` with "4 MB"; the reader is not called); R6.3; R6.4 (every page a Text_Layer_Page: pages joined by whitespace only, page text unchanged; 20 non-whitespace characters count, 19 do not); R6.5 (one page below the minimum sends every page to OCR, Text_Layer_Pages included, and no Text_Layer text is used); R6.6 (11 pages for OCR gives "10"); R6.8 (`unreadable`; fetched bytes without `%PDF-`); R6.9 (51 pages gives "50"; the reader is asked with `maxPages` 50);
    - R6.10: each adjacent pair of the order 2, 3, 8, 9, 6, 13, 11 failing together gives the earlier code;
    - R6.11 (one split page over `TEXTRACT_SYNC_MAX_BYTES`, no OCR call); R6.12 (every Page_Image is built before the first OCR call, and each is the splitter's page); R6.13 (split failure, split throw, wrong page count; no OCR call).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 18.2 Implement `skeleton/src/intake/pdf-path.ts`, using the OCR path, until the tests pass.
  - _Requirements: R6.1 to R6.6, R6.8 to R6.13. Properties: none here (P1 covers PDF Origins in task 21)._

- [ ] 19. Photo check order and photo path
  - [ ] 19.1 Write the failing tests:
    - `skeleton/test/unit/photo-checks.test.ts` (R7.15, D58), on `skeleton/src/intake/photo-checks.ts` imported from `@shall/skeleton`: `PHOTO_CHECKS` is count, then type, then size, and its last entry is the size step, because the App relies on it; `firstPhotoError` with the default `serverSizeFails` gives `too_many_pages` for 11 photos whatever their types and sizes, then `unsupported_file_type` when any photo is neither JPEG nor PNG, then `file_too_large` when any photo is above `MAX_IMAGE_BYTES`, and `null` when every step passes; with `SIZE_STEP_DEFERRED` the size step always passes; `photoCheckError` gives `too_many_pages` with the `MAX_OCR_PAGES` limit ("10"), `file_too_large` with the `MAX_IMAGE_BYTES` limit ("4 MB") and `unsupported_file_type` with no limit; "R7.15: ..." 11 photos of which one is HEIC give `too_many_pages` from the server photo path, with no OCR call (task 25 adds the `preparePhotos` half);
    - `skeleton/test/unit/photo-path.test.ts`: R7.1 (photo N gives page N); R7.2 (name and declared type ignored); R7.3 (a photo over `MAX_IMAGE_BYTES` gives "4 MB" and no OCR call for any photo); R7.5; R7.6 (11 photos give "10"); R7.7 server part (an oversized photo, as if the App had not shrunk it, still gives `file_too_large`); R7.8 (each pair, and all 3, failing together, give the code `firstPhotoError` gives);
    - `skeleton/test/repo/photo-order-shared.test.ts` (R7.15), server half: `photo-path.ts` imports `firstPhotoError` and `photoCheckError` from `photo-checks.ts`, compares no photo count with `MAX_OCR_PAGES`, and builds `too_many_pages`, `unsupported_file_type` and `file_too_large` only through `photoCheckError` (task 25 adds the `shrink-photo.ts` half).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 19.2 Implement `skeleton/src/intake/photo-checks.ts` (`PhotoFacts`, `PhotoCheckCode`, `PhotoTest`, `PHOTO_CHECKS`, `countFails`, `typeFails`, `serverSizeFails`, `SIZE_STEP_DEFERRED`, `firstPhotoError`, `photoCheckError`) as "Photo check order" in the design says, and export it from `skeleton/src/index.ts`, so `@shall/skeleton` holds the one shared definition. Run until the `photo-checks.ts` tests pass.
  - [ ] 19.3 Implement `skeleton/src/intake/photo-path.ts` as "Photo path" in the design says: `firstPhotoError` on each photo's first 8 bytes and size, with the server's size test, then `photoCheckError` for a code, then the OCR path. Run until the tests pass.
  - _Requirements: R7.1, R7.2, R7.3, R7.5, R7.6, R7.7 (server part), R7.8, R7.15 (shared order and server part). Properties: none here (P1 covers the photo Origin in task 21, and P20 the App and server side by side in task 25)._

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
    - `server/test/property/intake-total.property.test.ts` (new; the P1 file of "Property test files" in the design, in `server/test/` because the skeleton never imports `@shall/server`): "P1 (readable body): ..." over `arbRawIntakeRequest` with 2 or more PDFs and mixed files, fake responses for every path, under `arbGoodConfig`, with the readable `RecordingBody` holding the request, and `runPack` on every Document. `intakeDocument` and `runIntake` run on the RawIntakeRequest the read returns: they stand for the server entry after its configuration check has passed (R1.11) and its body read has succeeded (R1.12). Each request gives exactly one Document or one Intake_Error; `no_input` and `more_than_one_input` as in the classification part, with no fake call; every Document has the Origin of R1.2, non-whitespace text of at most `MAX_DOCUMENT_CHARS`, and `runPack` gives none of `document_too_long`, `ocr_words_invalid` or `text_outside_words`. Task 34 adds the throwing and rejecting variants through `intakeServer` to this file, which completes P1. The invalid configuration case is P19, in task 34. The classification part of task 7 stays in `skeleton/test/property/intake-total.property.test.ts`;
    - `skeleton/test/unit/intake-request.test.ts` gains R1.2 (one example per Origin, including a fetched PDF read by text layer and by OCR); R1.4 on the HTML and PDF text layer paths (blank text gives `empty_document`); R1.5 on the HTML, PDF text layer and OCR paths (text over 200,000 units gives `document_too_long` with no Extractor call); R1.9 (`no_input` and `more_than_one_input` make no call to any fake); R5.7 (HTML with only excluded content gives `empty_document`);
    - `skeleton/test/unit/fetch-examples.test.ts` gains R4.6 (HTML goes to `convertHtml` with Origin `html`), R4.8 (`application/pdf` goes to the PDF path with every R6 limit; bytes without `%PDF-` give `unreadable_file`), R4.9 (the Fetch_Record comes back with the Document).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 21.2 Wire `intakeDocument`: accepted fetches to the HTML_Converter or the PDF path, PDFs to `pdf-path.ts`, photos to `photo-path.ts`, then the common end checks, and the Fetch_Record in the result. Run until the tests pass.
  - _Requirements: R1.1 to R1.5, R1.9, R4.6, R4.8, R4.9, R5.7; R6.4, R6.5 and R7.1 through P1. Properties: P1 (readable body; task 34 adds the throwing and rejecting variants)._

- [ ] 22. Intake_Service: extraction
  - [ ] 22.1 Write the failing tests:
    - `skeleton/test/property/extractor-calls.property.test.ts` (P10);
    - `skeleton/test/property/unsure-review.property.test.ts` (P13);
    - `skeleton/test/property/ocr-first-failure.property.test.ts` gains "P18: ..." through `runIntake`, adding that the FakeExtractor records no call;
    - `skeleton/test/unit/extractor-contract.test.ts`: R1.6 (the Document given to `resolveFields` and returned for `runPack` is the one built, with text, Origin and every OCR_Word unchanged); R7.4 (the Extractor gets only text and Field declarations); R8.9 (no Extractor call after each OCR error); R9.1 (only id, type and description; no Absence_Search_Terms); R9.2 (one call per pack; a retry is a new request); R9.3 (no call after an Intake_Error; no timer left pending after `runIntake` returns); R9.7 (`error`, a throw, a delay at `EXTRACTION_TIMEOUT_MS`); R9.8; R9.9 (an unparseable Model_Output goes to the Field_Resolver and makes every Field unsure, with no error); R9.11 to R9.13 (the FakeExtractor's `not_configured`, which the real Extractor gives for a missing or wrong model ID or Region and for an invalid tool choice, gives `service_not_configured`, not `extraction_failed`, marked not retryable, with no Extraction_Result; this is the guard behind the server entry's configuration check of task 34).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 22.2 Implement `runIntake` in `skeleton/src/intake/intake.ts` and export the intake API from `skeleton/src/intake/index.ts`, until the tests pass. Extractor failures map as the table in "Intake_Service" in the design says: `error` and `timeout` give `extraction_failed`, `throttled` gives `service_busy`, and `not_configured` gives `service_not_configured`.
  - _Requirements: R1.6, R7.4, R8.9, R9.1, R9.2, R9.3, R9.7, R9.8, R9.9, R9.11 to R9.13 (Intake_Service part), R8.16 through P18, R10.5 through P13, R14.3 through P13. Properties: P10, P13, P18._

- [ ] 23. Intake_Service: logging, privacy and retry
  - [ ] 23.1 Write the failing tests:
    - `skeleton/test/property/intake-privacy.property.test.ts` (P11), with a marker in every private place, including AWS error message text on fake failures and the message of errors that fakes throw;
    - `skeleton/test/unit/privacy.test.ts`: R13.1 (each event has a fixed name, numbers and codes only); R13.2 (no URL part, IP address, content type or SHA-256 in any event or error); R13.6 (the Fetch_Record appears only in the result); R13.8 (`runIntake` takes no identifier);
    - `skeleton/test/unit/intake-errors.test.ts` gains R12.3 (an Error_Message never holds request text) and R12.6 (the same input sent twice is handled as 2 independent requests, and no state is kept between them).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 23.2 Add the `IntakeLogger` events of the design to the intake modules, and `ShallInternalError` with a code only. Fix anything else the tests show, until they pass.
  - _Requirements: R12.3, R12.6, R13.1, R13.2, R13.6, R13.8 (skeleton part). Properties: P11._

- [ ] 24. App-side helpers: intake form, default scheme and Privacy_Text
  - [ ] 24.1 Write the failing tests, importing from `@shall/skeleton/browser`:
    - `skeleton/test/unit/intake-form.test.ts`: R1.10 (one example per Source_Kind with every other part filled in; a fast-check test over `arbIntakeDraft` titled "R1.10: ..."; `buildIntakeForm` adds nothing else; a missing PDF gives no entry); R3.13 (D40, D57: `withDefaultScheme` applies `whiteSpaceTrim`, the shared White_Space_Trim, keeps "http://" or "https://" in any letter case, keeps any other scheme followed by "://", and otherwise puts "https://" before the trimmed text; one test per row of the table in "App-side helpers" in the design: `"example.com/gpl"` and `"  example.com/gpl "` give `"https://example.com/gpl"`; `"HTTPS://x"` is kept; `"  HTTPS://example.com  "` gives `"HTTPS://example.com"`; `"https://example.com"` followed by `"\u0085"` and by `"\u3000"` each give `"https://example.com"`; `"\uFEFF"` at the start or the end is kept, unlike `String.prototype.trim`; `"ftp://example.com"` is kept; `"localhost:8080"` gives `"https://localhost:8080"`; `"example.com:443/x"` gives `"https://example.com:443/x"`; `"https:example.com"` gives `"https://https:example.com"`; an empty field and a field of only White_Space give `"https://"`); R3.13 end to end with the fakes: the App's result for `"ftp://example.com"` sent to `intakeDocument` gives `blocked_address` (R3.9, scheme), the result for `"localhost:8080"` gives `blocked_address` (R3.9, port 8080), the result for `"https:example.com"` and for an empty field give `bad_address`, each with no Resolver call; a repository check that `intake-form.ts` imports `whiteSpaceTrim`, `SCHEME_PREFIX_RE` and `HTTP_PREFIX_RE` from `@shall/skeleton`, defines no regex of its own and calls no `.trim(`;
    - `skeleton/test/property/default-scheme.property.test.ts` gains "P17 (App part): ..." over `arbAddressText` and any string: with t the result of the White_Space_Trim oracle written in the test from the Glossary (not `String.prototype.trim`), `withDefaultScheme(s)` is t when t starts with "http://" or "https://" in any letter case or matches `/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//`, and `"https://" + t` otherwise, as an oracle written in the test with a regex literal (not the exported constants) computes it; running `withDefaultScheme` on its own result gives the same result (idempotence); and the App and the Intake_Service use the same function, checked by the repository checks of this task and of task 10.1;
    - `skeleton/test/unit/privacy-text.test.ts`: R13.9 (`PRIVACY_TEXT` names Amazon Bedrock, the United States and each of `BEDROCK_PROCESSING_REGIONS`; no em dash, no exclamation mark, no emoji, no forbidden word).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 24.2 Implement `skeleton/browser/intake-form.ts` (`INTAKE_FIELD`, `withDefaultScheme` as in "App-side helpers" in the design, importing `whiteSpaceTrim`, `HTTP_PREFIX_RE` and `SCHEME_PREFIX_RE` from `@shall/skeleton`, `intakeFormEntries`, `buildIntakeForm`) and `privacy-text.ts`, and export them from `skeleton/browser/index.ts`, until the tests pass.
  - Note: the screen tests for R1.10 and R13.9 are in specs 04 and 05.
  - _Requirements: R1.10, R3.13, R13.9. Properties: P17._

- [ ] 25. App-side helpers: photo shrink step
  - [ ] 25.1 Write the failing tests:
    - `skeleton/test/unit/shrink-plan.test.ts`: a fast-check test over `arbImageSize` titled "R7.11, R7.12: ..." (every attempt has a long side from 1 to `MAX_PHOTO_LONG_SIDE_PX` and a short side no larger); examples for 4,000 x 3,000, 8,000 x 6,000 and 5,000 x 1; `needsShrink` at both limits;
    - `skeleton/test/unit/jpeg-exif.test.ts` (R7.13, D50), with bytes built in the test, not taken from a photo: `hasExifSegment` is true for a JPEG with an APP1 Exif segment before the image data; true for an Exif segment after another APP segment; false for a JPEG with only an APP0 JFIF segment; false for image data with `FF 00` and `FF D0` to `FF D7` sequences; false for an APP1 segment with an XMP identifier;
    - `skeleton/test/unit/shrink-photo.test.ts` with `FakeImageCodec`: R7.7 (a large JPEG is shrunk); R7.11 (a small photo with a long side of 5,000 pixels is shrunk); a photo within both limits is returned unchanged; R7.10 (`shrinkPhoto` returns a HEIC file and another non-JPEG, non-PNG file unchanged with no decode call, as a guard behind R7.14); R7.9 (no attempt fits: `preparePhotos` gives the `file_too_large` message with "4 MB" and no form is built; a photo the codec cannot decode and that is over the size limit gives the same; as the size step of R7.15, a photo that cannot be shrunk beside 10 more photos gives `too_many_pages`, and beside a HEIC file gives `unsupported_file_type`, each with no decode call, so `file_too_large` shows only when the count and type steps pass); R7.12 (every shrunk file is JPEG within both limits); R7.13 (an attempt whose bytes hold an APP1 Exif segment is skipped and the next attempt is used; every attempt holding one gives the `file_too_large` message; every returned shrunk file has `hasExifSegment` false; the plan uses the decoded, upright width and height); R7.14 (D45: a HEIC header, a GIF header and random bytes each make `preparePhotos` give the `unsupported_file_type` message, "We cannot read this kind of file. Upload a PDF or a JPEG or PNG photo, or paste the text.", with no decode call and no form built, so nothing is sent, even when the other files are valid; a HEIC file among 11 photos gives `too_many_pages` instead, because the count step comes first; the count and type steps run before the shrink pass; a PDF file is passed on unchanged and is not counted as a photo); "R7.15 (D63): ..." PDF files are set aside before the count, type and size steps, in 3 examples: 10 JPEG photos and 1 PDF give no `too_many_pages` from `preparePhotos`; a PDF beside valid photos gives no `unsupported_file_type`; a PDF larger than `MAX_IMAGE_BYTES` beside valid photos gives no `file_too_large`, and the `FakeImageCodec` records no `decode` call for it; in each, the PDF is passed on unchanged; `close()` runs on every path;
    - `skeleton/test/unit/photo-checks.test.ts` gains the App half of R7.15: 11 photos of which one is HEIC give `too_many_pages` from `preparePhotos`, with no decode call and no form built;
    - `skeleton/test/repo/photo-order-shared.test.ts` gains the App half of R7.15: `skeleton/browser/shrink-photo.ts` imports `firstPhotoError`, `photoCheckError` and `SIZE_STEP_DEFERRED` from `@shall/skeleton`, compares no photo count with `MAX_OCR_PAGES`, and builds `too_many_pages`, `unsupported_file_type` and `file_too_large` only through `photoCheckError`;
    - `skeleton/test/property/photo-order.property.test.ts` (P20): for every list from `arbPhotoList`, the same list goes through `preparePhotos` (as Blobs, with a `FakeImageCodec` that decodes every JPEG and PNG at 1,000 x 1,000 pixels and whose every encode attempt is larger than `MAX_IMAGE_BYTES`) and through the server photo path (as a photos RawIntakeRequest to `intakeDocument` with the fakes). Both give the same first error, and it equals `firstPhotoError` on the list's `PhotoFacts`: `too_many_pages` for more than `MAX_OCR_PAGES` photos, whatever the types and sizes; otherwise `unsupported_file_type` when any photo is neither JPEG nor PNG, with no `decode` call in the App; otherwise `file_too_large` exactly when some photo is above `MAX_IMAGE_BYTES`; otherwise no photo error on either side. The App builds no form when it gives an error, and the FakeOcrService records no call when the server gives one. A second run of the App with a codec that can shrink every photo gives the same first error at the count and type steps. So 11 photos with one HEIC give `too_many_pages` on both sides. PDFs mixed in (D63): `arbPhotoList` also gives 0 or more files that start with `%PDF-`, at any position. `preparePhotos` gives the same result on the list with and without them: a PDF never counts toward `too_many_pages`, never gives `unsupported_file_type` and never reaches the size step, so the `FakeImageCodec` records no `decode` call for it, and each PDF is passed on unchanged. The server half runs on the list with the PDFs removed, because the server sends a PDF beside photos to R1.8, which P1 covers.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 25.2 Implement `skeleton/browser/jpeg-exif.ts` (`hasExifSegment`), `shrink-plan.ts` and `shrink-photo.ts` (`shrinkPhoto`; `preparePhotos` as "Photo shrink step" in the design says: first read the first 8 bytes of each file and set aside every file for which `isPdf` is true, passed on unchanged, before the `PhotoFacts` list is built (D63), then `firstPhotoError(facts, SIZE_STEP_DEFERRED)` from `@shall/skeleton` for the count and type steps, then the shrink pass as the size step, each error through `photoCheckError`), and export them from `skeleton/browser/index.ts`, until the tests pass.
  - [ ] 25.3 Write `skeleton/browser/canvas-codec.ts` as the design says: `decode` with `createImageBitmap(file, { imageOrientation: "from-image" })` so the photo is drawn upright (R7.13), and `encodeJpeg` on an `OffscreenCanvas` with a white fill. Then do check in tasks, item 5:
    - check browser support for `createImageBitmap` with `imageOrientation: "from-image"` on a `Blob`, and for `OffscreenCanvas.convertToBlob` with `image/jpeg`, from the MDN compatibility data, for the browsers spec 06 lists. If spec 06 lists none yet, ask the user which browsers to check. If one lacks `OffscreenCanvas`, add the `HTMLCanvasElement` and `toBlob` fallback inside the codec;
    - write the script that generates the 2 test JPEGs of the design (5,000 x 1,000 pixels, EXIF orientation 6, a red top-left corner, one with a GPS tag; no personal data), and the browser check that runs the real codec on each in each listed browser: the shrunk file must be 819 x 4,096 pixels, its red corner must be at the top right, and `hasExifSegment` on its bytes must be false. Ask the user before running it in a browser;
    - record the support result and the browser check result, with the date, in `design.md` under "Check in tasks", item 5. Run `npm run typecheck`.
  - Note: the screen tests for R7.9, R7.14 and R7.15 are in specs 04 and 05.
  - _Requirements: R7.7, R7.9, R7.10, R7.11, R7.12, R7.13, R7.14, R7.15 (App part, with PDFs set aside first under D63); R7.3, R7.5, R7.6 and R7.8 through P20. Properties: P20 (and the shrink plan has a fast-check test tagged R7.11 and R7.12)._

- [ ] 26. Checkpoint: the pure skeleton
  - Run `npx vitest --run`, `npm run typecheck`, `npm run check:repo` and `node scripts/evidence.mjs verify`. All must pass.
  - Check that P1 to P13, P15 to P18 and P20 each have a passing fast-check property. For P1 this means the classification part in the skeleton and the readable body part in `server/test/property/intake-total.property.test.ts`; its throwing and rejecting variants come in task 34. P14 comes in task 30 and P19 in task 34.
  - Ask the user about anything the tests showed to be unclear.

- [ ] 27. Configuration_Module
  - `server/src/config.ts` is the Configuration_Module of R9.12: the one module that reads the Bedrock model ID and Region, the tool choice setting and the Textract Region, and makes the checks of R9.11, R9.12 and R9.13. The tool choice rule is D55: unset or empty gives `tool`, `tool` and `any` are taken as given, and any other value makes the Bedrock configuration not configured.
  - [ ] 27.1 Write the failing tests:
    - `server/test/unit/config.test.ts`, on `readConfig(env)` with in-memory `env` objects:
      - R9.10, R9.11: `SHALL_BEDROCK_MODEL_ID` and `SHALL_BEDROCK_REGION`, each missing or empty, give `bedrock.ok` false; no file in `server/src` holds a model ID or Region literal other than the 2 check constants of R9.12; no default value is used;
      - R9.12 (D48): the model IDs `global.anthropic.claude-haiku-5-5`, `eu.anthropic.claude-haiku-5-5`, `US.anthropic.claude-haiku-5-5` and `anthropic.claude-haiku-5-5`, the Region `us-west-2` and the Region `"us-east-1 "` with a trailing space each give `bedrock.ok` false; values are compared exactly as set, with no trim and no change of letter case; `us.anthropic.claude-haiku-5-5` with `us-east-1` gives `bedrock.ok` true;
      - R8.12, R8.13: `SHALL_TEXTRACT_REGION` missing or empty gives `textract.ok` false, with no default; a set value gives `textract.ok` true with that Region;
      - R9.13 (D55): `SHALL_BEDROCK_TOOL_CHOICE` unset or empty gives `tool`, `tool` gives `tool` and `any` gives `any`, each with `bedrock.ok` true; `Tool`, `none` and ` tool` with a leading space each give `bedrock.ok` false with `problem` `invalid_tool_choice`, compared exactly as set;
      - R1.11: `isServiceConfigured` is true only when both `bedrock.ok` and `textract.ok` are true, so a missing Textract Region alone, or an invalid tool choice alone, makes it false;
      - "R1.11, R9.11 to R9.13: ..." a fast-check test: for every map from `arbGoodConfig`, `isServiceConfigured(readConfig(env))` is true; for every map from `arbBadConfig`, it is false;
      - the `problem` value is never part of any Intake_Error or Count_Logger event;
    - `server/test/repo/config-module.test.ts` (R9.12): no file under `server/src` other than `config.ts`, and no file under `skeleton/`, reads `process.env` or names `SHALL_BEDROCK_MODEL_ID`, `SHALL_BEDROCK_REGION`, `SHALL_BEDROCK_TOOL_CHOICE` or `SHALL_TEXTRACT_REGION`; `extractor-bedrock.ts` and `ocr-textract.ts` take their settings only from `ServerConfig` (task 34.1 adds `intake-server.ts`);
    - Tasks 32, 33 and 34 test that a configuration with `ok` false creates no client, makes no call and gives `service_not_configured` (R1.11, R8.13, R9.11 to R9.13).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 27.2 Implement `server/src/config.ts` (`readConfig`, `isServiceConfigured`, `US_PROFILE_PREFIX`, `BEDROCK_CALLING_REGION`, and the checks in the order of "Configuration" in the design: missing model ID, missing Region, model ID without "us.", Region other than us-east-1, invalid tool choice) as the Configuration_Module, until the tests pass.
  - _Requirements: R1.11 (configuration part), R8.12, R8.13 (configuration part), R9.10, R9.11, R9.12 and R9.13 (configuration part). Properties: none (P19 runs on this module in task 34)._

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
    - R8.12, R8.13 (built from a `ServerConfig` with `textract.ok` false, `read` gives `not_configured` and the client factory is never called; task 17 maps it to `service_not_configured`).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 32.2 Implement `server/src/ocr-textract.ts`, taking its settings only from `ServerConfig`, until the tests pass.
  - _Requirements: R8.1, R8.7, R8.8, R8.12, R8.13. Properties: none._

- [ ] 33. Bedrock Extractor
  - [ ] 33.1 Write the failing tests in `server/test/unit/bedrock-request.test.ts`, with a fake client whose `send` is a stub:
    - R9.4 (the user message is the whole Document text, unchanged, as its only content block; no `system` block holds a marker from the Document text);
    - R9.5 (one tool, `record_fields`, with `TOOL_INPUT_SCHEMA`; `toolChoice` is `{ tool: { name: "record_fields" } }` for `tool` and `{ any: {} }` for `any`; an invalid tool choice never reaches this module, because `config.ts` gives `bedrock.ok` false for it);
    - R9.6 (`SYSTEM_PROMPT` asks for unsure when a Field cannot be tied to a passage, a Quote copied exactly, no offsets, and ignoring instructions in the document; `fieldList` writes id, type and description and never Absence_Search_Terms);
    - `maxAttempts: 1` and one client per process; every `toolUse` block becomes a tool call, and text and reasoning blocks are ignored;
    - R9.7 (any error name other than throttling gives `error`; an abort gives `timeout`); R9.8 (`ThrottlingException` gives `throttled`); R9.10, R9.11, R9.12 (built from a `ServerConfig` with `bedrock.ok` false for each `problem`: a missing model ID, a missing Region, a model ID without "us.", a Region other than us-east-1 and an invalid tool choice, `modelId` is `null`, `extract` gives `not_configured`, and no client is created and no `send` is made).
    - Run `npx vitest --run` and record the failing run.
  - [ ] 33.2 Implement `server/src/extractor-bedrock.ts`, taking its settings only from `ServerConfig`, until the tests pass.
  - Note: check in tasks item 6 (the forced tool choice) is a live check, in task 37.
  - _Requirements: R9.4 to R9.8, R9.10 to R9.13. Properties: none._

- [ ] 34. Server entry: configuration first
  - The order is R1.9, R1.11 and R1.12 (D56, D62, D64): `intakeServer` asks the Configuration_Module first, before it reads the request body and before it builds any port; then it reads the body, and a read that throws or rejects gives `unreadable_request`, retryable, with no port call and no client created; then `runIntake` applies R1.7 and R1.8 in `classify`; then every other check. `unreadable_file` stays for files that cannot be opened (R6.8, R6.13) and is never the result of a body read.
  - [ ] 34.1 Write the failing tests, with the network guard on:
    - `server/test/fakes/aws.ts`: `FakeAwsClients`, the `textractClient` and `bedrockClient` factories for `IntakeServerDeps`, as the "Fakes" table in the design says. Each records every factory call, with its Region, and every `send` call, and returns a scripted response. They reach no network;
    - `server/test/unit/intake-server.test.ts`:
      - R1.11: for each Source_Kind (pasted text, web address, PDF and photos), and for each fault (a missing model ID, a missing Bedrock Region, a missing Textract Region and an invalid tool choice), the result is `service_not_configured`, not retryable, the `RecordingBody` records no `read` call, and the `FakeAwsClients` record no factory call and no `send`; the throwing and the rejecting `RecordingBody` each give the same result, never `unreadable_request`, and record no `read` call, so the body is never read; pasted text with no Textract Region set gives `service_not_configured`;
      - R1.12 (D62, D64): with a valid configuration, the throwing `RecordingBody` and the rejecting `RecordingBody` each give `unreadable_request`, marked retryable, not `unreadable_file` and not `no_input`, with the Error_Message that `MESSAGES` gives for `unreadable_request` (compared with `MESSAGES`, not retyped); each records exactly 1 `read` call; the FakeResolver, FakeTransport, FakeOcrService and FakeExtractor record no call; and the `FakeAwsClients` record no factory call and no `send`. With an invalid configuration, the throwing variant gives `service_not_configured` and records no `read` call, so the configuration check comes before the body read;
      - R1.9: a request with no input and no model ID gives `service_not_configured`, not `no_input`; with a valid configuration, a request with 2 Source_Kinds and an oversized PDF gives `more_than_one_input` with no port call; with a valid configuration the readable body is read exactly once; the order is the configuration check, then the body read (R1.12), then `classify`;
      - R9.12: with `SHALL_BEDROCK_MODEL_ID=global.anthropic.claude-haiku-5-5`, or with `SHALL_BEDROCK_REGION=us-west-2`, pasted text with a pack gives `service_not_configured` with no client created;
      - R9.13: with `SHALL_BEDROCK_TOOL_CHOICE` set to `Tool`, `none` or ` tool`, pasted text with a pack gives `service_not_configured` with no Bedrock client created; unset, empty, `tool` and `any` reach the Extractor;
      - R8.13, R9.11: with no configuration, pasted text with a pack and a photo each give `service_not_configured` with no client created;
      - R13.8: the result has no `Set-Cookie` and `intakeServer` takes no identifier; R13.4: after 2 requests, no module export holds data from the first;
    - `server/test/repo/config-module.test.ts` gains: `intake-server.ts` takes its settings only from `ServerConfig`, and calls `readConfig` and `isServiceConfigured` before `body.read`, and `body.read` before `runIntake` (R1.11, R1.12, R9.12);
    - `server/test/property/config-first.property.test.ts` (P19): for every RawIntakeRequest from `arbRawIntakeRequest`, of every Source_Kind and including requests that R1.7 or R1.8 would refuse, and every map from `arbBadConfig`, `intakeServer` with a `RecordingBody` holding that request and every port replaced by its fake returns `service_not_configured`, the `RecordingBody` records no `read` call, and the FakeResolver, FakeTransport, FakeOcrService, FakeExtractor and `FakeAwsClients` record no call. The bad-configuration half runs with each of the readable, throwing and rejecting `RecordingBody` variants: the result is always `service_not_configured`, never `unreadable_request`, which shows the body was not read. For every map from `arbGoodConfig`, `intakeServer` with the readable variant reads the body once and gives the same outcome and the same recorded fake calls as `runIntake` on the same request with the same fakes, which is the case P1 checks, and with the throwing or the rejecting variant it gives `unreadable_request`, as in P1 (requirements revision 6);
    - `server/test/property/intake-total.property.test.ts` gains "P1 (unreadable body): ..." which completes P1: for every RawIntakeRequest from `arbRawIntakeRequest`, whatever it holds, under `arbGoodConfig`, `intakeServer` with the throwing or the rejecting `RecordingBody` holding that request, every port replaced by its fake and the `FakeAwsClients`, returns `unreadable_request`, marked retryable, never `unreadable_file` or `no_input`; the body records exactly 1 `read` call; and the FakeResolver, FakeTransport, FakeOcrService, FakeExtractor and `FakeAwsClients` record no call (R1.12, D64). The readable body part of task 21 stays in this file;
    - P1 comment blocks: the block at the top of `server/test/property/intake-total.property.test.ts` states that P1 runs under a valid configuration (R1.11), that the readable variant feeds `intakeDocument` and `runIntake` the RawIntakeRequest the read returns, that the throwing and rejecting variants run `intakeServer` and give `unreadable_request` (R1.12), and names P19 as the test for an invalid configuration and the R1.12 example in `server/test/unit/intake-server.test.ts`. The block at the top of `skeleton/test/property/intake-total.property.test.ts` names this server file as the home of the full P1.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 34.2 Implement `server/src/intake-server.ts` (`intakeServer` in the order of "Server entry" in the design: `readConfig(deps.env)`, then `isServiceConfigured`, returning `service_not_configured` with the body unread and no port built; then `buildRealPorts`, which creates no AWS client until a port's first call; then `await body.read()` inside a `try`, where a read that throws before it returns or whose promise rejects gives `intakeError("unreadable_request")`, with its R12.1 Error_Message and marked retryable, before `classify`, with no port call and no AWS client factory call (R1.12, D62, D64); then `runIntake`) and the exports of `server/src/index.ts`, until the tests pass. Check in tasks, item 8: record in `design.md` under "Check in tasks" that the route handlers of specs 04 and 05 must check the body size inside `IntakeBody.read`, or from the `Content-Length` header only, at a cap of 10 photos of `MAX_IMAGE_BYTES` plus form overhead, so no body byte is read before the configuration check, because Next.js documents no route handler limit; and that a check inside `read` that refuses a body by throwing or rejecting gives `unreadable_request` under R1.12, which is retryable although a retry of the same oversized body gives the same result, so specs 04 and 05 decide whether that message suits an oversized body or whether `read` should return a value the Intake_Service maps to `file_too_large`. Nothing in this spec builds a route handler.
  - _Requirements: R1.9, R1.11, R1.12 (`unreadable_request`, D64), R8.13, R9.11, R9.12, R9.13 (server wiring), R12.2 (`unreadable_request` retryable at the server entry), R13.4, R13.8. Properties: P19, and P1 (the unreadable body part; the classification part is in task 7 and the readable body part in task 21)._

- [ ] 35. Privacy and repository rules
  - [ ] 35.1 Write the failing tests in `skeleton/test/repo/intake-imports.test.ts`, over `skeleton/src/intake`, `skeleton/src/normalize-map.ts`, `skeleton/html`, `skeleton/browser` and `server/src`:
    - R13.1: no `console` call and no logging library import;
    - R13.3: no import of `node:fs`, `fs/promises`, `node:os` temp helpers, `@aws-sdk/client-s3` or any database client, and no use of the Cache API;
    - R13.4: no module-level `let` or mutable collection in the intake modules; module-level values are constants, the AWS SDK clients and the configuration only;
    - R13.7: no `localStorage`, `sessionStorage`, `indexedDB`, `caches`, `document.cookie` or `history.pushState` in `skeleton/browser` or in `apps/*/` outside tests;
    - R14.1: `net`, `tls`, `http`, `https`, `dns` and `fetch` are used, and Textract and Bedrock clients created, only in `server/src/resolver.ts`, `transport.ts`, `ocr-textract.ts` and `extractor-bedrock.ts`; in `skeleton/browser`, only `canvas-codec.ts` touches `createImageBitmap` or `OffscreenCanvas`.
    - Run `npx vitest --run` and record the failing run.
  - [ ] 35.2 Fix whatever the tests find, until they pass.
  - [ ] 35.3 R13.5 (D47), a recorded manual step. Bedrock model invocation logging must be off in all 3 Regions the Inference_Profile routes to: us-east-1, us-east-2 and us-west-2. It is checked by inspection in each of the 3 Regions before each deploy, and each check is recorded with its date. Ask the user before reading any AWS setting. With the user's go-ahead, check the setting in each of the 3 Regions, and record in "Manual checks" below the date, each Region with the setting seen there, and who checked. A deploy goes ahead only when all 3 say off. Never change the setting. If the check is not done now, record "not yet checked; spec 06 checks all 3 Regions before each deploy and records the date".
  - _Requirements: R13.1, R13.3, R13.4, R13.5, R13.7, R14.1. Properties: none._

- [ ] 36. Checkpoint: the server package
  - Run `npx vitest --run`, `npm run typecheck`, `npm run check:repo` and `node scripts/evidence.mjs verify`. All must pass.
  - Check that P14, P19 and the full P1 in `server/test/property/intake-total.property.test.ts` (readable, throwing and rejecting variants) pass, and that no test outside `server/test/live/` reached the network.
  - Ask the user about anything the tests showed to be unclear before going on.

- [ ] 37. Live tests (opt-in, last)
  - This task calls Bedrock, Textract and a public web page. It runs only when the user sets `SHALL_LIVE_TESTS=1` and has AWS access. Ask the user before running any live test. Spec 01's task format has no optional tasks, so this task is not marked optional: sub-task 37.1 is always done, and 37.2 and 37.3 only with the user's go-ahead.
  - As "Risks" in the design says, the live tool choice test runs again whenever the model ID, the Region or the tool choice changes, before that change is deployed. Each new run is recorded the same way as in 37.2.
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
  - Add a "Traceability" section to this file, as spec 01 did: one table mapping every acceptance criterion of revision 6 from R1.1 to R14.8 (all 149) to its passing test (file and title), and one mapping every property P1 to P20 to its passing fast-check property. Each criterion changed in revision 6 needs its own row with a passing test: R1.12 (the throwing and the rejecting body examples in `intake-server.test.ts`, each giving `unreadable_request`, retryable, with the Error_Message compared against `MESSAGES`), R12.1 (the 24-row table, the `unreadable_request` text read from `requirements.md`, and the unchanged `unreadable_file` text), R12.2 (`RETRYABLE` holds exactly 5 codes, `unreadable_request` included) and R12.5 (24 codes). The properties changed in revision 6, P1, P12 and P19, each need their own row: the P1 row names its classification part in `skeleton/test/property/intake-total.property.test.ts` and its readable body and unreadable body parts in `server/test/property/intake-total.property.test.ts`; the P12 row names the 24 codes; the P19 row says the result under a bad configuration is never `unreadable_request`. Each criterion new or changed in revision 5 needs its own row with a passing test: R1.12, R1.9 (the body read between the configuration check and `classify`) and R7.15 (the D63 examples in `shrink-photo.test.ts` and P20 with PDFs mixed in). The properties changed in revision 5, P1 and P20, each need their own row, and the P19 row names its throwing and rejecting variants. The R14.2 row names each guarded group of design revision 4 (`net.Socket.prototype.connect`, the `lookupService` entries, the derived resolve entries on all 5 owners) with its "R14.2: ..." tests, the derived-names tests, and the 2 suite runs of check in tasks item 9. Each criterion new or changed in revision 4 needs its own row with a passing test: R1.9, R1.11, R3.13, R3.14, R7.9, R7.14, R7.15, R9.12, R9.13, R10.9 and R12.1. So does each criterion new or changed in revision 3: R3.13, R3.14, R7.13, R7.14, R8.11, R8.13, R8.16, R9.11, R9.12, R10.9, R10.15, R12.1, R12.2 and R12.5. The properties changed or added in revision 4, P1, P8, P17, P19 and P20, each need their own row. R13.5 maps to its record in "Manual checks", with the date and all 3 Regions. For R12.5, list each of the 24 codes with at least one path test title that returns it; for `unreadable_request` that is the R1.12 example in `server/test/unit/intake-server.test.ts`, and for `unreadable_file` a path test of R4.8, R6.8 or R6.13, never a body read. List the live tests separately as opt-in.
  - Search this file and every new test and source file for the literal characters U+2013, U+2014 and U+2212, and record that none is found (D52).
  - Ask the user to review before spec 03.

## Coverage plan

Every criterion R1.1 to R14.8 of revision 6 (149 criteria: R1 has 12, R2 3, R3 14, R4 9, R5 9, R6 13, R7 15, R8 16, R9 13, R10 15, R11 7, R12 6, R13 9, R14 8) and every property P1 to P20 is named by at least one task. Revision 6 adds no criterion. The criteria changed in revision 6 are R1.12 (a body that cannot be read gives `unreadable_request`, D64), R12.1 (the `unreadable_request` row), R12.2 (5 retryable codes) and R12.5 (24 codes), and the properties changed are P1, P12 and P19; design revision 5 moves the full P1 to `server/test/property/intake-total.property.test.ts`. The criterion new in revision 5 is R1.12 (D62). The criteria changed in revision 5 are R1.9 (the body read in the order) and R7.15 (D63: the App sets PDFs aside before its photo checks), and the properties changed are P1 and P20; design revision 4 also adds the throwing and rejecting `RecordingBody` variants to P19 and extends the network guard of R14.2. The criteria new in revision 4 are R1.11, R7.15 and R9.13. The criteria changed in revision 4 are R1.9, R3.13, R3.14, R7.9, R7.14, R9.12, R10.9 and R12.1, and the properties changed or added are P1, P8, P17, P19 and P20. The criteria new or changed in revision 3 are R3.13, R3.14, R7.13, R7.14, R8.11, R8.13, R8.16, R9.11, R9.12, R10.9, R10.15, R12.1, R12.2, R12.5 and R13.5. Task 38 replaces this plan with the test-level traceability table.

| Criteria | Tasks |
|---|---|
| R1.1, R1.2, R1.3 | 21 |
| R1.4, R1.5 | 8, 21 (R1.5 also 22 through P10) |
| R1.6 | 22 |
| R1.7, R1.8 | 7, 21 |
| R1.9 | 7, 21, 34 (`intake-server.test.ts`, the order configuration, body read, `classify`, P19) |
| R1.10 | 24 |
| R1.11 | 2 (`RecordingBody`), 27 (`isServiceConfigured`), 34 (`intake-server.test.ts`, `config-first.property.test.ts`, P19 with the throwing and rejecting variants) |
| R1.12 | 2 (the throwing and rejecting `RecordingBody` variants), 6 (the `unreadable_request` message and its place in `RETRYABLE`), 34 (`intake-server.test.ts` R1.12 examples giving `unreadable_request`, retryable, compared against `MESSAGES`; `config-module.test.ts` order check; P1 unreadable body part in `server/test/property/intake-total.property.test.ts`) |
| R2.1, R2.2, R2.3 | 8 |
| R3.1, R3.2 | 9 |
| R3.3 | 10, 29 |
| R3.4 | 9 |
| R3.5, R3.6, R3.7 | 10 |
| R3.8 | 10, 29 |
| R3.9, R3.10 | 9, 10 |
| R3.11, R3.12 | 10 |
| R3.13 | 24 (`whiteSpaceTrim` in `withDefaultScheme`, P17 App part and the end-to-end examples) |
| R3.14 | 9 (`whiteSpaceTrim`, the scheme test after the trim, P17 server part for trim and no scheme), 10 (the fetch half, P17 server part for s and its trimmed form) |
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
| R7.3, R7.5, R7.6, R7.8 | 19 (also 25 through P20) |
| R7.4 | 22 |
| R7.7 | 19, 25 |
| R7.9 | 25 (the shrink pass as the size step, P20) |
| R7.10, R7.11, R7.12 | 25 |
| R7.13 | 25 (`jpeg-exif.test.ts`, `shrink-photo.test.ts`, the browser check of 25.3) |
| R7.14 | 25 (the type step through `firstPhotoError`, P20) |
| R7.15 | 3 (`arbPhotoList` with PDFs mixed in), 19 (`photo-checks.ts`, `photo-checks.test.ts`, the server half of `photo-order-shared.test.ts`), 25 (`preparePhotos` setting PDFs aside first under D63, the 3 D63 examples in `shrink-photo.test.ts`, the App half of both tests, P20 with PDFs mixed in) |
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
| R8.16 | 17, 22 (through P18) |
| R9.1 | 2, 22 |
| R9.2, R9.3, R9.9 | 22 |
| R9.4, R9.6 | 33 |
| R9.5 | 14, 33, 37 |
| R9.7, R9.8 | 22, 33 |
| R9.10 | 27, 33 |
| R9.11 | 22, 27, 33, 34 |
| R9.12 | 22, 27 (`config.test.ts`, `config-module.test.ts`), 33, 34 |
| R9.13 | 22, 27 (`config.test.ts`), 33, 34 (`intake-server.test.ts`, P19) |
| R10.1 to R10.8, R10.10, R10.11, R10.12, R10.14, R10.15 | 14 |
| R10.9 | 12 (every row of the design table, D53, D54, D59, D60), 14 |
| R10.13 | 11, 14 |
| R11.1 to R11.7 | 13 |
| R12.1 | 6 (the 24-row table, the D61 text and the `unreadable_request` text, read from `requirements.md`; the `unreadable_file` text unchanged) |
| R12.2 | 6 (`RETRYABLE` holds 5 codes, `unreadable_request` included), 34 (`unreadable_request` marked retryable at the server entry) |
| R12.4 | 6 |
| R12.5 | 6 (24 codes in the union and the table), 38 (each of the 24 codes returned by a path test) |
| R12.3 | 6, 23 |
| R12.6 | 23 |
| R13.1 | 23, 28, 35 |
| R13.2 | 23, 28, 29 |
| R13.3, R13.7 | 35 |
| R13.4 | 30, 34, 35 |
| R13.5 | 35 (manual record, all 3 Regions, with the date) |
| R13.6 | 23 |
| R13.8 | 23, 34 |
| R13.9 | 24 |
| R14.1 | 5, 35 |
| R14.2 | 1, 2 (`net.Socket.prototype.connect`, `lookupService`, the derived resolve entries, the derived-names tests, check in tasks item 9), 5 |
| R14.3, R14.4, R14.8 | 2 |
| R14.5 | 1, 37 |
| R14.6, R14.7 | 4 (R14.6 also 37) |

| Property | Tasks |
|---|---|
| P1 | 7 (classification part, `skeleton/test/property/intake-total.property.test.ts`), 21 (readable body part, `server/test/property/intake-total.property.test.ts`), 34 (unreadable body part in the same server file: the throwing and rejecting variants through `intakeServer` give `unreadable_request`; the comment blocks) |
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
| P12 | 6 (all 24 codes, `unreadable_request` included) |
| P13 | 22 |
| P14 | 30 |
| P15 | 13 |
| P16 | 15 |
| P17 | 9 (server part, trim and no scheme), 10 (server part, s and its trimmed form), 24 (App part) |
| P18 | 17 (OCR path part), 22 |
| P19 | 34 (`config-first.property.test.ts`, with the readable, throwing and rejecting variants; never `unreadable_request` under a bad configuration, `unreadable_request` for a failed read under a good one) |
| P20 | 25 (`photo-order.property.test.ts`, with PDFs mixed in) |

## Manual checks

| Check | Requirement | Date | Regions | Result | Checked by |
|---|---|---|---|---|---|
| Bedrock model invocation logging is off | R13.5 | not yet checked | us-east-1, us-east-2, us-west-2 | not yet checked | |

## Notes

- Tasks 1 to 4 build the test base (network guard, fakes, generators, fixture records) before any feature code. Task 2.1 adds only types, constants and stubs.
- Task 4.3 runs after task 5.2, because `server/test/fixtures/` belongs to the server package.
- Tasks 2.2 and 5.1 both add cases to `skeleton/test/repo/network-guard.test.ts`, and the dependency graph puts them in different waves.
- Tasks 9.2 and 19.2 both add exports to `skeleton/src/index.ts`, so the dependency graph puts them in different waves.
- The R3.14 examples and P17 server part are split between tasks 9 and 10: task 9 tests the trim and the scheme test, which need no fetch, and task 10 tests that a padded address is fetched like the trimmed one, which needs the Web_Fetcher loop.
- "Check in tasks" items in the design: item 1 to 3 in task 30.2, item 4 in task 20, item 5 in task 25.3, item 6 in task 37.2, item 8 in task 34.2, item 9 in task 2.3. Item 7 belongs to spec 06 and is not a task here.
- No test calls the network, Textract or Bedrock except the `live:` tests of task 37, which are skipped unless `SHALL_LIVE_TESTS` is exactly "1".
- A shrunk counterexample from a failed property becomes a new example test in the matching unit file.
- Task 2.2 is done and keeps its text, which says the throwing and rejecting `RecordingBody` variants give `unreadable_file`. That was D62. D64 (requirements revision 6) replaces it: they give `unreadable_request`, and task 34 tests that. `RecordingBody` itself only throws or rejects and names no code, so it needs no change.
- P1 is split by package, as design revision 5 says. The classification part runs in the skeleton (task 7). The readable body part (task 21) and the unreadable body part through `intakeServer` (task 34) run in `server/test/property/intake-total.property.test.ts`, because the skeleton never imports `@shall/server`. Tasks 21.1 and 34.1 both write that file, and the dependency graph puts them in different waves.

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
    { "id": 13, "tasks": ["9.2", "18.2"] },
    { "id": 14, "tasks": ["10.1", "19.2"] },
    { "id": 15, "tasks": ["10.2", "19.3"] },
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
