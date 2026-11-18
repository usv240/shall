# Requirements Document

Spec: 02-intake-and-extraction

## Revisions

| Rev | Date | Author | Change | Approval |
|---|---|---|---|---|
| 1 | Nov 18, 2026 | Kiro | First draft. 14 requirements, 15 properties. Acceptance criteria refined for precision and testability: exact address ranges, IP-literal hosts, fixed OCR separators, error precedence for PDFs, the Passage_Number rule, exact value shapes, number format in error messages, and browser-side privacy. Limits that are not yet decided are named constants with proposed values (see "Limits"). | Pending review |

## Introduction

This spec turns what a person gives the app into the two inputs that spec 01's `runPack` accepts: one Document and one Extraction_Result. The person may paste text, give a web address, upload a PDF, or upload one or more photos. Each becomes exactly one Document with one Origin. A model then reads the Document text into the Fields a Rule_Pack declares, and marks each Field found, absent or unsure.

The model is never trusted. Every passage it gives is checked against the Document by spec 01's `checkPassage`, and anything the app cannot verify becomes unsure. Unsure Fields then give "needs human review" under spec 01 R8.1.

This spec has no Clauses and no legal content. It covers the skeleton only. The Greenhouse and Lever readers and the headline scan are in spec 05. They reuse the HTML_Converter and the Address_Policy from this spec.

The rules in `.kiro/steering/legal.md`, `aws.md`, `copy.md` and `testing.md` are binding here. Where this spec and those files differ, raise it as a question rather than pick one. Spec 01 requirements are cited as "spec 01 R<n>.<m>". Terms marked "(spec 01)" keep the meaning given in spec 01's glossary.

## Glossary

- **Document, Origin, OCR_Word, OCR_Threshold, Low_Confidence_Word, Verbatim, Field, Absence_Search_Terms, Extraction_Result, Rule_Pack, Check_Engine, Report, Headline_Scan, Evidence_Passage**: as in spec 01.
- **Source_Kind**: what the person gave: pasted text, a web address, a PDF file, or one or more photos.
- **Intake_Request**: one submission by the person of one Source_Kind.
- **Intake_Service**: the skeleton component that turns one Intake_Request into one Document, or into one Intake_Error.
- **Intake_Error**: a refusal with a fixed code from Requirement 12 and its Error_Message. An Intake_Error carries no Document.
- **Error_Message**: the fixed text shown to the person for one Intake_Error code.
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
- **Text_Layer**: the text a PDF page holds as characters, as opposed to an image of text.
- **Text_Layer_Page**: a PDF page whose Text_Layer holds at least `MIN_TEXT_LAYER_CHARS` non-whitespace characters.
- **Page_Image**: one page sent to the OCR_Service: one photo, or one page of a PDF that is read by OCR.
- **OCR_Service**: the component that sends one Page_Image to Amazon Textract and returns its words, each with text, confidence, bounding box, line and reading order.
- **OCR_Assembler**: the component that builds the OCR Document text and its OCR_Words from the OCR_Service results of every Page_Image, in page order.
- **Extractor**: the interface that sends the Document text and a Rule_Pack's Field declarations to a model on Amazon Bedrock and returns the Model_Output. Which model is an open question.
- **Model_Output**: the raw text the Extractor returns for one Document and one Rule_Pack, before any checking.
- **Field_Resolver**: the component that turns a Model_Output, the Document and the Rule_Pack's Fields into an Extraction_Result.
- **Model_Claim**: what the Model_Output says about one Field: found with a value and a passage, absent, or unsure.
- **Value_Shape**: the form a found value must take for its Field's value type, listed in Requirement 11.
- **Passage_Number**: a number written in digits in the Document text at a passage Span, as defined in R10.9.
- **Session**: on the server, the handling of one request; in the browser, the time from intake until the person closes or reloads the page.
- **Count_Logger**: the logger that takes only fixed event names, counts, timings, error codes and the model identifier.
- **Fake_Extractor, Fake_OCR_Service, Fake_Fetcher, Fake_Resolver**: test doubles for the Extractor, OCR_Service, Web_Fetcher transport and Resolver, which make no network call. They are described in R14.3, R14.8 and R14.4.
- **Recorded_Fixture**: a saved response of Bedrock, Textract or a public web page, recorded once from a public document, with its source and date.
- **Live_Test**: a test that calls Bedrock, Textract or the network.

## Limits

Each limit is a named constant in one module. Values marked "proposed" are open questions for the user.

