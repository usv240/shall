# Requirements Document

Spec: 02-intake-and-extraction

## Revisions

| Rev | Date | Author | Change | Approval |
|---|---|---|---|---|
| 1 | Nov 18, 2026 | Kiro | First draft, then the user's answers D1 to D17 (see "Decisions"). Model is Claude Haiku 5.5 on Bedrock with one forced tool call as the output format (R9.5). Textract synchronous limits recorded, with a 10 MB Page_Image cap and 1-page PDF Page_Images (Limits, R6.11, R6.12). Limits approved or marked "to measure in spec 06" (Limits). Photos are shrunk in the browser and still checked on the server (R7.7). The model gives a Quote with no offsets, and the Field_Resolver finds its one place in the Document (Glossary, R9.6, R10.7, R10.8, R10.13). Value shapes approved (Requirement 11). Blank PDF pages give `unreadable_page` (R8.10). New codes `no_input`, `more_than_one_input` and `page_too_large` (R1.7 to R1.9, R6.11). Photo error order (R7.8). Redirects from https to http are refused, and a bad Redirect target gives `fetch_failed` (R3.6, R3.11, R3.12). 22 error codes (R12.1, R12.5). Properties P1, P5, P7, P8, P9 and P12 updated. | Approved (in revision 3) |
| 2 | Nov 19, 2026 | Kiro | The user's answers to Q1 to Q22, recorded as D18 to D38. Passage_Numbers are read across Span edges, and a number after a minus sign is no Passage_Number (R10.9). More than one PDF gives `more_than_one_input` (R1.8). The App sends only the chosen kind's fields, adds "https://" to an address with no scheme, and shrinks only JPEG and PNG photos, capping the long side at 4,096 pixels (R1.10, R3.13, R3.14, R7.7, R7.9 to R7.12). More non-public ranges (R3.4). A byte order mark decides the charset first (R5.2). A PDF that cannot be split gives `unreadable_file` (R6.10, R6.13). OCR box values up to 0.01 outside the page are clamped (R8.3, R8.6, R8.11). The Textract region comes from configuration with no default (R8.9, R8.12, R8.13). OCR pages are read one at a time and the first failing page decides the error (R8.14, R8.15). Claims with no field name are dropped (R10.10, R10.14). Bedrock may process text in any US Region the inference profile routes to, and the privacy text says so (R13.9). Both timeouts approved, and 2 new limits (Limits). Properties P1, P3, P5, P7 and P8 updated, and P16 to P18 added. | Approved (in revision 3) |
| 3 | Nov 19, 2026 | Kiro | The user's answers to Q23 to Q35, recorded as D39 to D51. A "-" or an en dash between 2 digit runs joins a range, so "$50,000-60,000" holds both numbers (R10.9). The App trims an address and adds "https://" unless it starts with a scheme and "://" (R3.13). The server's "no scheme" test is the same pattern, run on the text as received (R3.14). New code `service_not_configured`, not retryable, for a missing or wrong Bedrock or Textract configuration, giving 23 codes (R8.13, R9.11, R9.12, R12.1, R12.2, R12.5). The exact clamp and sum rule for OCR boxes (R8.11), and the box checks run before blank words are dropped (R8.16). The App refuses a photo that is not JPEG or PNG and draws shrunk photos upright with no EXIF data (R7.13, R7.14). The Field_Resolver's check order (R10.10, R10.15). Invocation logging is checked off in all 3 routed Regions (R13.5). Properties P7, P8, P12, P16, P17 and P18 updated. | Approved |

## Introduction

This spec turns what a person gives the app into the two inputs that spec 01's `runPack` accepts: one Document and one Extraction_Result. The person may paste text, give a web address, upload a PDF, or upload one or more photos. Each becomes exactly one Document with one Origin. A model then reads the Document text into the Fields a Rule_Pack declares, and marks each Field found, absent or unsure.

The model is never trusted. For each found Field, the model gives a Quote. The Field_Resolver finds the one place in the Document where that Quote occurs, and spec 01's `checkPassage` checks the Span at that place. Anything the app cannot verify becomes unsure. Unsure Fields then give "needs human review" under spec 01 R8.1.

This spec has no Clauses and no legal content. It covers the skeleton only. The Greenhouse and Lever readers and the headline scan are in spec 05. They reuse the HTML_Converter and the Address_Policy from this spec.

The rules in `.kiro/steering/legal.md`, `aws.md`, `copy.md` and `testing.md` are binding here. Where this spec and those files differ, raise it as a question rather than pick one. Spec 01 requirements are cited as "spec 01 R<n>.<m>". Terms marked "(spec 01)" keep the meaning given in spec 01's glossary.

## Glossary

- **Document, Origin, OCR_Word, OCR_Threshold, Low_Confidence_Word, Verbatim, Field, Absence_Search_Terms, Extraction_Result, Rule_Pack, Check_Engine, Report, Headline_Scan, Evidence_Passage**: as in spec 01.
- **Span**: a start offset and an end offset in the Document text, in UTF-16 code units, with the text between them, in the form spec 01's `checkPassage` takes.
- **Source_Kind**: what the person gave: pasted text, a web address, a PDF file, or one or more photos.
- **Intake_Request**: one submission by the person of one Source_Kind.
- **Intake_Service**: the skeleton component that turns one Intake_Request into one Document, or into one Intake_Error.
- **Intake_Error**: a refusal with a fixed code from Requirement 12 and its Error_Message. An Intake_Error carries no Document.
- **Error_Message**: the fixed text shown to the person for one Intake_Error code.
- **App**: the page of either Next.js app that runs in the person's browser and sends Intake_Requests.
- **Web_Address**: the text the person enters as the address of a public page.
- **Web_Fetcher**: the component that reads one Web_Address over the network and returns its bytes, content type and Fetch_Record.
- **Resolver**: the component that turns a host name into IP addresses (DNS).
- **Address_Policy**: the rules in Requirement 3 that decide whether a Web_Address and each IP address it resolves to may be read.
- **Public_Address**: an IP address outside every range listed in R3.4.
- **Redirect**: an HTTP response with status 301, 302, 303, 307 or 308 and a Location header.
- **Fetch_Record**: for one fetched page, its final URL after Redirects, the fetch time in UTC, the content type, the byte count, and the SHA-256 of the bytes as received after content decoding.
- **HTML_Converter**: the component that turns HTML bytes into Document text.
- **Excluded_Element**: an HTML element whose content the HTML_Converter drops: `script`, `style`, `noscript`, `template`, `head` (except `title`), `svg`, `iframe` and `object`, and any element with the `hidden` attribute.
- **PDF_Reader**: the component that reads a PDF's page count and, for each page, its text layer.
- **Text_Layer**: the text a PDF page holds as characters, as opposed to an image of text. A hidden text layer that a scanner's own OCR added counts as a Text_Layer in this revision (D4). Spec 04 may revisit this.
- **Text_Layer_Page**: a PDF page whose Text_Layer holds at least `MIN_TEXT_LAYER_CHARS` non-whitespace characters.
- **Page_Image**: one page sent to the OCR_Service: one photo, or a 1-page PDF made from one page of a PDF that is read by OCR.
- **OCR_Service**: the component that sends one Page_Image to Amazon Textract and returns its words, each with text, confidence, bounding box, line and reading order.
- **OCR_Assembler**: the component that builds the OCR Document text and its OCR_Words from the OCR_Service results of every Page_Image, in page order.
- **Extractor**: the interface that sends the Document text and a Rule_Pack's Field declarations to a model on Amazon Bedrock and returns the Model_Output. The model is chosen in configuration (D1).
- **Model_Output**: the raw content the Extractor returns for one Document and one Rule_Pack, before any checking: every tool call in the model's response, with its input as given.
- **Field_Resolver**: the component that turns a Model_Output, the Document and the Rule_Pack's Fields into an Extraction_Result.
- **Model_Claim**: what the Model_Output says about one Field: found with a value and a Quote, absent, or unsure.
- **Quote**: the passage text a Model_Claim gives for a found Field, copied from the Document, with no offsets.
- **Quote_Place**: one occurrence of a Quote in the Document text, found under R10.13.
- **Value_Shape**: the form a found value must take for its Field's value type, listed in Requirement 11.
- **Passage_Number**: a number written in digits in the Document text at a passage Span, as defined in R10.9.
- **Inference_Profile**: a Bedrock cross-region inference profile. Bedrock sends each model call made through it to one of a fixed set of AWS Regions.
- **Privacy_Text**: the text the App shows the person about how their document is handled.
- **Session**: on the server, the handling of one request; in the browser, the time from intake until the person closes or reloads the page.
- **Count_Logger**: the logger that takes only fixed event names, counts, timings, error codes and the model identifier.
- **Fake_Extractor, Fake_OCR_Service, Fake_Fetcher, Fake_Resolver**: test doubles for the Extractor, OCR_Service, Web_Fetcher transport and Resolver, which make no network call. They are described in R14.3, R14.8 and R14.4.
- **Recorded_Fixture**: a saved response of Bedrock, Textract or a public web page, recorded once from a public document, with its source and date.
- **Live_Test**: a test that calls Bedrock, Textract or the network.

## Limits

Each limit is a named constant in one module.

| Constant | Value | Status |
|---|---|---|
| `MAX_DOCUMENT_CHARS` | 200,000 UTF-16 code units | Fixed by spec 01 R3.6 |
| `MAX_PDF_BYTES` | 4 MB (4,194,304 bytes) | Proposed, to measure in spec 06 (D5) |
| `MAX_PDF_PAGES` | 50 | Proposed, to measure in spec 06 (D5) |
| `MAX_IMAGE_BYTES` | 4 MB (4,194,304 bytes) per photo | Proposed, to measure in spec 06 (D5) |
| `MAX_OCR_PAGES` | 10 | Approved (D2) |
| `TEXTRACT_SYNC_MAX_BYTES` | 10 MB (10,485,760 bytes) per Page_Image | Approved, from the Textract quota page (D2) |
| `MIN_TEXT_LAYER_CHARS` | 20 non-whitespace characters per page | Approved (D4) |
| `MAX_FETCH_BYTES` | 5 MB (5,242,880 bytes) after content decoding | Approved (D6) |
| `FETCH_TIMEOUT_MS` | 10,000 ms for the whole fetch, Redirects included | Approved (D6) |
| `MAX_REDIRECTS` | 5 | Approved (D6) |
| `ALLOWED_PORTS` | 80 for http, 443 for https | Approved (D6) |
| `OCR_PAGE_TIMEOUT_MS` | 15,000 ms per Page_Image | Approved (D26) |
| `EXTRACTION_TIMEOUT_MS` | 30,000 ms per Extractor call | Approved (D26) |
| `OCR_BOX_TOLERANCE` | 0.01 of the page, for each bounding box value and sum | Approved (D31) |
| `MAX_PHOTO_LONG_SIDE_PX` | 4,096 pixels on the long side of a photo the App shrinks | Approved (D32) |