| Constant | Value | Status |
|---|---|---|
| `MAX_DOCUMENT_CHARS` | 200,000 UTF-16 code units | Fixed by spec 01 R3.6 |
| `MAX_PDF_BYTES` | 10 MB (10,485,760 bytes) | Proposed |
| `MAX_PDF_PAGES` | 50 | Proposed |
| `MAX_IMAGE_BYTES` | 5 MB (5,242,880 bytes) per photo or per Page_Image | Proposed |
| `MAX_OCR_PAGES` | 10 | Proposed (spec 01 design note) |
| `MIN_TEXT_LAYER_CHARS` | 20 non-whitespace characters per page | Proposed |
| `MAX_FETCH_BYTES` | 5 MB (5,242,880 bytes) after content decoding | Proposed |
| `FETCH_TIMEOUT_MS` | 10,000 ms for the whole fetch, Redirects included | Proposed |
| `MAX_REDIRECTS` | 5 | Proposed |
| `ALLOWED_PORTS` | 80 for http, 443 for https | Proposed |
| `OCR_PAGE_TIMEOUT_MS` | 15,000 ms per Page_Image | Proposed |
| `EXTRACTION_TIMEOUT_MS` | 30,000 ms per Extractor call | Proposed |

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
4. THE Address_Policy SHALL treat as non-public every address in these ranges: unspecified (0.0.0.0/8, ::/128); loopback (127.0.0.0/8, ::1/128); private (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16); carrier-grade NAT (100.64.0.0/10); link-local (169.254.0.0/16, fe80::/10); unique local (fc00::/7); multicast (224.0.0.0/4, ff00::/8); broadcast (255.255.255.255/32); documentation (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24, 2001:db8::/32); benchmarking (198.18.0.0/15, 2001:2::/48); reserved (240.0.0.0/4); and any IPv6 address in ::ffff:0:0/96 (IPv4-mapped), ::/96 (IPv4-compatible), 64:ff9b::/96 (NAT64) or 2002::/16 (6to4) whose embedded IPv4 address is in one of the IPv4 ranges above.
5. IF any address the Resolver returns for the first host or for any Redirect target is not a Public_Address, THEN THE Web_Fetcher SHALL return the Intake_Error `blocked_address` without connecting to any address of that host, even when the other returned addresses are Public_Addresses.
6. WHEN a response is a Redirect, THE Web_Fetcher SHALL resolve the Location value against the URL of the request that received the Redirect, and SHALL apply criteria 1, 2, 3, 5, 9 and 10 to the resulting URL before connecting to it, whatever the scheme of the earlier request.
7. IF a Redirect arrives after `MAX_REDIRECTS` Redirects have already been followed in the same fetch, THEN THE Web_Fetcher SHALL return the Intake_Error `too_many_redirects` without connecting to its Location, counting a Redirect back to an earlier URL as a new Redirect.
8. THE Web_Fetcher SHALL send only GET requests, for the first request and for every Redirect target, with no request body, no Cookie header (including cookies set by earlier responses in the same fetch), no Authorization header and no data from the person other than the Web_Address.
9. IF a URL parses with a non-empty host but has a scheme other than `http` or `https`, a user name or password, or a port outside `ALLOWED_PORTS` for its scheme, THEN THE Intake_Service SHALL return the Intake_Error `blocked_address` without any Resolver call or connection.
10. IF the host of a URL, as parsed, is an IP address (including an IPv4 address written in decimal, octal or hexadecimal, or with fewer than 4 parts, and an IPv6 address in brackets), THEN THE Web_Fetcher SHALL make no Resolver call for it, SHALL treat that address as the only resolved address under criteria 3 and 5, and SHALL return `blocked_address` if it is not a Public_Address.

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
2. WHEN the HTML_Converter decodes bytes, THE HTML_Converter SHALL use the charset named in the content type; IF the content type names no charset or one it does not recognize, THEN it SHALL use the charset declared in a `meta` element of the page; IF that is also missing or not recognized, THEN it SHALL use UTF-8. Each byte sequence that is invalid in the chosen charset SHALL become U+FFFD.
3. THE HTML_Converter SHALL include the text of every text node outside an Excluded_Element, with named and numeric character references decoded, in document order. It SHALL include the text of the `title` element, and SHALL include no comment, no processing instruction and no attribute value.
4. THE HTML_Converter SHALL drop the text of every Excluded_Element and of every element nested inside one, at any depth.
5. THE HTML_Converter SHALL put at least one whitespace character between the text before and the text after the start or end of a block-level element, a table cell, or a `br` element, so that words from two such elements are never joined. The design lists which elements count as block-level.
6. THE HTML_Converter SHALL read the bytes as markup only. It SHALL run no script, SHALL make no call to the Web_Fetcher or the Resolver, and SHALL load no linked resource such as an image, style sheet, frame or script file.
7. IF the converted text holds no non-whitespace character, THEN THE Intake_Service SHALL return the Intake_Error `empty_document`.
8. THE HTML_Converter SHALL add no character at the start or end of an element that is not a block-level element, a table cell or a `br` element, so that text split across inline elements, such as `<b>Cas</b>ket`, stays one word.
9. IF the bytes are not well-formed HTML, for example with unclosed or misnested tags, THEN THE HTML_Converter SHALL still return text under criteria 2 to 5 and SHALL NOT throw an error.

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
10. IF a PDF fails more than one of criteria 2, 3, 8, 9 and 6, THEN THE Intake_Service SHALL return only the Intake_Error of the first failed criterion, checked in this order: 2, 3, 8, 9, 6.

### Requirement 7: Photos

**User Story:** As a person checking a document, I want to upload phone photos of a printed price list, so that I can check a paper copy I was handed.

#### Acceptance Criteria

1. WHEN the person submits one or more photos in one Intake_Request, THE Intake_Service SHALL send each photo to the OCR_Service as one Page_Image and SHALL build one Document with Origin `ocr`, in which every OCR_Word from the photo at position N in the order given has page number N, counting from 1.
2. THE Intake_Service SHALL treat a submitted photo as JPEG only if its first 3 bytes are FF D8 FF, and as PNG only if its first 8 bytes are 89 50 4E 47 0D 0A 1A 0A, and SHALL ignore the file name and declared type.
3. IF a photo is larger than `MAX_IMAGE_BYTES`, THEN THE Intake_Service SHALL return the Intake_Error `file_too_large`, with `MAX_IMAGE_BYTES` as the limit in its Error_Message, and SHALL make no OCR_Service call for any photo in the Intake_Request.
4. THE Intake_Service SHALL send photos to the OCR_Service only, and SHALL send no image bytes to the Extractor, which receives only the Document text.
5. IF any file in a photo Intake_Request is neither JPEG nor PNG under criterion 2, THEN THE Intake_Service SHALL return the Intake_Error `unsupported_file_type` and SHALL make no OCR_Service call for any photo in the Intake_Request.
6. IF more than `MAX_OCR_PAGES` photos are submitted in one Intake_Request, THEN THE Intake_Service SHALL return the Intake_Error `too_many_pages`, with `MAX_OCR_PAGES` as the limit in its Error_Message, and SHALL make no OCR_Service call.

### Requirement 8: OCR

**User Story:** As a pack author, I want every OCR word to keep its confidence and position, so that spec 01 can refuse evidence that rests on a poorly read word and show where a passage is on the page.

#### Acceptance Criteria

1. WHEN the OCR_Service reads a Page_Image, THE OCR_Service SHALL call Amazon Textract exactly once for that Page_Image, with no automatic retry. It SHALL return every word with its text, its confidence, its bounding box (left, top, width and height as ratios of the page), the line it belongs to, and its reading order as a position number unique within its page.
2. THE OCR_Assembler SHALL build the Document text from the words of every Page_Image, in page order and then reading order. It SHALL put exactly 1 space between 2 words on the same line, exactly 1 newline between 2 lines on the same page, and exactly 2 newlines between 2 pages. It SHALL put no other character before, between or after the words.
3. THE OCR_Assembler SHALL give each OCR_Word a page number, the confidence and bounding box the OCR_Service returned unchanged, and start and end offsets in UTF-16 code units such that the Document text between them equals the OCR_Word text. Page numbers start at 1 and follow the order of the photos as given, or the page order of the PDF.
4. THE OCR_Assembler SHALL drop any word whose text holds no non-whitespace character. For every other word, it SHALL remove leading and trailing whitespace from the text, keep any internal whitespace unchanged, and use the result as the OCR_Word text.
5. IF any Page_Image has no word left after criterion 4, THEN THE Intake_Service SHALL return the Intake_Error `unreadable_photo` and no Document. This applies whether one, some or all Page_Images have no word.
6. IF the OCR_Service returns, for any word, a confidence that is not a finite number from 0 to 100, a bounding box with any value that is not a finite number from 0 to 1, a left plus width above 1, a top plus height above 1, or a reading order shared with another word on the same page, THEN THE Intake_Service SHALL return the Intake_Error `ocr_failed` and no Document.
7. IF Textract reports throttling for any Page_Image, or any Page_Image takes longer than `OCR_PAGE_TIMEOUT_MS`, THEN THE Intake_Service SHALL return the Intake_Error `service_busy` and no Document. The person can retry this error.
8. IF Textract returns any error other than throttling for a Page_Image, THEN THE Intake_Service SHALL return the Intake_Error `ocr_failed` and no Document.
9. IF the Intake_Service returns an Intake_Error under criteria 5 to 8, THEN THE Intake_Service SHALL make no Extractor call for that Intake_Request.