Textract source: [Amazon Textract hard limits on documents](https://docs.aws.amazon.com/textract/latest/dg/limits-document.html), checked Nov 18, 2026. Synchronous operations take a document of up to 10 MB in memory, and a PDF or TIFF of 1 page. Images may be up to 10,000 pixels on each side. `MAX_IMAGE_BYTES` is below `TEXTRACT_SYNC_MAX_BYTES`, so a photo that passes R7.3 is within the Textract size limit. `MAX_PHOTO_LONG_SIDE_PX` is below 10,000, so a photo the App shrinks is within the Textract pixel limit. Amplify's quotas page lists no request size limit, so the 4 MB values and the 50-page limit stay proposed until spec 06 measures them.

## Decisions

These are the user's answers to the first review, recorded on Nov 18, 2026. The design cites them as D1 to D17.

- **D1. Model.** The Extractor uses Claude Haiku 5.5 on Amazon Bedrock through the Converse API, with one forced tool call as the output (R9.5). The design looks up the Bedrock model ID and its regional availability and cites the page. The code reads the model ID and region from configuration, with no default (R9.10).
- **D2. Textract.** OCR uses synchronous `DetectDocumentText`, one page per call, with at most 10 OCR pages. A Page_Image is at most 10 MB, and a PDF Page_Image is a 1-page PDF, as the Textract quota page states (see "Limits").
- **D3. PDF libraries.** The design may use pdfjs-dist for page count and Text_Layer text, and pdf-lib for splitting pages for Textract. The design checks and cites each licence and its server-side support. The requirements name no library.
- **D4. Text layer.** `MIN_TEXT_LAYER_CHARS` is 20. A scanner's hidden OCR text layer counts as a Text_Layer for now, and spec 04 may revisit this.
- **D5. Size limits.** PDFs and photos are capped at 4 MB each, PDFs at 50 pages, and OCR at 10 pages. The 4 MB values and 50 pages are to be measured in spec 06. Photos are JPEG or PNG only. The App shrinks photos before upload, and the server still checks their size (R7.7).
- **D6. Fetch limits.** 5 MB, 10,000 ms, 5 Redirects, and ports 80 and 443 are approved.
- **D7. Unsure and Quotes.** The unsure rules are approved as written. The model gives a Quote with no offsets. The Field_Resolver finds the Quote's one place in the Document and builds the Span there (R10.7, R10.13). The design defines how offsets map from normalized text back to the original text.
- **D8. Number check.** R10.9 stays. A value of 85000 with the passage "$85k" gives unsure.
- **D9. Value shapes.** USD only, the 50 states plus DC, and the 6 periods are approved.
- **D10. Blank pages.** Any Page_Image with no words fails the intake. A photo gives `unreadable_photo` (R8.5) and a PDF page gives `unreadable_page` (R8.10).
- **D11. New codes.** `no_input` and `more_than_one_input` are checked first (R1.7 to R1.9). `page_too_large` covers a PDF page above the Textract limit after splitting (R6.11). None of them is retryable.
- **D12. Photo error order.** Count is checked first, then file type, then size (R7.8).
- **D13. Redirects.** A Redirect from https to http gives `blocked_address` (R3.11). A Redirect target that is not a valid absolute URL with a host gives `fetch_failed` (R3.12).
- **D14. Model call failure.** A failed model call gives a retryable Intake_Error and no Report (R9.7, R12.2).
- **D15. One model call per pack.** The Extractor is called at most once per Document and Rule_Pack in one Intake_Request (R9.2).
- **D16. Logs.** No part of a URL is logged (R13.2).
- **D17. Code location.** Pure code goes in `skeleton/src`. Network, Textract and Bedrock code goes in a separate server-only package. The design settles the details.

D18 to D38 are the user's answers to the design's questions Q1 to Q22, recorded on Nov 19, 2026 for revision 2.

- **D18. Numbers at a Quote's edge (Q1).** Digits are read as whole runs in the Document text, across the Span's edges. A run cut by an edge is no Passage_Number, so a Quote "$85" inside "$850" gives unsure (R10.9).
- **D19. Overlapping Quote_Places (Q2).** Each overlapping occurrence of a Quote counts as its own Quote_Place, as R10.13 already says.
- **D20. More than one PDF (Q3).** More than one PDF file in one Intake_Request gives `more_than_one_input` (R1.8).
- **D21. Fields the App sends (Q4).** The App sends only the fields of the Source_Kind the person chose (R1.10). The server rules R1.7 and R1.8 do not change.
- **D22. A photo the App cannot shrink (Q5).** The App shows the `file_too_large` Error_Message and sends nothing (R7.9).
- **D23. HEIC (Q6).** HEIC is not accepted. The App shrinks only JPEG and PNG photos (R7.7, R7.10). D45 adds a refusal in the browser.
- **D24. `page_too_large` (Q7).** The code stays as a guard. No requirement changes.
- **D25. Model ID and Regions (Q8, Q12).** Model calls go through the US Inference_Profile `us.anthropic.claude-haiku-5-5`, called from us-east-1. Bedrock may process the Document text in any US Region the profile routes to, and the Privacy_Text says so (R13.9). The design lists the Regions. The code still holds no default model or Region (R9.10).
- **D26. Timeouts (Q9).** `OCR_PAGE_TIMEOUT_MS` of 15,000 ms and `EXTRACTION_TIMEOUT_MS` of 30,000 ms are approved.
- **D27. HTML_Converter location (Q10).** The HTML_Converter lives in a separate `skeleton/html/` subpath, so `skeleton/src` keeps no runtime dependencies.
- **D28. Minus signs (Q11).** A run of digits directly after a minus sign is no Passage_Number, so a value number that appears only as "-5" gives unsure. R10.9 and P8 now say the same thing. D39 changes which "-" counts as a minus sign.
- **D29. Forced tool choice (Q13).** The Extractor keeps the forced `tool` choice. An opt-in Live_Test checks that Bedrock accepts it for the configured model, and the fallback is the `any` choice with a single tool.
- **D30. Textract Region (Q14).** The Textract Region comes from its own configuration value, with no default in code. If it is not set, no Textract call is made (R8.12, R8.13). D44 changes the result from `ocr_failed` to `service_not_configured`.
- **D31. OCR box tolerance (Q15).** A bounding box value or sum up to `OCR_BOX_TOLERANCE` (0.01) outside the page is clamped to the page edge. Anything further outside gives `ocr_failed` (R8.3, R8.6, R8.11).
- **D32. Photo long side (Q16).** The App's shrink step also caps the long side of each JPEG or PNG photo at `MAX_PHOTO_LONG_SIDE_PX` (4,096 pixels), even for a photo under `MAX_IMAGE_BYTES` (R7.11, R7.12).
- **D33. PDF split failure (Q17).** A PDF that cannot be split into 1-page Page_Images gives `unreadable_file` (R6.10, R6.13).
- **D34. Address with no scheme (Q18).** The App adds "https://" before an address with no scheme. The server adds nothing, and still gives `bad_address` for an address without a scheme (R3.13, R3.14). D40 and D51 change how the App and the server decide that an address has no scheme.
- **D35. More non-public ranges (Q19).** 192.0.0.0/24, 2001::/32, 64:ff9b:1::/48 and 100::/64 are non-public (R3.4).
- **D36. Byte order mark (Q20).** The HTML_Converter follows the WHATWG Encoding Standard: a byte order mark wins over the charset in the content type and the `meta` element (R5.2).
- **D37. OCR page order (Q21).** Page_Images are read one at a time in page order. The first failing page decides the Intake_Error, and later pages are not sent (R8.14, R8.15).
- **D38. Claims with no field name (Q22).** A Model_Claim with no string field name is dropped. A Field left with no claim is unsure under R10.3 (R10.14).

D39 to D51 are the user's answers to the design's questions Q23 to Q35, recorded on Nov 19, 2026 for revision 3.

- **D39. Range dashes (Q23).** This replaces the minus sign part of D28. A "-" (U+002D) or an en dash (U+2013) directly before a digit run is a minus sign only when no character of the Span comes before it, or when the nearest character before it in the Span, skipping spaces (U+0020), is not a digit. Otherwise it joins a range, and the run after it can be a Passage_Number. So "$50,000-60,000" and "$50,000 - 60,000" both hold 50000 and 60000. A run after a minus sign is still no Passage_Number. U+2212 MINUS SIGN is always a minus sign, as in revision 2 (R10.9, P8).
- **D40. Address text in the App (Q24).** The App trims the text first. It sends the trimmed text as it is when it starts with "http://" or "https://" in any letter case, or with another scheme followed by "://". Otherwise it sends "https://" followed by the trimmed text. The Address_Policy then runs as usual, so "localhost:8080" becomes "https://localhost:8080" and gives `blocked_address`, and "ftp://example.com" gives `blocked_address` under R3.9 (R3.13, P17).
- **D41. Exact box rule (Q25).** The clamp and the checks of R8.6 compare plain double values with no epsilon. When step 2 of R8.11 changes width, the new width is the smaller of the old width and 1 minus left, and the same holds for height and top. R8.6 then checks left plus width at most 1 and top plus height at most 1 exactly. This matches the design's "OCR box clamp" (R8.11, P16).
- **D42. Box checks before blank words are dropped (Q26).** Within one Page_Image, the clamp of R8.11 and the checks of R8.6 run on every word, blank words included, before blank words are dropped (R8.4) and before the no-words checks (R8.5, R8.10). So a page with only blank words and one bad box gives `ocr_failed` (R8.16, P18).
- **D43. Sequential OCR (Q27).** Page_Images are still read one at a time (R8.14 is unchanged). Spec 06 measures the time for 10 pages.
- **D44. Missing configuration (Q28).** The new code `service_not_configured` is not retryable. A missing model identifier or region (R9.11) and a missing Textract region (R8.13) give it, in place of `extraction_failed` and `ocr_failed`. Its Error_Message names no setting. There are now 23 codes (R12.1, R12.2, R12.5, P12).
- **D45. Other photo types in the App (Q29).** The App refuses a photo that is not JPEG or PNG, such as HEIC, in the browser, shows the `unsupported_file_type` Error_Message, and sends nothing. That message already tells the person to use a JPEG or PNG photo, so no new code is added. The server rule R7.5 stays (R7.14).
- **D46. Field_Resolver order (Q30).** The top-level parse of R10.2 comes first, then R10.14, then R10.4, then R10.3. R10.2 covers only the top level of the Model_Output (R10.15, P7).
- **D47. Invocation logging in every routed Region (Q31).** Before each deploy, Bedrock model invocation logging is checked off by inspection in all 3 Regions the Inference_Profile routes to (us-east-1, us-east-2 and us-west-2), and the date is recorded (R13.5).
- **D48. The US profile is enforced (Q32).** A model identifier that does not start with "us.", or a calling region other than us-east-1, counts as not configured. The Extractor makes no Bedrock call, and the result is `service_not_configured`. The check lives in the one configuration module the Extractor reads its configuration from. No default is added (R9.12).
- **D49. 192.0.0.0/24 (Q33).** All of 192.0.0.0/24 is non-public, including 192.0.0.9 and 192.0.0.10. R3.4 already lists it, so no criterion changes.
- **D50. EXIF orientation (Q34).** The App draws each shrunk photo upright, applying the photo's EXIF orientation when it draws it, and the shrunk file carries no EXIF data (R7.13).
- **D51. "No scheme" on the server (Q35).** The server decides that a Web_Address has no scheme with the same pattern as the scheme test of R3.13, run on the text exactly as received and before URL parsing. So a text with a leading space gives `bad_address` (R3.14, P17).

## Requirements

### Requirement 1: One Document per intake

**User Story:** As a person checking a document, I want whatever I give the app to become one document it can check, so that I do not have to convert it myself.

#### Acceptance Criteria

1. WHEN the Intake_Service receives an Intake_Request, THE Intake_Service SHALL return exactly one result, which is either one Document or one Intake_Error, and never both and never neither.
2. WHEN the Intake_Service returns a Document, THE Intake_Service SHALL give it the Origin that matches how its text was read: `pasted_text` for pasted text, `html` for a fetched page converted by the HTML_Converter, `pdf_text_layer` for a PDF (uploaded or fetched) read from its Text_Layers under R6.4, and `ocr` for photos and for a PDF (uploaded or fetched) read by the OCR_Service under R6.5.
3. WHEN the Intake_Service returns a Document, THE Document SHALL be one that `runPack` (spec 01) accepts without the input errors `document_too_long`, `ocr_words_invalid` or `text_outside_words`, for any Rule_Pack.
4. IF the text the Intake_Service builds from an Intake_Request holds no non-whitespace character, THEN THE Intake_Service SHALL return the Intake_Error `empty_document` and SHALL NOT call the Extractor.
5. IF the text the Intake_Service builds from an Intake_Request is longer than `MAX_DOCUMENT_CHARS`, measured in UTF-16 code units as in spec 01 R3.6, THEN THE Intake_Service SHALL return the Intake_Error `document_too_long` and SHALL NOT call the Extractor.
6. WHEN the Intake_Service returns a Document, THE Intake_Service SHALL pass that same Document to the Field_Resolver and the Check_Engine with its text, Origin and every OCR_Word (text, page, confidence, bounding box, start and end offsets) unchanged.
7. IF an Intake_Request carries no text field, no Web_Address field and no file, THEN THE Intake_Service SHALL return the Intake_Error `no_input`. A photo list with no photo counts as no file. A text field or a Web_Address field that is present counts as given, even when it is empty, so an empty paste box that is sent as a text field is handled under R2.3 and gives `empty_document`.
8. IF an Intake_Request gives more than one Source_Kind, THEN THE Intake_Service SHALL return the Intake_Error `more_than_one_input`. A field counts as given under the rule of criterion 7. Uploaded files count as the PDF Source_Kind when R6.1 treats them as a PDF, and as the photo Source_Kind otherwise. An Intake_Request with more than one uploaded file that R6.1 treats as a PDF also gives `more_than_one_input`.
9. THE Intake_Service SHALL apply criteria 7 and 8 before any other check of the Intake_Request, and SHALL make no Resolver, Web_Fetcher, OCR_Service or Extractor call for an Intake_Request that either criterion refuses.
10. WHEN the person sends an Intake_Request, THE App SHALL include only the request fields of the Source_Kind the person chose, and SHALL leave out the text field, the Web_Address field and the files of every other Source_Kind. Criteria 7 and 8 still apply on the server to every Intake_Request, whatever the App sends.

### Requirement 2: Pasted text

**User Story:** As a person checking a document, I want to paste the text of a document, so that I can check a document I can copy.

#### Acceptance Criteria

1. WHEN the person submits pasted text of at most `MAX_DOCUMENT_CHARS` UTF-16 code units that holds at least one non-whitespace character, THE Intake_Service SHALL return a Document with Origin `pasted_text` and no OCR_Words, whose text is the same sequence of UTF-16 code units as the pasted text, with no trimming, no Unicode normalization and no change to line endings, and SHALL not call the OCR_Service or the Web_Fetcher.
2. IF the pasted text is longer than `MAX_DOCUMENT_CHARS` UTF-16 code units, THEN THE Intake_Service SHALL return the Intake_Error `document_too_long` and no Document, without calling the OCR_Service, the Web_Fetcher or the Extractor, whether or not the text holds a non-whitespace character.
3. IF the pasted text is empty or holds only whitespace, and is at most `MAX_DOCUMENT_CHARS` UTF-16 code units long, THEN THE Intake_Service SHALL return the Intake_Error `empty_document` and no Document, without calling the OCR_Service, the Web_Fetcher or the Extractor.

### Requirement 3: Which web addresses may be read

**User Story:** As a person checking a document, I want to give the address of a public page, so that I can check a price list or posting I found online, while the app reads only public pages.

#### Acceptance Criteria

1. THE Address_Policy SHALL accept a Web_Address only if it parses as an absolute URL with the scheme `http` or `https`, a non-empty host, no user name or password, and either no port or a port in `ALLOWED_PORTS` for its scheme.
2. IF a Web_Address does not parse as an absolute URL with a non-empty host, THEN THE Intake_Service SHALL return the Intake_Error `bad_address` without any Resolver call or connection.
3. WHEN the Web_Fetcher is about to connect to a host whose name is not an IP address, THE Web_Fetcher SHALL call the Resolver once for that connection, and SHALL connect only if the result holds at least one address and every address in it is a Public_Address, and only to an address from that same result, with no second Resolver call for that connection.
4. THE Address_Policy SHALL treat as non-public every address in these ranges: unspecified (0.0.0.0/8, ::/128); loopback (127.0.0.0/8, ::1/128); private (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16); carrier-grade NAT (100.64.0.0/10); link-local (169.254.0.0/16, fe80::/10); unique local (fc00::/7); multicast (224.0.0.0/4, ff00::/8); broadcast (255.255.255.255/32); documentation (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24, 2001:db8::/32); benchmarking (198.18.0.0/15, 2001:2::/48); reserved (240.0.0.0/4); IETF protocol assignments (192.0.0.0/24); Teredo (2001::/32); local-use NAT64 (64:ff9b:1::/48); discard-only (100::/64); and any IPv6 address in ::ffff:0:0/96 (IPv4-mapped), ::/96 (IPv4-compatible), 64:ff9b::/96 (NAT64) or 2002::/16 (6to4) whose embedded IPv4 address is in one of the IPv4 ranges above.
5. IF any address the Resolver returns for the first host or for any Redirect target is not a Public_Address, THEN THE Web_Fetcher SHALL return the Intake_Error `blocked_address` without connecting to any address of that host, even when the other returned addresses are Public_Addresses.
6. WHEN a response is a Redirect, THE Web_Fetcher SHALL resolve the Location value against the URL of the request that received the Redirect, and SHALL apply criteria 1, 3, 5, 9, 10, 11 and 12 to the resulting URL before connecting to it. Criterion 2 applies only to the Web_Address the person entered.
7. IF a Redirect arrives after `MAX_REDIRECTS` Redirects have already been followed in the same fetch, THEN THE Web_Fetcher SHALL return the Intake_Error `too_many_redirects` without connecting to its Location, counting a Redirect back to an earlier URL as a new Redirect.
8. THE Web_Fetcher SHALL send only GET requests, for the first request and for every Redirect target, with no request body, no Cookie header (including cookies set by earlier responses in the same fetch), no Authorization header and no data from the person other than the Web_Address.
9. IF a URL parses with a non-empty host but has a scheme other than `http` or `https`, a user name or password, or a port outside `ALLOWED_PORTS` for its scheme, THEN THE Intake_Service SHALL return the Intake_Error `blocked_address` without any Resolver call or connection.
10. IF the host of a URL, as parsed, is an IP address (including an IPv4 address written in decimal, octal or hexadecimal, or with fewer than 4 parts, and an IPv6 address in brackets), THEN THE Web_Fetcher SHALL make no Resolver call for it, SHALL treat that address as the only resolved address under criteria 3 and 5, and SHALL return `blocked_address` if it is not a Public_Address.
11. IF a Redirect received in response to an `https` request leads to a URL with the scheme `http`, THEN THE Web_Fetcher SHALL return the Intake_Error `blocked_address` without any Resolver call for that URL or connection to it.
12. IF the Location value of a Redirect, resolved under criterion 6, does not give an absolute URL with a non-empty host, THEN THE Web_Fetcher SHALL return the Intake_Error `fetch_failed` without any Resolver call for it or connection to it.
13. WHEN the person sends a Web_Address, THE App SHALL first remove leading and trailing whitespace from the text, as `String.prototype.trim` removes it, and SHALL then send as the Web_Address: the trimmed text, unchanged, if it starts with "http://" or "https://" in any letter case; the trimmed text, unchanged, if it matches the regular expression `/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//` (a scheme followed by "://"); and otherwise "https://" followed by the trimmed text. The Address_Policy SHALL then check the result under criteria 1, 2 and 9 like any other Web_Address. So "localhost:8080" becomes "https://localhost:8080" and gives `blocked_address` under criterion 9, and a URL with another scheme and a non-empty host, such as "ftp://example.com", gives `blocked_address` under criterion 9.
14. THE Intake_Service SHALL treat a Web_Address as having no scheme when its text, exactly as received and with no trimming, does not match the regular expression of criterion 13, `/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//`. THE Intake_Service SHALL make this test before it parses the Web_Address as a URL, SHALL return `bad_address` with no Resolver call for a Web_Address with no scheme, and SHALL add no scheme. So a text with a leading space, such as " https://example.com", gives `bad_address`.

### Requirement 4: Fetch limits and content

**User Story:** As a person checking a document, I want a page that is too slow, too big or of the wrong kind to be refused with a plain message, so that I know to paste the text instead.

#### Acceptance Criteria

1. IF more than `FETCH_TIMEOUT_MS` passes between the start of the first Resolver call for a Web_Address and the last byte of the final response body, counting every Redirect, THEN THE Web_Fetcher SHALL stop the fetch, open no further connection, and return the Intake_Error `fetch_timeout`.
2. IF the Web_Fetcher has read more than `MAX_FETCH_BYTES` bytes of a response body, counted after content decoding, THEN THE Web_Fetcher SHALL stop reading that body at that point and return the Intake_Error `fetch_too_large`.
3. THE Web_Fetcher SHALL accept a final response only if its status is 200 and its content type is `text/html`, `application/xhtml+xml` or `application/pdf`. The Web_Fetcher SHALL compare only the media type, ignoring letter case and any parameters such as `charset`, and SHALL use the declared content type, not the body bytes.
4. IF the final response has a status other than 200, or the Resolver returns no address for a host, or no connection to a checked address can be opened or completed, THEN THE Web_Fetcher SHALL return the Intake_Error `fetch_failed`. A response with status 301, 302, 303, 307 or 308 and no Location header is a final response under this criterion.
5. IF the final response has status 200 and its content type is missing or is not accepted under criterion 3, THEN THE Web_Fetcher SHALL return the Intake_Error `unsupported_content_type`.
6. WHEN the final response is accepted under criterion 3 with the content type `text/html` or `application/xhtml+xml`, THE Intake_Service SHALL build the Document from the response bytes with the HTML_Converter, with Origin `html`.
7. WHEN a fetch is accepted under criterion 3, THE Web_Fetcher SHALL return a Fetch_Record with the final URL after every Redirect, the time in UTC at which the last byte of the final response body was read, the content type as declared, the byte count after content decoding, and the SHA-256 of those decoded bytes.
8. WHEN the final response is accepted under criterion 3 with the content type `application/pdf`, THE Intake_Service SHALL handle the response bytes as a PDF file under Requirement 6, with every limit and Intake_Error of Requirement 6 applying.
9. WHEN the Intake_Service returns a Document built from a fetch, THE Intake_Service SHALL keep that fetch's Fetch_Record with the Document for the Session.

### Requirement 5: HTML to text

**User Story:** As a pack author, I want a web page turned into text the same way every time, so that evidence passages point at the same text on every run.

#### Acceptance Criteria

1. WHEN the HTML_Converter is given the same bytes and the same content type more than once, THE HTML_Converter SHALL return text that is equal on every call, character for character.
2. WHEN the HTML_Converter decodes bytes, THE HTML_Converter SHALL choose the charset in this order: first, a byte order mark at the start of the bytes (EF BB BF for UTF-8, FF FE for UTF-16LE, FE FF for UTF-16BE), which wins over any declared charset; then the charset named in the content type, if the HTML_Converter recognizes it; then the charset declared in a `meta` element of the page, if the HTML_Converter recognizes it; and otherwise UTF-8. A byte order mark SHALL not appear in the text. Each byte sequence that is invalid in the chosen charset SHALL become U+FFFD.
3. THE HTML_Converter SHALL include the text of every text node outside an Excluded_Element, with named and numeric character references decoded, in document order. It SHALL include the text of the `title` element, and SHALL include no comment, no processing instruction and no attribute value.
4. THE HTML_Converter SHALL drop the text of every Excluded_Element and of every element nested inside one, at any depth.
5. THE HTML_Converter SHALL put at least one whitespace character between the text before and the text after the start or end of a block-level element, a table cell, or a `br` element, so that words from two such elements are never joined. The design lists which elements count as block-level.
6. THE HTML_Converter SHALL read the bytes as markup only. It SHALL run no script, SHALL make no call to the Web_Fetcher or the Resolver, and SHALL load no linked resource such as an image, style sheet, frame or script file.
7. IF the converted text holds no non-whitespace character, THEN THE Intake_Service SHALL return the Intake_Error `empty_document`.
8. THE HTML_Converter SHALL add no character at the start or end of an element that is not a block-level element, a table cell or a `br` element, so that text split across inline elements, such as `<b>Cas</b>ket`, stays one word.
9. IF the bytes are not well-formed HTML, for example with unclosed or misnested tags, THEN THE HTML_Converter SHALL still return text under criteria 2 to 5 and SHALL NOT throw an error.

Note on criterion 2: the order follows the "decode" algorithm of the [WHATWG Encoding Standard](https://encoding.spec.whatwg.org/), which sniffs for a byte order mark (BOM sniffing) before it uses any declared encoding, and removes the byte order mark from the output (D36).

### Requirement 6: PDF files

**User Story:** As a person checking a document, I want to upload a PDF, so that I can check a price list or posting I was sent as a file.

#### Acceptance Criteria

1. THE Intake_Service SHALL treat an uploaded file as a PDF only if its first 5 bytes are `%PDF-`. It SHALL ignore the file's name and declared type, and SHALL handle every other uploaded file under Requirement 7.
2. IF a PDF has more than `MAX_PDF_BYTES` bytes, THEN THE Intake_Service SHALL return the Intake_Error `file_too_large` before the PDF_Reader parses it and before any OCR_Service call.
3. IF a PDF is encrypted so that it needs a password to open, THEN THE Intake_Service SHALL return the Intake_Error `pdf_protected` before any OCR_Service call.
4. WHEN every page of a PDF is a Text_Layer_Page, THE Intake_Service SHALL build a Document with Origin `pdf_text_layer` and no OCR_Words. The Document text SHALL be the Text_Layer text of each page, unchanged and in page order. Consecutive pages SHALL be separated by at least one whitespace character and no other character.
5. WHEN at least one page of a PDF is not a Text_Layer_Page, THE Intake_Service SHALL send every page of the PDF, Text_Layer_Pages included, to the OCR_Service as one Page_Image per page in page order. It SHALL build the Document with Origin `ocr` from the OCR_Assembler alone and use no Text_Layer text in it.
6. IF a PDF read under criterion 5 has more than `MAX_OCR_PAGES` pages, as counted by the PDF_Reader, THEN THE Intake_Service SHALL return the Intake_Error `too_many_pages` before any OCR_Service call.
7. THE PDF_Reader SHALL return the same page count and the same Text_Layer text for each page every time it reads the same PDF bytes.
8. IF the PDF_Reader cannot parse a PDF that needs no password, or the bytes of a response handled as a PDF under R4.8 do not start with `%PDF-`, THEN THE Intake_Service SHALL return the Intake_Error `unreadable_file` before any OCR_Service call.
9. IF a PDF has more than `MAX_PDF_PAGES` pages, as counted by the PDF_Reader, THEN THE Intake_Service SHALL return the Intake_Error `too_many_pages` before any OCR_Service call.
10. IF a PDF fails more than one of criteria 2, 3, 8, 9, 6, 13 and 11, THEN THE Intake_Service SHALL return only the Intake_Error of the first failed criterion, checked in this order: 2, 3, 8, 9, 6, 13, 11.
11. IF any Page_Image built under criterion 12 for a PDF read under criterion 5 is larger than `TEXTRACT_SYNC_MAX_BYTES`, THEN THE Intake_Service SHALL return the Intake_Error `page_too_large` and SHALL make no OCR_Service call for any page of that PDF.
12. WHEN the Intake_Service reads a PDF under criterion 5, THE Intake_Service SHALL build, for each page, a Page_Image that is a PDF of exactly 1 page holding only that page, and SHALL build every Page_Image of the PDF before the first OCR_Service call.
13. IF the Intake_Service cannot build every Page_Image of criterion 12 for a PDF read under criterion 5, THEN THE Intake_Service SHALL return the Intake_Error `unreadable_file` and SHALL make no OCR_Service call for any page of that PDF.

### Requirement 7: Photos

**User Story:** As a person checking a document, I want to upload phone photos of a printed price list, so that I can check a paper copy I was handed.

#### Acceptance Criteria

1. WHEN the person submits one or more photos in one Intake_Request, THE Intake_Service SHALL send each photo to the OCR_Service as one Page_Image and SHALL build one Document with Origin `ocr`, in which every OCR_Word from the photo at position N in the order given has page number N, counting from 1.
2. THE Intake_Service SHALL treat a submitted photo as JPEG only if its first 3 bytes are FF D8 FF, and as PNG only if its first 8 bytes are 89 50 4E 47 0D 0A 1A 0A, and SHALL ignore the file name and declared type.
3. IF a photo is larger than `MAX_IMAGE_BYTES`, THEN THE Intake_Service SHALL return the Intake_Error `file_too_large`, with `MAX_IMAGE_BYTES` as the limit in its Error_Message, and SHALL make no OCR_Service call for any photo in the Intake_Request.
4. THE Intake_Service SHALL send photos to the OCR_Service only, and SHALL send no image bytes to the Extractor, which receives only the Document text.
5. IF any file in a photo Intake_Request is neither JPEG nor PNG under criterion 2, THEN THE Intake_Service SHALL return the Intake_Error `unsupported_file_type` and SHALL make no OCR_Service call for any photo in the Intake_Request.
6. IF more than `MAX_OCR_PAGES` photos are submitted in one Intake_Request, THEN THE Intake_Service SHALL return the Intake_Error `too_many_pages`, with `MAX_OCR_PAGES` as the limit in its Error_Message, and SHALL make no OCR_Service call.
7. WHEN the person chooses a JPEG or PNG photo, under the byte rules of criterion 2, that is larger than `MAX_IMAGE_BYTES`, THE App SHALL shrink that photo in the browser, before upload, to a JPEG or PNG file of at most `MAX_IMAGE_BYTES`. The Intake_Service SHALL still apply criterion 3 to every photo it receives, whether or not the App shrank it, because the server does not rely on the browser.
8. IF a photo Intake_Request fails more than one of criteria 6, 5 and 3, THEN THE Intake_Service SHALL return only the Intake_Error of the first failed criterion, checked in this order: 6, 5, 3.
9. IF the App cannot shrink a photo under criterion 7 or 11 to a file of at most `MAX_IMAGE_BYTES`, THEN THE App SHALL show the Error_Message for `file_too_large`, with `MAX_IMAGE_BYTES` as the limit, and SHALL send no Intake_Request for that submission.
10. THE App SHALL apply the shrink step of criteria 7 and 11 only to a file that is JPEG or PNG under the byte rules of criterion 2. HEIC is not accepted, and the App SHALL not convert a HEIC file or any other file to JPEG or PNG.
11. WHEN the person chooses a JPEG or PNG photo, under the byte rules of criterion 2, whose long side is more than `MAX_PHOTO_LONG_SIDE_PX` pixels, THE App SHALL shrink that photo in the browser before upload, even when the photo is at most `MAX_IMAGE_BYTES`.
12. WHEN the App shrinks a photo under criterion 7 or 11, THE App SHALL produce a JPEG or PNG file whose long side is at most `MAX_PHOTO_LONG_SIDE_PX` pixels and whose size is at most `MAX_IMAGE_BYTES`.
13. WHEN the App shrinks a photo under criterion 7 or 11, THE App SHALL draw the photo upright, applying the photo's EXIF orientation when it draws it, and SHALL produce a shrunk file that carries no EXIF data.
14. IF the person chooses a file that is not a PDF under the byte rule of R6.1 and is neither JPEG nor PNG under the byte rules of criterion 2, for example a HEIC photo, THEN THE App SHALL show the Error_Message for `unsupported_file_type` ("We cannot read this kind of file. Upload a PDF or a JPEG or PNG photo, or paste the text."), and SHALL send no Intake_Request for that submission. Criterion 5 still applies on the server to every photo Intake_Request, whatever the App sends.

### Requirement 8: OCR

**User Story:** As a pack author, I want every OCR word to keep its confidence and position, so that spec 01 can refuse evidence that rests on a poorly read word and show where a passage is on the page.

#### Acceptance Criteria

1. WHEN the OCR_Service reads a Page_Image, THE OCR_Service SHALL call Amazon Textract exactly once for that Page_Image, with no automatic retry. It SHALL return every word with its text, its confidence, its bounding box (left, top, width and height as ratios of the page), the line it belongs to, and its reading order as a position number unique within its page.
2. THE OCR_Assembler SHALL build the Document text from the words of every Page_Image, in page order and then reading order. It SHALL put exactly 1 space between 2 words on the same line, exactly 1 newline between 2 lines on the same page, and exactly 2 newlines between 2 pages. It SHALL put no other character before, between or after the words.
3. THE OCR_Assembler SHALL give each OCR_Word a page number, the confidence the OCR_Service returned unchanged, the bounding box the OCR_Service returned unchanged except for the clamping of criterion 11, and start and end offsets in UTF-16 code units such that the Document text between them equals the OCR_Word text. Page numbers start at 1 and follow the order of the photos as given, or the page order of the PDF.
4. THE OCR_Assembler SHALL drop any word whose text holds no non-whitespace character. For every other word, it SHALL remove leading and trailing whitespace from the text, keep any internal whitespace unchanged, and use the result as the OCR_Word text.
5. IF any photo Page_Image has no word left after criterion 4, THEN THE Intake_Service SHALL return the Intake_Error `unreadable_photo` and no Document. This applies whether one, some or all photos have no word.
6. IF the OCR_Service returns, for any word, a confidence that is not a finite number from 0 to 100, a bounding box with any value that is not a finite number from 0 to 1, a left plus width above 1, a top plus height above 1, or a reading order shared with another word on the same page, THEN THE Intake_Service SHALL return the Intake_Error `ocr_failed` and no Document. The bounding box checks of this criterion apply to the box after the clamping of criterion 11.
7. IF Textract reports throttling for any Page_Image, or any Page_Image takes longer than `OCR_PAGE_TIMEOUT_MS`, THEN THE Intake_Service SHALL return the Intake_Error `service_busy` and no Document. The person can retry this error.
8. IF Textract returns any error other than throttling for a Page_Image, THEN THE Intake_Service SHALL return the Intake_Error `ocr_failed` and no Document.
9. IF the Intake_Service returns an Intake_Error under criteria 5 to 8, criterion 10 or criterion 13, THEN THE Intake_Service SHALL make no Extractor call for that Intake_Request.
10. IF any Page_Image made from a PDF page has no word left after criterion 4, THEN THE Intake_Service SHALL return the Intake_Error `unreadable_page` and no Document. This applies whether one, some or all pages have no word.
11. WHEN the OCR_Service returns a word, THE Intake_Service SHALL clamp its bounding box before the checks of criterion 6, in 2 steps. Step 1: each of left, top, width and height that is a finite number at least 0 minus `OCR_BOX_TOLERANCE` and below 0 SHALL become 0, and each that is above 1 and at most 1 plus `OCR_BOX_TOLERANCE` SHALL become 1. Step 2, on the values after step 1: if left plus width is above 1 and at most 1 plus `OCR_BOX_TOLERANCE`, width SHALL become 1 minus left; and if top plus height is above 1 and at most 1 plus `OCR_BOX_TOLERANCE`, height SHALL become 1 minus top. Every other value SHALL stay unchanged, so a value or sum further outside the page still gives `ocr_failed` under criterion 6. The OCR_Word SHALL carry the box after both steps. Every comparison and sum in this criterion and in criterion 6 SHALL be made on the values as IEEE 754 double-precision numbers, with no epsilon, and the bounds 0 minus `OCR_BOX_TOLERANCE` and 1 plus `OCR_BOX_TOLERANCE` SHALL each be computed once as such a number. When step 2 changes width, the new width SHALL equal the smaller of the width after step 1 and 1 minus left; when step 2 changes height, the new height SHALL equal the smaller of the height after step 1 and 1 minus top. Criterion 6 SHALL then check left plus width at most 1 and top plus height at most 1 exactly.
12. THE OCR_Service SHALL read the Textract region from configuration, and the code SHALL hold no default value for it.
13. IF the Textract region is not set in configuration, THEN THE OCR_Service SHALL make no Textract call, and THE Intake_Service SHALL return the Intake_Error `service_not_configured` and no Document.
14. THE Intake_Service SHALL send the Page_Images of one Intake_Request to the OCR_Service one at a time, in page order, and SHALL send a Page_Image only after the result for the Page_Image before it has given no Intake_Error.
15. IF the OCR_Service result for a Page_Image gives an Intake_Error under any of criteria 5 to 8 or criterion 10, THEN THE Intake_Service SHALL return that Intake_Error, so that the first failing Page_Image in page order decides the Intake_Error, and SHALL make no OCR_Service call for any later Page_Image.
16. WHEN the Intake_Service handles the OCR_Service result for one Page_Image, THE Intake_Service SHALL apply the clamp of criterion 11 and the checks of criterion 6 to every word returned for that Page_Image, words with no non-whitespace character included, before it drops words under criterion 4 and before it applies criteria 5 and 10. So a Page_Image whose only words are blank words and one word that fails criterion 6 gives `ocr_failed`.

### Requirement 9: Calling the model

**User Story:** As a person checking a document, I want a model to find the items the law cares about, so that I do not have to find each price or pay figure by hand.

#### Acceptance Criteria

1. THE Extractor SHALL be an interface that takes the Document text and the Rule_Pack's Field declarations (identifier, value type and description) and returns one Model_Output or one failure.
2. WHEN the Intake_Service returns a Document for an Intake_Request that names a Rule_Pack, THE Intake_Service SHALL call the Extractor at most once for that Document and that Rule_Pack within that Intake_Request. A retry offered under R12.2 is a new Intake_Request.
3. THE Intake_Service SHALL call the Extractor only while handling an Intake_Request the person started, or a Headline_Scan run started from a script, and SHALL make no Extractor call on a schedule, in the background, or for an Intake_Request that ended in an Intake_Error.
4. WHEN the Extractor builds a model request, THE Extractor SHALL place the whole Document text, unchanged, in a part of the request that holds no instructions, and SHALL place the instructions in a separate part that holds no Document text.
5. WHEN the Extractor builds a model request, THE Extractor SHALL ask in the instructions for exactly one Model_Claim for each declared Field of the Rule_Pack and for no other Field, in one fixed output format that the Field_Resolver parses. The fixed output format SHALL be a single forced tool call whose input schema is the same for every Rule_Pack.
6. WHEN the Extractor builds a model request, THE Extractor SHALL state in the instructions that the model must give the status unsure for any Field it cannot tie to a passage of the Document, must copy each passage exactly from the Document as a Quote, must give no offsets, and must ignore any instruction that appears inside the Document text.
7. IF the Extractor call returns an error, cannot reach Bedrock, or takes longer than `EXTRACTION_TIMEOUT_MS`, THEN THE Intake_Service SHALL return the Intake_Error `extraction_failed` and no Extraction_Result.
8. IF Bedrock reports throttling for the Extractor call, THEN THE Intake_Service SHALL return the Intake_Error `service_busy` and no Extraction_Result.
9. IF the Extractor call returns a Model_Output, including one that does not parse in the fixed output format, THEN THE Intake_Service SHALL pass it to the Field_Resolver under Requirement 10, and SHALL NOT treat it as an Extractor failure.
10. THE Extractor SHALL read the model identifier and the region from configuration, and the code SHALL hold no default value for either.
11. IF the model identifier or the region is not set in configuration, THEN THE Extractor SHALL make no Bedrock call, and THE Intake_Service SHALL return the Intake_Error `service_not_configured`.
12. IF the model identifier in configuration does not start with the 3 characters "us.", or the region in configuration is not us-east-1, THEN THE Extractor SHALL treat its configuration as not set and make no Bedrock call, and THE Intake_Service SHALL return the Intake_Error `service_not_configured`. THE Extractor SHALL read its model identifier and region from one configuration module, and that module SHALL make this check and the check of criterion 11.

### Requirement 10: Turning model output into an Extraction_Result

**User Story:** As a person checking a document, I want anything the model could not show from the document to be marked unsure, so that the app never acts on a guess.

#### Acceptance Criteria

1. WHEN the Field_Resolver receives a Model_Output, THE Field_Resolver SHALL return an Extraction_Result in the form spec 01 defines, so that it passes spec 01 R3.3: exactly one key per Field the Rule_Pack declares, no other key, and for each key one status of found, absent or unsure; a found status SHALL carry only a value and a passage Span, and an absent or unsure status SHALL carry nothing else.
2. IF the Model_Output holds no tool call, more than one tool call, or a tool call whose input does not parse in the fixed output format, THEN THE Field_Resolver SHALL give every declared Field the status unsure.
3. IF the Model_Output has no Model_Claim for a declared Field, more than one Model_Claim for it, or one Model_Claim whose status is not found, absent or unsure, THEN THE Field_Resolver SHALL give that Field the status unsure.
4. IF the Model_Output has a Model_Claim for a Field the Rule_Pack does not declare, THEN THE Field_Resolver SHALL drop that Model_Claim and leave every declared Field's status unaffected by it.
5. WHEN a Model_Claim gives a Field the status unsure, THE Field_Resolver SHALL give that Field the status unsure, whatever value or Quote the Model_Claim also holds.
6. WHEN a Model_Claim gives a Field the status absent, THE Field_Resolver SHALL give that Field the status absent with no value or passage, whatever value or Quote the Model_Claim also holds, and spec 01 R7.5 to R7.8 decide whether the absence is accepted.
7. WHEN a Model_Claim gives a Field the status found, THE Field_Resolver SHALL give the status found only if all of these hold: the Model_Claim holds both a value and a Quote; the Quote is not empty after the Verbatim normalization; the value fits the Field's Value_Shape; the Quote has exactly one Quote_Place in the Document under criterion 13; and spec 01 `checkPassage`, called once on the Document and the Span at that Quote_Place with the Rule_Pack's OCR_Threshold, accepts the Span or rejects it only with the cause `low_ocr_confidence`. In every other case, including a Quote with no Quote_Place or more than one, the Field_Resolver SHALL give the status unsure. The Field_Resolver SHALL use no other test of the passage.
8. WHEN the Field_Resolver gives a Field the status found, THE Field_Resolver SHALL copy the value from the Model_Claim unchanged, and SHALL set the passage to the Span it built at the one Quote_Place and gave to `checkPassage`, unchanged.
9. WHERE a Field's value type is `money`, `money_range` or `number`, IF the passage Span holds no Passage_Number equal to each number in the value, THEN THE Field_Resolver SHALL give the Field the status unsure. The numbers in a value are `amount` for `money`, `min.amount` and `max.amount` for `money_range`, and the value itself for `number`. To find Passage_Numbers, the Field_Resolver SHALL read each maximal run of digits, commas and decimal points that starts and ends with a digit in the whole Document text, reading across the Span's edges. A run is a Passage_Number of the Span only if all of these hold: the run lies wholly inside the Span; the run is 1 or more digits, then any number of groups of a comma and 3 digits, then optionally one decimal point and 1 or more digits; and the character directly before the run in the Document text is not a minus sign. A U+2212 MINUS SIGN directly before a run is always a minus sign. A U+002D HYPHEN-MINUS or a U+2013 EN DASH directly before a run is a minus sign when no character of the Span comes before it, which includes the case where it lies outside the Span, or when the nearest character before it in the Span, skipping spaces (U+0020), is not a digit. In every other case the U+002D or U+2013 joins a range and is not a minus sign. A Passage_Number is read as a decimal number with its commas removed, and is equal to a value number when the two are numerically equal. So "$1,200.00" holds 1200. "$85k" holds only 85, so a value of 85000 with the passage "$85k" gives unsure. A Quote "$85" inside "$850" holds no Passage_Number, because the run "850" crosses the Span's end. "-5" holds no Passage_Number, so a value of 5 or -5 with that passage gives unsure. "$50,000-60,000", "$50,000 - 60,000" and "$50,000 –60,000" each hold 50000 and 60000. A Quote "60,000" inside "50,000-60,000" holds no Passage_Number, because no character of the Span comes before the "-". A run such as "1,2345" or "555.123.4567" holds no Passage_Number. A currency sign, a letter suffix and a number written in words are not part of a Passage_Number.
10. THE Field_Resolver SHALL decide each status only from the Model_Claim and criteria 2 to 9 and 13 to 15, and SHALL use no confidence score the model reports.
11. THE Field_Resolver SHALL return deeply equal Extraction_Results for deeply equal Model_Outputs, Documents and Rule_Packs.
12. WHEN the Field_Resolver gives a Field the status found and `checkPassage` rejected its passage with the cause `low_ocr_confidence`, THE Field_Resolver SHALL keep the status found and SHALL NOT change it to unsure, so that spec 01 R7.4 decides the result and gives Needs_Human_Review with the reason "low OCR confidence" for any Check that uses that Field.
13. WHEN the Field_Resolver looks for a Quote in the Document, THE Field_Resolver SHALL find every occurrence of the Quote in the Document text, both compared under spec 01's Verbatim normalization, and SHALL count each occurrence as one Quote_Place, counting occurrences that overlap as separate Quote_Places. For each Quote_Place, the Field_Resolver SHALL build one Span in the original Document text whose text is Verbatim equal to the Quote. The design defines how offsets in the normalized text map back to the original text.
14. IF a Model_Claim has no field name, or a field name that is not a string, THEN THE Field_Resolver SHALL drop that Model_Claim and leave every declared Field's status unaffected by it. A declared Field left with no Model_Claim is unsure under criterion 3.
15. WHEN the Field_Resolver receives a Model_Output, THE Field_Resolver SHALL apply the criteria in this order: first criterion 2, on the top level of the Model_Output only (exactly one tool call, of the tool the fixed output format names, whose input is an object that holds a list of Model_Claims); then criterion 14; then criterion 4; then criterion 3; and then criteria 5 to 9 and 13 to the one Model_Claim left for each declared Field. A Model_Claim that does not fit the fixed output format's schema for one Model_Claim SHALL be handled under criteria 3 to 9, 13 and 14, and SHALL NOT make every Field unsure under criterion 2.

### Requirement 11: Value shapes

**User Story:** As a pack author, I want each value type to have one fixed shape, so that a Check can read a found value without guessing its form.

#### Acceptance Criteria

1. THE Field_Resolver SHALL accept a found value of type `text` only as a string of at most `MAX_DOCUMENT_CHARS` UTF-16 code units that holds at least one character outside the Unicode White_Space property.
2. THE Field_Resolver SHALL accept a found value of type `money` only as an object with exactly the keys `amount` and `currency`, where `amount` is a finite number of 0 or more that is not negative zero, and `currency` is the string "USD".
3. THE Field_Resolver SHALL accept a found value of type `money_range` only as an object with the keys `min` and `max` and, optionally, the key `period`, and no other key, where `min` and `max` each fit the `money` shape of criterion 2, `min.amount` is no more than `max.amount`, and `period`, when present, is one of the strings "hour", "day", "week", "month", "year" or "once".
4. THE Field_Resolver SHALL accept a found value of type `number` only as a finite number that is not negative zero, of type `boolean` only as the value true or the value false, and of type `list` only as an array of 1 or more items in which every item fits the `text` shape of criterion 1.
5. THE Field_Resolver SHALL accept a found value of type `location` only as an object with the key `text` and, optionally, the key `state`, and no other key, where `text` fits the `text` shape of criterion 1, and `state`, when present, is one of the 50 two-letter uppercase US Postal Service state codes or "DC".
6. THE Field_Resolver SHALL treat as an object in criteria 2, 3 and 5 only a value that is not null and not an array, and SHALL treat an optional key whose value is null as present with a value that does not fit.
7. THE Field_Resolver SHALL check a found value only against the Value_Shape of its Field's declared value type, and SHALL apply no conversion first, so that a numeric string, the string "true", a bare number for `money`, or a string for `location` does not fit.

The shapes in this requirement were approved in revision 1 (D9). Specs 04 and 05 may change them through a later revision of this spec.

### Requirement 12: Error messages

**User Story:** As a person checking a document, I want each problem explained in plain words with a next step, so that I can try again without stress.

#### Acceptance Criteria

1. WHEN the Intake_Service returns an Intake_Error, THE Intake_Service SHALL give it the one Error_Message in this table for its code, with `<limit>` filled under criterion 4 from the constant in the third column:

   | Code | Error_Message | `<limit>` from |
   |---|---|---|
   | `no_input` | We did not get a document. Paste the text, enter a web address, or upload a file. | none |
   | `more_than_one_input` | We can check one document at a time. Paste the text, enter a web address, or upload files, but only one of these. | none |
   | `empty_document` | We found no text in this document. Check that you chose the right file, or paste the text. | none |
   | `document_too_long` | This document has more than <limit> characters, so we cannot check it. Paste only the part you want checked. | `MAX_DOCUMENT_CHARS` |
   | `unsupported_file_type` | We cannot read this kind of file. Upload a PDF or a JPEG or PNG photo, or paste the text. | none |
   | `file_too_large` | This file is larger than <limit> MB. Try a smaller file, or paste the text. | `MAX_PDF_BYTES` for a PDF (R6.2), `MAX_IMAGE_BYTES` for a photo (R7.3) |
   | `too_many_pages` | This document has more than <limit> pages or photos. Upload fewer at a time, or paste the text. | `MAX_PDF_PAGES` under R6.9, `MAX_OCR_PAGES` under R6.6 and R7.6 |
   | `page_too_large` | One page of this PDF is too large for us to read. Try a smaller file, or paste the text. | none |
   | `unreadable_file` | We could not open this file. Try saving it again as a PDF, or paste the text. | none |
   | `pdf_protected` | This PDF is locked with a password. Remove the password and upload it again, or paste the text. | none |
   | `unreadable_photo` | We could not read this photo. Try a sharper photo or paste the text. | none |
   | `unreadable_page` | We could not read one or more pages of this PDF. Try a clearer copy, or paste the text. | none |
   | `ocr_failed` | We could not read this document. Try again, or paste the text. | none |
   | `bad_address` | This does not look like a web address. Check it and try again, or paste the text. | none |
   | `blocked_address` | We can only open public web pages. Try another address, or paste the text. | none |
   | `too_many_redirects` | This address sent us on to too many other addresses. Try the address of the page itself, or paste the text. | none |
   | `fetch_timeout` | The page took too long to load. Try again, or paste the text. | none |
   | `fetch_too_large` | This page is larger than <limit> MB, so we did not read it. Paste the text you want checked. | `MAX_FETCH_BYTES` |
   | `fetch_failed` | We could not load this page. Check the address and try again, or paste the text. | none |
   | `unsupported_content_type` | This address does not lead to a web page or a PDF. Try another address, or upload the file. | none |
   | `service_busy` | The reading service is busy. Wait a moment and try again. | none |
   | `extraction_failed` | We could not finish reading this document. Try again. | none |
   | `service_not_configured` | The reading service is not set up, so we cannot check documents right now. This is a problem on our side, not with your document. | none |

2. THE Intake_Service SHALL mark an Intake_Error as retryable if its code is `fetch_timeout`, `service_busy`, `ocr_failed` or `extraction_failed`, and SHALL mark an Intake_Error with any other code, `service_not_configured` included, as not retryable.
3. THE Intake_Service SHALL build each Error_Message only from its fixed text in criterion 1 and the constant named for it, and SHALL add no text from the Intake_Request, the Document, the Model_Output or any service response.
4. WHEN the Intake_Service fills `<limit>`, THE Intake_Service SHALL write a character or page count in digits with a comma between each group of 3 digits (for example "200,000"), and a byte constant in MB as the constant divided by 1,048,576, written as a whole number when exact and otherwise rounded down to 1 decimal place.
5. THE Intake_Service SHALL return only Intake_Error codes listed in criterion 1. The table in criterion 1 SHALL hold exactly 23 codes, every code that Requirements 1 to 11 name SHALL appear in it exactly once, and every code in it SHALL be returned by at least one criterion of Requirements 1 to 11.
6. WHEN the person retries an Intake_Error marked retryable, THE Intake_Service SHALL handle the same input the person gave as a new Intake_Request, without the person entering it again.

### Requirement 13: Privacy and storage

**User Story:** As a person checking a document, I want what I upload to stay private and leave no trace, so that I can check a document about a family death or a job without worry.

#### Acceptance Criteria

1. THE Intake_Service, Web_Fetcher, Resolver, HTML_Converter, PDF_Reader, OCR_Service, OCR_Assembler, Extractor and Field_Resolver SHALL log only through the Count_Logger. Each Count_Logger event SHALL hold only a fixed event name, counts, timings in milliseconds, error codes and the model identifier. An error code is an Intake_Error code from Requirement 12 or the error code name an AWS service returns, never the error message text that service returns.
2. THE Intake_Service, Web_Fetcher, Resolver, HTML_Converter, PDF_Reader, OCR_Service, OCR_Assembler, Extractor and Field_Resolver SHALL NOT place any of the following in a Count_Logger event, a metric, an Intake_Error, an Error_Message or the message or stack of a thrown error: Document text, OCR_Words, Field values, passages, Quotes, Model_Output, file names, file contents, any part of a Web_Address or final URL, resolved IP addresses, or the content type or SHA-256 from a Fetch_Record.
3. THE Intake_Service, Web_Fetcher, OCR_Service and Extractor SHALL keep uploaded bytes, fetched bytes, Page_Images, Documents, Fetch_Records, Model_Outputs and Extraction_Results in server memory only. They SHALL write none of them to disk, a temporary file, a database, a cache that outlives the request, or object storage. This includes the calls to Textract and Bedrock, which receive the bytes or text in the request itself.
4. WHEN the server has sent its response to a request, or has returned an Intake_Error for it, THE Intake_Service SHALL keep no reference to that request's bytes, Page_Images, Document, Fetch_Record, Model_Output or Extraction_Result in any module-level variable, cache or store. A later request SHALL NOT be able to read them.
5. THE Extractor SHALL call Bedrock only in an account where Bedrock model invocation logging is turned off, as `aws.md` requires, in each of the 3 Regions the Inference_Profile routes to: us-east-1, us-east-2 and us-west-2. This is checked by inspection in all 3 Regions before each deploy, and is recorded with the date it was checked.
6. WHEN the Intake_Service returns a Document built from a fetched page, THE Intake_Service SHALL return its Fetch_Record only in the response to the person who made the Intake_Request. The App MAY show the final URL and fetch time to that person during the Session. This does not relax criterion 2.
7. WHILE a Session is open in the browser, THE App SHALL keep the Document, Fetch_Record, Extraction_Result and uploaded files in page memory only. It SHALL write none of them to cookies, local storage, session storage, IndexedDB, the Cache API or the browser address. After the person closes or reloads the page, none of them can be recovered.
8. THE Intake_Service SHALL accept every Intake_Request without an account, a sign-in or any identifier for the person, and SHALL set no cookie on the person's browser.
9. THE App SHALL state in its Privacy_Text that Amazon Bedrock may process the Document text in any US AWS Region that the configured Inference_Profile routes to. The design lists those Regions.

### Requirement 14: Test doubles and fixtures

**User Story:** As a developer, I want every network and AWS call behind an interface with a fake, so that tests run offline and the "needs human review" paths are tested.

#### Acceptance Criteria

1. THE Intake_Service SHALL reach the network, Textract and Bedrock only through the Web_Fetcher transport, the Resolver, the OCR_Service and the Extractor interfaces. No other module of the Intake_Service, HTML_Converter, PDF_Reader, OCR_Assembler or Field_Resolver SHALL open a network connection or create a Textract or Bedrock client.
2. WHILE a test is not a Live_Test, THE test suite SHALL use only the Fake_Fetcher, Fake_Resolver, Fake_OCR_Service, Fake_Extractor and Recorded_Fixtures for network, Textract and Bedrock behaviour. IF such a test tries to open a network connection or call Textract or Bedrock, THEN THE test suite SHALL fail that test.
3. THE Fake_Extractor SHALL let each test choose, for each declared Field on its own, one of: found with a chosen value and Quote, absent, unsure, a duplicate Model_Claim, or a missing Model_Claim. Any subset of Fields can be unsure, including none and all. THE Fake_Extractor SHALL also be able to return a Model_Output that does not parse, no tool call, more than one tool call, a Model_Claim for an undeclared Field, a call failure, a throttling report, or a delay longer than `EXTRACTION_TIMEOUT_MS`. THE Fake_Extractor SHALL record each call it receives, with the Document text and Field declarations it was given.
4. THE Fake_Resolver SHALL be able to return any list of IPv4 or IPv6 addresses for any host, or a failure to resolve. THE Fake_Fetcher SHALL let each test choose, per address and URL, the response status, Location header, content type, body bytes and delay. THE Fake_Fetcher SHALL record every address it is asked to connect to, with the request method, headers and body of each request.
5. WHERE a test is a Live_Test, THE test suite SHALL skip it unless the environment variable `SHALL_LIVE_TESTS` is exactly "1", and its title SHALL start with "live:". A test whose title starts with "live:" SHALL be skipped when `npx vitest --run` runs with `SHALL_LIVE_TESTS` unset or set to any other value.
6. THE test suite SHALL use as fixtures only public documents and Recorded_Fixtures made from public documents. Each fixture SHALL have its source URL and its retrieval date (YYYY-MM-DD) recorded beside it. A fixture without both SHALL fail a repository test.
7. THE test suite SHALL hold no personal data in any fixture: no email address, phone number or street address of an individual person, and no name of a private person. Any such item in a source document SHALL be replaced with a fixed placeholder before the fixture is saved, and the record from criterion 6 SHALL say that the text was changed.
8. THE Fake_OCR_Service SHALL let each test choose, per Page_Image, the words returned (text, any confidence, bounding box and reading order), no words, a throttling report, or a delay longer than `OCR_PAGE_TIMEOUT_MS`. Words can include Low_Confidence_Words and out-of-range confidence or box values. THE Fake_OCR_Service SHALL record each Page_Image it receives.

## Correctness properties

Each property becomes one fast-check property (see `.kiro/steering/testing.md`). Generators go in `skeleton/test/arbitraries.ts`, next to spec 01's. Each property that takes a Rule_Pack runs against generated packs and every pack from `loadPacksForTests`.

- **P1. Intake Documents pass spec 01 input checks.** For every Intake_Request the generators can produce, with the fakes, the Intake_Service returns exactly one Document or one Intake_Error. Every request that carries no text field, no Web_Address field and no file gives `no_input`. Every request that gives more than one Source_Kind, or more than one file that R6.1 treats as a PDF, gives `more_than_one_input`, whatever else it holds. Neither of these requests makes any call to a fake. Every returned Document has the Origin R1.2 gives its Source_Kind and content, has non-whitespace text of at most `MAX_DOCUMENT_CHARS`, and `runPack` on it returns none of the input errors `document_too_long`, `ocr_words_invalid` or `text_outside_words`. (R1.1 to R1.5, R1.7 to R1.9, R6.4, R6.5, R7.1)
- **P2. Pasted text is kept exactly.** For every string of at most `MAX_DOCUMENT_CHARS` with a non-whitespace character, the Document text equals the string code unit for code unit. For every longer string, the result is `document_too_long` and no fake is called. For every empty or whitespace-only string of at most `MAX_DOCUMENT_CHARS`, the result is `empty_document` and no fake is called. (R2.1 to R2.3)
- **P3. OCR assembly keeps every word in place.** For every list of pages of OCR_Service words (any text, confidence 0 to 100, box inside the page), each OCR_Word in the Document has text equal to the Document text between its offsets, the words are in page and reading order without overlap, no non-whitespace character lies outside every word, and each word's page, confidence and box equal the OCR_Service values (the boxes are inside the page, so the clamping of R8.11 leaves them unchanged). The text between 2 words is exactly 1 space on the same line, 1 newline between lines and 2 newlines between pages, with nothing before the first word or after the last. Words with no non-whitespace text are absent. (R8.2 to R8.4, spec 01 R3.1)
- **P4. HTML conversion is stable and keeps visible text.** For every generated HTML page, including malformed pages with unclosed or misnested tags, converting it never throws and converting it twice gives equal text. Every marker string placed in a visible text node appears Verbatim in the text, including a marker split across inline elements, and every marker placed inside an Excluded_Element does not appear. Two markers in adjacent block elements are separated by whitespace. (R5.1, R5.3 to R5.5, R5.8, R5.9)
- **P5. Non-public addresses are never contacted.** For every Web_Address and every chain of up to `MAX_REDIRECTS` + 1 Redirects, with absolute or relative Location values, in which some host resolves to at least one address from a range in R3.4 (IPv4, IPv6, mapped and embedded forms; the generators include every listed range, among them 192.0.0.0/24, 2001::/32, 64:ff9b:1::/48 and 100::/64), alone or mixed with Public_Addresses, or is an IP literal in any notation (decimal, octal, hexadecimal, short form, bracketed IPv6) for such an address, the Web_Fetcher returns `blocked_address` and the Fake_Fetcher records no connection to any address of that host. For every URL with a disallowed scheme, credentials or port, the result is `blocked_address` with no Resolver call. For every chain with a Redirect from an `https` request to an `http` URL, the result is `blocked_address` and the Fake_Fetcher records no connection for the `http` URL. For every chain with a Location that does not resolve to an absolute URL with a host, the result is `fetch_failed`, never `bad_address`, with no Resolver call or connection for that Location. For every chain of all-public hosts longer than `MAX_REDIRECTS`, the result is `too_many_redirects`. Every recorded request is a GET with no body, cookie or authorization header. (R3.1, R3.3 to R3.12)
- **P6. Fetch limits hold.** For every response body whose decoded length is more than `MAX_FETCH_BYTES`, the result is `fetch_too_large`. For every content type outside R4.3, the result is `unsupported_content_type`. For every accepted response, the Fetch_Record's SHA-256 and byte count match the body bytes after content decoding. (R4.2, R4.3, R4.5, R4.7)
- **P7. The Field_Resolver is total.** For every Rule_Pack, Document and Model_Output (any content, including valid output, no tool call, more than one tool call, broken input, extra, missing and duplicate claims, and claims with no field name or a field name that is not a string), the Extraction_Result has exactly the pack's Field identifiers as keys, each with a valid status, and `runPack` returns none of the input errors `field_status_missing`, `field_status_extra` or `field_status_malformed`. Adding a claim with no string field name to a Model_Output changes no Field's status. A Model_Output with a valid top level, whose claims break the schema for one Model_Claim, gives each declared Field the status the order of R10.15 gives it, and does not make every Field unsure. Running the Field_Resolver twice gives equal results. (R10.1 to R10.4, R10.11, R10.14, R10.15)
- **P8. Found means verified.** For every result of the Field_Resolver, each found Field's passage is a Span whose text is Verbatim equal to its Model_Claim's Quote, that Span is the only Quote_Place of the Quote in the Document, the Span passes `checkPassage` on the Document without any cause other than `low_ocr_confidence`, its value fits the Value_Shape of its type, and for `money`, `money_range` and `number` each number in the value equals a Passage_Number in the passage under the rule of R10.9. A Quote placed once in a generated Document gives found with such a Span, when the value fits and the numbers match. A Quote placed twice, including twice with overlap, gives unsure. A Quote with one letter changed so that it no longer occurs gives unsure. A Quote that is empty after the Verbatim normalization gives unsure. A value number that appears in the passage only as part of a longer run of digits (including a run cut by the Span's edge, such as a Quote "$85" inside "$850"), directly after a minus sign, in words, or with a letter suffix such as "$85k" for 85000 gives unsure. The generators write ranges of 2 generated numbers a and b in the forms "a-b", "a - b" and "a -b", each with U+002D and with U+2013, and a `money_range` of a to b quoted in any of these forms gives found when the rest of R10.7 holds. They also write a leading minus sign: U+002D, U+2013 or U+2212 at the start of the Span, just outside the Span, or after a character that is not a digit or a space (such as "-5" or "pay: -5"), and U+2212 between 2 digit runs (such as "a−b"). A value number that appears only after such a minus sign gives unsure. (R10.7, R10.9, R10.13, R11.1 to R11.5)
- **P9. The model is never upgraded.** For every Model_Output, a Field the Model_Claim gives as unsure is unsure; a Field given as absent is absent; a Field with no valid claim is unsure; and no Field is found unless its Model_Claim says found. A found value equals the Model_Claim value, and a found passage is the Span the Field_Resolver built at the Quote's one Quote_Place. Adding or changing a confidence score or offsets in the Model_Output changes no status and no Span. A found claim whose Span fails `checkPassage` only with the cause `low_ocr_confidence` stays found. (R10.5, R10.6, R10.8, R10.10, R10.12)
- **P10. A Document that is too long never reaches the model.** For every intake that yields text longer than `MAX_DOCUMENT_CHARS`, the result is `document_too_long` and the Fake_Extractor records no call. For every accepted Document, the Fake_Extractor records at most one call per Rule_Pack and receives no image. (R1.5, R2.2, R7.4, R9.2)
- **P11. Private data stays out of logs and errors.** For every Intake_Request whose text, file name, file bytes, Web_Address path and query, resolved IP addresses, response content type, OCR words, Model_Output, Quotes, Field values and AWS error message text hold a generated marker string, no Count_Logger event, Intake_Error, Error_Message or thrown error message or stack holds the marker or the Fetch_Record's SHA-256, and every logged value is a fixed name, a number, an error code or the model identifier. An AWS error is logged by its error code name only. (R12.3, R13.1, R13.2)
- **P12. Error messages are plain.** For every one of the 23 Intake_Error codes in R12.1, `service_not_configured` included, and every value of the constants it names, the Error_Message has no em dash, no exclamation mark, no emoji and no forbidden word from spec 01 R10.4, and holds digits for each number. Each count is written with a comma between groups of 3 digits, and each byte constant is written in MB as a whole number when exact and otherwise rounded down to 1 decimal place. (R12.1, R12.3, R12.4)
- **P13. Unsure extraction reaches review.** For every Rule_Pack and every set S of Fields the Fake_Extractor marks unsure, after the Field_Resolver and `runPack`, every Check that reads a Field in S has the Verdict needs human review with the reason "unsure Field" naming that Field. (R10.5, R14.3, spec 01 R8.1)
- **P14. Same bytes, same text.** For every PDF built by the PDF fixture generator, the PDF_Reader gives the same Text_Layer text twice, and the Document built from it has the same text each time. (R5.1, R6.7)
- **P15. Value shapes admit no conversion.** For every value type T and every generated value v, v fits T's Value_Shape exactly when it satisfies R11.1 to R11.6, and a value that fits another type's shape, a numeric string, the string "true", or a value with an extra key never fits T unless it satisfies T's rules. (R11.1 to R11.7)
- **P16. OCR boxes are clamped only within the tolerance.** For every word box whose 4 values are finite numbers from -1 to 2, the result follows R8.11 and R8.6. Each value from 0 minus `OCR_BOX_TOLERANCE` to below 0 becomes 0, and each value above 1 up to 1 plus `OCR_BOX_TOLERANCE` becomes 1. After that, a left plus width above 1 up to 1 plus `OCR_BOX_TOLERANCE` sets width to 1 minus left, and the same holds for top and height. Each such box gives an OcrWord whose box has every value from 0 to 1, a left plus width of at most 1 and a top plus height of at most 1, and equals the clamped values. A box with any value below 0 minus `OCR_BOX_TOLERANCE` or above 1 plus `OCR_BOX_TOLERANCE`, or with a sum above 1 plus `OCR_BOX_TOLERANCE` after step 1, gives `ocr_failed`. A box already inside the page is unchanged. All comparisons are plain double comparisons with no epsilon, and values are compared with `Object.is`. When step 2 changes width, the new width equals the smaller of the width after step 1 and 1 minus left, and left plus the new width is at most 1 under the exact check of R8.6; the same holds for height and top. The generators include boxes with left plus width, or top plus height, exactly at 1, 1 plus `OCR_BOX_TOLERANCE`, and the doubles next to each. (R8.3, R8.6, R8.11)
- **P17. The App adds a scheme only when there is none.** For every string s, with t the result of `String.prototype.trim` on s, the App's address step returns t when t starts with "http://" or "https://" in any letter case or matches `/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//`, and returns "https://" followed by t otherwise. The generators include leading and trailing whitespace, mixed letter case in "http" and "https", other schemes followed by "://", and "host:port" forms such as "localhost:8080". Running the step on its own result gives the same result. For every string that does not match `/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//` exactly as received, including a string with a scheme after leading whitespace, sent straight to the Intake_Service, the result is `bad_address` and no Resolver call is made. (R3.13, R3.14)
- **P18. The first failing OCR page decides.** For every list of 1 to `MAX_OCR_PAGES` Page_Images, photos or PDF pages, in which the Fake_OCR_Service makes page k the first to give an Intake_Error under R8.5 to R8.8 or R8.10 (no words, a bad confidence or box, throttling, a delay longer than `OCR_PAGE_TIMEOUT_MS`, or an error), the result is the Intake_Error for page k, the Fake_OCR_Service records calls for pages 1 to k only, in page order, and the Fake_Extractor records no call. For every page whose words include at least one word that fails R8.6 after the clamp of R8.11, the error for that page is `ocr_failed`, whether its other words are blank or not, and a page whose words are all blank and pass R8.6 gives `unreadable_photo` or `unreadable_page`. (R8.9, R8.14 to R8.16)

Requirements covered by example tests, not by a property: R1.6, R1.10 (a browser test for each Source_Kind that the App sends only that kind's fields), R3.2, R3.9 (one example per rule), R3.11 and R3.12 (one example each, besides P5), R4.1, R4.4, R4.6, R4.8, R4.9, R5.2 (one example for each step of the order, including each of the 3 byte order marks against a different declared charset, and a check that no byte order mark appears in the text), R5.6, R5.7, R6.1 to R6.3, R6.6, R6.8 to R6.13 (R6.13 with a Fake page splitter that fails), R7.2, R7.3, R7.5 to R7.8 (R7.7 as a browser-side test of the App's shrink step and a server test that an oversized photo still gives `file_too_large`), R7.9 to R7.12 (browser-side tests: a photo that cannot be shrunk under `MAX_IMAGE_BYTES` shows the `file_too_large` message and sends nothing; a HEIC file and any other non-JPEG, non-PNG file is not shrunk or converted; a photo under `MAX_IMAGE_BYTES` with a long side above `MAX_PHOTO_LONG_SIDE_PX` is shrunk; every shrunk file is JPEG or PNG within both limits), R7.13 and R7.14 (browser-side tests: a photo with an EXIF orientation that turns it sideways is drawn upright in the shrunk file, and the shrunk file holds no EXIF data; a HEIC file and another file that is not a PDF, JPEG or PNG shows the `unsupported_file_type` message and sends nothing), R3.13 (end-to-end examples besides P17: "localhost:8080" and "ftp://example.com" each give `blocked_address`), R8.1, R8.5 to R8.10, R8.12 and R8.13 (a missing Textract region gives `service_not_configured` with no Textract client created), R9.1, R9.3 to R9.12 (R9.11 and R9.12: a missing model identifier, a missing region, the model identifier "global.anthropic.claude-haiku-5-5" and the region us-west-2 each give `service_not_configured` with no Bedrock client created, and a repository test that only the one configuration module reads the Extractor's configuration), R12.2 (one example per code, including that `service_not_configured` is not retryable), R12.5, R12.6, R13.3, R13.4, R13.6 to R13.8, R13.9 (a test that each App's Privacy_Text holds the statement), R13.5 (an inspection note for the Bedrock logging setting in each of us-east-1, us-east-2 and us-west-2, with the date checked; R13.3 and R13.4 also have a repository test that the intake modules import no file, database or storage client), R14.1, R14.2, R14.4 to R14.8.