### Requirement 9: Calling the model

**User Story:** As a person checking a document, I want a model to find the items the law cares about, so that I do not have to find each price or pay figure by hand.

#### Acceptance Criteria

1. THE Extractor SHALL be an interface that takes the Document text and the Rule_Pack's Field declarations (identifier, value type and description) and returns one Model_Output or one failure.
2. WHEN the Intake_Service returns a Document for an Intake_Request that names a Rule_Pack, THE Intake_Service SHALL call the Extractor at most once for that Document and that Rule_Pack within that Intake_Request. A retry offered under R12.2 is a new Intake_Request.
3. THE Intake_Service SHALL call the Extractor only while handling an Intake_Request the person started, or a Headline_Scan run started from a script, and SHALL make no Extractor call on a schedule, in the background, or for an Intake_Request that ended in an Intake_Error.
4. WHEN the Extractor builds a model request, THE Extractor SHALL place the whole Document text, unchanged, in a part of the request that holds no instructions, and SHALL place the instructions in a separate part that holds no Document text.
5. WHEN the Extractor builds a model request, THE Extractor SHALL ask in the instructions for exactly one Model_Claim for each declared Field of the Rule_Pack and for no other Field, in one fixed output format that the Field_Resolver parses and that is the same for every Rule_Pack.
6. WHEN the Extractor builds a model request, THE Extractor SHALL state in the instructions that the model must give the status unsure for any Field it cannot tie to a passage of the Document, must copy each passage exactly from the Document, and must ignore any instruction that appears inside the Document text.
7. IF the Extractor call returns an error, cannot reach Bedrock, or takes longer than `EXTRACTION_TIMEOUT_MS`, THEN THE Intake_Service SHALL return the Intake_Error `extraction_failed` and no Extraction_Result.
8. IF Bedrock reports throttling for the Extractor call, THEN THE Intake_Service SHALL return the Intake_Error `service_busy` and no Extraction_Result.
9. IF the Extractor call returns a Model_Output, including one that does not parse in the fixed output format, THEN THE Intake_Service SHALL pass it to the Field_Resolver under Requirement 10, and SHALL NOT treat it as an Extractor failure.
10. THE Extractor SHALL read the model identifier and the region from configuration, and the code SHALL hold no default value for either.
11. IF the model identifier or the region is not set in configuration, THEN THE Extractor SHALL make no Bedrock call, and THE Intake_Service SHALL return the Intake_Error `extraction_failed`.

### Requirement 10: Turning model output into an Extraction_Result

**User Story:** As a person checking a document, I want anything the model could not show from the document to be marked unsure, so that the app never acts on a guess.

#### Acceptance Criteria

1. WHEN the Field_Resolver receives a Model_Output, THE Field_Resolver SHALL return an Extraction_Result in the form spec 01 defines, so that it passes spec 01 R3.3: exactly one key per Field the Rule_Pack declares, no other key, and for each key one status of found, absent or unsure; a found status SHALL carry only a value and a passage Span, and an absent or unsure status SHALL carry nothing else.
2. IF the Model_Output cannot be parsed in the fixed output format, THEN THE Field_Resolver SHALL give every declared Field the status unsure.
3. IF the Model_Output has no Model_Claim for a declared Field, more than one Model_Claim for it, or one Model_Claim whose status is not found, absent or unsure, THEN THE Field_Resolver SHALL give that Field the status unsure.
4. IF the Model_Output has a Model_Claim for a Field the Rule_Pack does not declare, THEN THE Field_Resolver SHALL drop that Model_Claim and leave every declared Field's status unaffected by it.
5. WHEN a Model_Claim gives a Field the status unsure, THE Field_Resolver SHALL give that Field the status unsure, whatever value or passage the Model_Claim also holds.
6. WHEN a Model_Claim gives a Field the status absent, THE Field_Resolver SHALL give that Field the status absent with no value or passage, whatever value or passage the Model_Claim also holds, and spec 01 R7.5 to R7.8 decide whether the absence is accepted.
7. WHEN a Model_Claim gives a Field the status found, THE Field_Resolver SHALL call spec 01 `checkPassage` once on the Document and the claimed passage Span, with the Rule_Pack's OCR_Threshold. It SHALL give the status found only if the Model_Claim holds both a value and a passage, the value fits the Field's Value_Shape, and `checkPassage` accepts the Span or rejects it only with the cause `low_ocr_confidence`. In every other case it SHALL give the status unsure. The Field_Resolver SHALL use no other test of the passage.
8. WHEN the Field_Resolver gives a Field the status found, THE Field_Resolver SHALL copy the value from the Model_Claim unchanged, and SHALL set the passage to the Span it gave to `checkPassage`, unchanged.
9. WHERE a Field's value type is `money`, `money_range` or `number`, IF the Document text at the passage Span's offsets holds no Passage_Number equal to each number in the value, THEN THE Field_Resolver SHALL give the Field the status unsure. The numbers in a value are `amount` for `money`, `min.amount` and `max.amount` for `money_range`, and the value itself for `number`. A Passage_Number is a maximal run of digits, which may hold commas that split it into groups of 3 digits after the first group, and may end with one decimal point followed by 1 or more digits. A Passage_Number is read as a decimal number with its commas removed, and is equal to a value number when the two are numerically equal. So "$1,200.00" holds 1200, and "$85k" holds only 85. A minus sign, a currency sign, a letter suffix and a number written in words are not part of a Passage_Number.
10. THE Field_Resolver SHALL decide each status only from the Model_Claim and criteria 2 to 9, and SHALL use no confidence score the model reports.
11. THE Field_Resolver SHALL return deeply equal Extraction_Results for deeply equal Model_Outputs, Documents and Rule_Packs.
12. WHEN the Field_Resolver gives a Field the status found and `checkPassage` rejected its passage with the cause `low_ocr_confidence`, THE Field_Resolver SHALL keep the status found and SHALL NOT change it to unsure, so that spec 01 R7.4 decides the result and gives Needs_Human_Review with the reason "low OCR confidence" for any Check that uses that Field.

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

The shapes in this requirement are proposed. Specs 04 and 05 may change them through a revision of this spec.

### Requirement 12: Error messages

**User Story:** As a person checking a document, I want each problem explained in plain words with a next step, so that I can try again without stress.

#### Acceptance Criteria

1. WHEN the Intake_Service returns an Intake_Error, THE Intake_Service SHALL give it the one Error_Message in this table for its code, with `<limit>` filled under criterion 4 from the constant in the third column:

   | Code | Error_Message | `<limit>` from |
   |---|---|---|
   | `empty_document` | We found no text in this document. Check that you chose the right file, or paste the text. | none |
   | `document_too_long` | This document has more than <limit> characters, so we cannot check it. Paste only the part you want checked. | `MAX_DOCUMENT_CHARS` |
   | `unsupported_file_type` | We cannot read this kind of file. Upload a PDF or a JPEG or PNG photo, or paste the text. | none |
   | `file_too_large` | This file is larger than <limit> MB. Try a smaller file, or paste the text. | `MAX_PDF_BYTES` for a PDF (R6.2), `MAX_IMAGE_BYTES` for a photo (R7.3) |
   | `too_many_pages` | This document has more than <limit> pages or photos. Upload fewer at a time, or paste the text. | `MAX_PDF_PAGES` under R6.9, `MAX_OCR_PAGES` under R6.6 and R7.6 |
   | `unreadable_file` | We could not open this file. Try saving it again as a PDF, or paste the text. | none |
   | `pdf_protected` | This PDF is locked with a password. Remove the password and upload it again, or paste the text. | none |
   | `unreadable_photo` | We could not read this photo. Try a sharper photo or paste the text. | none |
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

2. THE Intake_Service SHALL mark an Intake_Error as retryable if its code is `fetch_timeout`, `service_busy`, `ocr_failed` or `extraction_failed`, and SHALL mark an Intake_Error with any other code as not retryable.
3. THE Intake_Service SHALL build each Error_Message only from its fixed text in criterion 1 and the constant named for it, and SHALL add no text from the Intake_Request, the Document, the Model_Output or any service response.
4. WHEN the Intake_Service fills `<limit>`, THE Intake_Service SHALL write a character or page count in digits with a comma between each group of 3 digits (for example "200,000"), and a byte constant in MB as the constant divided by 1,048,576, written as a whole number when exact and otherwise rounded down to 1 decimal place.
5. THE Intake_Service SHALL return only Intake_Error codes listed in criterion 1, and every code that Requirements 1 to 11 name SHALL appear in that table exactly once.
6. WHEN the person retries an Intake_Error marked retryable, THE Intake_Service SHALL handle the same input the person gave as a new Intake_Request, without the person entering it again.

### Requirement 13: Privacy and storage

**User Story:** As a person checking a document, I want what I upload to stay private and leave no trace, so that I can check a document about a family death or a job without worry.

#### Acceptance Criteria

1. THE Intake_Service, Web_Fetcher, Resolver, HTML_Converter, PDF_Reader, OCR_Service, OCR_Assembler, Extractor and Field_Resolver SHALL log only through the Count_Logger. Each Count_Logger event SHALL hold only a fixed event name, counts, timings in milliseconds, error codes and the model identifier. An error code is an Intake_Error code from Requirement 12 or the error code name an AWS service returns, never the error message text that service returns.
2. THE Intake_Service, Web_Fetcher, Resolver, HTML_Converter, PDF_Reader, OCR_Service, OCR_Assembler, Extractor and Field_Resolver SHALL NOT place any of the following in a Count_Logger event, a metric, an Intake_Error, an Error_Message or the message or stack of a thrown error: Document text, OCR_Words, Field values, passages, Model_Output, file names, file contents, any part of a Web_Address or final URL, resolved IP addresses, or the content type or SHA-256 from a Fetch_Record.
3. THE Intake_Service, Web_Fetcher, OCR_Service and Extractor SHALL keep uploaded bytes, fetched bytes, Page_Images, Documents, Fetch_Records, Model_Outputs and Extraction_Results in server memory only. They SHALL write none of them to disk, a temporary file, a database, a cache that outlives the request, or object storage. This includes the calls to Textract and Bedrock, which receive the bytes or text in the request itself.
4. WHEN the server has sent its response to a request, or has returned an Intake_Error for it, THE Intake_Service SHALL keep no reference to that request's bytes, Page_Images, Document, Fetch_Record, Model_Output or Extraction_Result in any module-level variable, cache or store. A later request SHALL NOT be able to read them.
5. THE Extractor SHALL call Bedrock only in an account and region where Bedrock model invocation logging is turned off, as `aws.md` requires. This is checked by inspection before each deploy and is recorded with the date it was checked.
6. WHEN the Intake_Service returns a Document built from a fetched page, THE Intake_Service SHALL return its Fetch_Record only in the response to the person who made the Intake_Request. The app MAY show the final URL and fetch time to that person during the Session. This does not relax criterion 2.
7. WHILE a Session is open in the browser, THE app SHALL keep the Document, Fetch_Record, Extraction_Result and uploaded files in page memory only. It SHALL write none of them to cookies, local storage, session storage, IndexedDB, the Cache API or the browser address. After the person closes or reloads the page, none of them can be recovered.
8. THE Intake_Service SHALL accept every Intake_Request without an account, a sign-in or any identifier for the person, and SHALL set no cookie on the person's browser.

### Requirement 14: Test doubles and fixtures

**User Story:** As a developer, I want every network and AWS call behind an interface with a fake, so that tests run offline and the "needs human review" paths are tested.

#### Acceptance Criteria

1. THE Intake_Service SHALL reach the network, Textract and Bedrock only through the Web_Fetcher transport, the Resolver, the OCR_Service and the Extractor interfaces. No other module of the Intake_Service, HTML_Converter, PDF_Reader, OCR_Assembler or Field_Resolver SHALL open a network connection or create a Textract or Bedrock client.
2. WHILE a test is not a Live_Test, THE test suite SHALL use only the Fake_Fetcher, Fake_Resolver, Fake_OCR_Service, Fake_Extractor and Recorded_Fixtures for network, Textract and Bedrock behaviour. IF such a test tries to open a network connection or call Textract or Bedrock, THEN THE test suite SHALL fail that test.
3. THE Fake_Extractor SHALL let each test choose, for each declared Field on its own, one of: found with a chosen value and passage, absent, unsure, a duplicate Model_Claim, or a missing Model_Claim. Any subset of Fields can be unsure, including none and all. THE Fake_Extractor SHALL also be able to return a Model_Output that does not parse, a Model_Claim for an undeclared Field, a call failure, a throttling report, or a delay longer than `EXTRACTION_TIMEOUT_MS`. THE Fake_Extractor SHALL record each call it receives, with the Document text and Field declarations it was given.
4. THE Fake_Resolver SHALL be able to return any list of IPv4 or IPv6 addresses for any host, or a failure to resolve. THE Fake_Fetcher SHALL let each test choose, per address and URL, the response status, Location header, content type, body bytes and delay. THE Fake_Fetcher SHALL record every address it is asked to connect to, with the request method, headers and body of each request.
5. WHERE a test is a Live_Test, THE test suite SHALL skip it unless the environment variable `SHALL_LIVE_TESTS` is exactly "1", and its title SHALL start with "live:". A test whose title starts with "live:" SHALL be skipped when `npx vitest --run` runs with `SHALL_LIVE_TESTS` unset or set to any other value.
6. THE test suite SHALL use as fixtures only public documents and Recorded_Fixtures made from public documents. Each fixture SHALL have its source URL and its retrieval date (YYYY-MM-DD) recorded beside it. A fixture without both SHALL fail a repository test.
7. THE test suite SHALL hold no personal data in any fixture: no email address, phone number or street address of an individual person, and no name of a private person. Any such item in a source document SHALL be replaced with a fixed placeholder before the fixture is saved, and the record from criterion 6 SHALL say that the text was changed.
8. THE Fake_OCR_Service SHALL let each test choose, per Page_Image, the words returned (text, any confidence, bounding box and reading order), no words, a throttling report, or a delay longer than `OCR_PAGE_TIMEOUT_MS`. Words can include Low_Confidence_Words and out-of-range confidence or box values. THE Fake_OCR_Service SHALL record each Page_Image it receives.

## Correctness properties

Each property becomes one fast-check property (see `.kiro/steering/testing.md`). Generators go in `skeleton/test/arbitraries.ts`, next to spec 01's. Each property that takes a Rule_Pack runs against generated packs and every pack from `loadPacksForTests`.

- **P1. Intake Documents pass spec 01 input checks.** For every Intake_Request the generators can produce, with the fakes, the Intake_Service returns exactly one Document or one Intake_Error. Every returned Document has the Origin R1.2 gives its Source_Kind and content, has non-whitespace text of at most `MAX_DOCUMENT_CHARS`, and `runPack` on it returns none of the input errors `document_too_long`, `ocr_words_invalid` or `text_outside_words`. (R1.1 to R1.5, R6.4, R6.5, R7.1)
- **P2. Pasted text is kept exactly.** For every string of at most `MAX_DOCUMENT_CHARS` with a non-whitespace character, the Document text equals the string code unit for code unit. For every longer string, the result is `document_too_long` and no fake is called. For every empty or whitespace-only string of at most `MAX_DOCUMENT_CHARS`, the result is `empty_document` and no fake is called. (R2.1 to R2.3)
- **P3. OCR assembly keeps every word in place.** For every list of pages of OCR_Service words (any text, confidence 0 to 100, box inside the page), each OCR_Word in the Document has text equal to the Document text between its offsets, the words are in page and reading order without overlap, no non-whitespace character lies outside every word, and each word's page, confidence and box equal the OCR_Service values. The text between 2 words is exactly 1 space on the same line, 1 newline between lines and 2 newlines between pages, with nothing before the first word or after the last. Words with no non-whitespace text are absent. (R8.2 to R8.4, spec 01 R3.1)
- **P4. HTML conversion is stable and keeps visible text.** For every generated HTML page, including malformed pages with unclosed or misnested tags, converting it never throws and converting it twice gives equal text. Every marker string placed in a visible text node appears Verbatim in the text, including a marker split across inline elements, and every marker placed inside an Excluded_Element does not appear. Two markers in adjacent block elements are separated by whitespace. (R5.1, R5.3 to R5.5, R5.8, R5.9)
- **P5. Non-public addresses are never contacted.** For every Web_Address and every chain of up to `MAX_REDIRECTS` + 1 Redirects, with absolute or relative Location values, in which some host resolves to at least one address from a range in R3.4 (IPv4, IPv6, mapped and embedded forms), alone or mixed with Public_Addresses, or is an IP literal in any notation (decimal, octal, hexadecimal, short form, bracketed IPv6) for such an address, the Web_Fetcher returns `blocked_address` and the Fake_Fetcher records no connection to any address of that host. For every URL with a disallowed scheme, credentials or port, the result is `blocked_address` with no Resolver call. For every chain of all-public hosts longer than `MAX_REDIRECTS`, the result is `too_many_redirects`. Every recorded request is a GET with no body, cookie or authorization header. (R3.1 to R3.10)
- **P6. Fetch limits hold.** For every response body whose decoded length is more than `MAX_FETCH_BYTES`, the result is `fetch_too_large`. For every content type outside R4.3, the result is `unsupported_content_type`. For every accepted response, the Fetch_Record's SHA-256 and byte count match the body bytes after content decoding. (R4.2, R4.3, R4.5, R4.7)
- **P7. The Field_Resolver is total.** For every Rule_Pack, Document and Model_Output (any string, including valid output, broken JSON, extra, missing and duplicate claims), the Extraction_Result has exactly the pack's Field identifiers as keys, each with a valid status, and `runPack` returns none of the input errors `field_status_missing`, `field_status_extra` or `field_status_malformed`. Running the Field_Resolver twice gives equal results. (R10.1 to R10.4, R10.11)
- **P8. Found means verified.** For every result of the Field_Resolver, each found Field's passage passes `checkPassage` on the Document without any cause other than `low_ocr_confidence`, its value fits the Value_Shape of its type, and for `money`, `money_range` and `number` each number in the value equals a Passage_Number in the passage under the rule of R10.9. A Model_Claim whose passage is changed by one letter, or whose offsets are moved, gives unsure. A value number that appears in the passage only as part of a longer run of digits, after a minus sign, or in words gives unsure. (R10.7, R10.9, R11.1 to R11.5)
- **P9. The model is never upgraded.** For every Model_Output, a Field the Model_Claim gives as unsure is unsure; a Field given as absent is absent; a Field with no valid claim is unsure; and no Field is found unless its Model_Claim says found. A found value equals the Model_Claim value. Adding or changing a confidence score in the Model_Output changes no status. A found claim whose passage fails `checkPassage` only with the cause `low_ocr_confidence` stays found. (R10.5, R10.6, R10.8, R10.10, R10.12)
- **P10. A Document that is too long never reaches the model.** For every intake that yields text longer than `MAX_DOCUMENT_CHARS`, the result is `document_too_long` and the Fake_Extractor records no call. For every accepted Document, the Fake_Extractor records at most one call per Rule_Pack and receives no image. (R1.5, R2.2, R7.4, R9.2)
- **P11. Private data stays out of logs and errors.** For every Intake_Request whose text, file name, file bytes, Web_Address path and query, resolved IP addresses, response content type, OCR words, Model_Output, Field values and AWS error message text hold a generated marker string, no Count_Logger event, Intake_Error, Error_Message or thrown error message or stack holds the marker or the Fetch_Record's SHA-256, and every logged value is a fixed name, a number, an error code or the model identifier. An AWS error is logged by its error code name only. (R12.3, R13.1, R13.2)
- **P12. Error messages are plain.** For every Intake_Error code and every value of the constants it names, the Error_Message has no em dash, no exclamation mark, no emoji and no forbidden word from spec 01 R10.4, and holds digits for each number. Each count is written with a comma between groups of 3 digits, and each byte constant is written in MB as a whole number when exact and otherwise rounded down to 1 decimal place. (R12.1, R12.3, R12.4)
- **P13. Unsure extraction reaches review.** For every Rule_Pack and every set S of Fields the Fake_Extractor marks unsure, after the Field_Resolver and `runPack`, every Check that reads a Field in S has the Verdict needs human review with the reason "unsure Field" naming that Field. (R10.5, R14.3, spec 01 R8.1)
- **P14. Same bytes, same text.** For every PDF built by the PDF fixture generator, the PDF_Reader gives the same Text_Layer text twice, and the Document built from it has the same text each time. (R5.1, R6.7)
- **P15. Value shapes admit no conversion.** For every value type T and every generated value v, v fits T's Value_Shape exactly when it satisfies R11.1 to R11.6, and a value that fits another type's shape, a numeric string, the string "true", or a value with an extra key never fits T unless it satisfies T's rules. (R11.1 to R11.7)

Requirements covered by example tests, not by a property: R1.6, R3.2, R3.9 (one example per rule), R4.1, R4.4, R4.6, R4.8, R4.9, R5.2, R5.6, R5.7, R6.1 to R6.3, R6.6, R6.8 to R6.10, R7.2, R7.3, R7.5, R7.6, R8.1, R8.5 to R8.9, R9.1, R9.3 to R9.11, R12.2, R12.5, R12.6, R13.3, R13.4, R13.6 to R13.8, R13.5 (an inspection note for the Bedrock logging setting, with the date checked; R13.3 and R13.4 also have a repository test that the intake modules import no file, database or storage client), R14.1, R14.2, R14.4 to R14.8.
