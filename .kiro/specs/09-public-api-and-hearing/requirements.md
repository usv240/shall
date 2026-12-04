# Requirements Document

Spec: 09-public-api-and-hearing

Approved in advance on Dec 4, 2026 by the owner, in the round 3 brief, on the same conditions as spec 08: no verdict name, verdict rule, pack clause or `legal.md` wording changes; the 2 Apps make no network request (their Content-Security-Policy stays `connect-src 'none'`); axe stays at zero violations; light colours stay the default for a first visit, also when the system is dark. The brief adds a public API on AWS, a hearing of 3 agents, and the round 3 judge loop.

The rules in `.kiro/steering/legal.md`, `copy.md`, `testing.md`, `product.md`, `design-system.md` and `aws.md` are binding here.

## Glossary

- **Check_API**: `POST /v1/check` on the Shall REST API in Amazon API Gateway. It runs the skeleton's Check_Engine in an AWS Lambda function and returns the same Browser_Result the page shows.
- **Key_API**: `POST /v1/keys` on the same API. It issues one API key with no account and no email.
- **Key_Count**: an item in the DynamoDB table `shall-api-key-counts`: a per-day count for one hashed client IP, or the one account-wide total.
- **Key_Page**: the page `api/` of the live site, with the "Get an API key" panel. It is the only page that may connect to the API.
- **Hearing**: one run of the 3 agents `family-advocate`, `provider-counsel` and `arbiter` on one document.
- **Doubted_Pass**: a document from the opposing-counsel run of Dec 3, 2026 that the checker gave a pass a careful reader would doubt.

## Requirements

### Requirement 1: The Check_API

**User Story:** As a developer, a newsroom or a nonprofit, I want to check a document from my own code, so that I can use Shall without the page.

#### Acceptance Criteria

1. WHEN a request to `POST /v1/check` carries a valid API key and a JSON body `{"app": "funeral" | "pay-range", "pack"?: string, "text": string}`, THE Check_API SHALL return status 200 with the App name, the date and the Browser_Result that `runCheckRun` gives for the same App, packs and text.
2. WHEN `pack` is given, THE Check_API SHALL run only that pack of the App; WHEN it names no pack of the App, THE Check_API SHALL return status 400 with the App's pack ids.
3. IF the body is not JSON, the App is unknown or `text` is not a string, THEN THE Check_API SHALL return status 400 with a message that says what to send.
4. IF the body is larger than 262,144 bytes, THEN THE Check_API SHALL return status 413 and run no check.
5. THE Check_API SHALL log only the route, the status code, the App, the number of cards and the time taken, and SHALL store nothing.
6. THE Check_API SHALL return the clause text, citation and retrieval date of each card exactly as the pack holds them, so "This is information, not legal advice." and every rule of `legal.md` hold in its answer.

### Requirement 2: The Key_API and its guards

**User Story:** As a developer, I want a key in one click, so that I can try the Check_API now.

#### Acceptance Criteria

1. WHEN `POST /v1/keys` is called, THE Key_API SHALL create one enabled API key, add it to the usage plan, and return the key value once with status 201.
2. THE usage plan SHALL allow each key at most 100 requests a day and 1 request a second, with a burst of 1.
3. THE Key_API SHALL issue at most 3 keys a day to one client IP, counted in a Key_Count whose key is a SHA-256 hash of the day and the IP, with a TTL of 2 days; it SHALL store no IP address.
4. THE Key_API SHALL issue at most 200 keys in all, counted in one Key_Count; IF either cap is reached, THEN it SHALL return status 429 with a plain message and create no key.
5. THE Key_API SHALL answer CORS only for the origin `https://usv240.github.io`.
6. THE Key_API SHALL log only the route, the status code and the time taken.

### Requirement 3: The template

1. THE template `infra/api/template.json` SHALL give each function its own role that may write only its own log group, and the Key_API's role SHALL also be allowed only `dynamodb:UpdateItem` on the one table and `apigateway:POST` on the API key and usage plan key paths.
2. THE template SHALL set reserved concurrency 2 on each function, 1-day retention on each log group, a stage throttle on `POST /v1/keys`, and no execution or data trace logging on the stage.
3. THE account's monthly cost budget SHALL cover the stack, and the README SHALL name it.

### Requirement 4: The Key_Page and the docs

1. THE Key_Page SHALL show a "Get an API key" button; WHEN it is pressed, THE Key_Page SHALL send one request to the Key_API and show the key once, with a copy button and a ready `curl` example.
2. THE Key_Page's Content-Security-Policy SHALL allow a connection to the API's origin only, and every other page SHALL keep `connect-src 'none'`.
3. THE Key_Page SHALL say that the 2 Apps make no network request and that the API is a separate door that stores no document text.
4. THE repository SHALL hold an OpenAPI 3.1 file `api/openapi.json` for both routes, and the README SHALL have an "API" section that states the limits exactly as deployed.
5. THE Root_Page SHALL link to the Key_Page and explain the API in one Info_Button.

### Requirement 5: The hearing

1. THE repository SHALL hold 3 read-only CLI agents, `family-advocate`, `provider-counsel` and `arbiter`; the arbiter SHALL rule only on the quoted clause and the document text.
2. THE Hearing SHALL run on each of the 8 Doubted_Pass documents, and each transcript SHALL be saved in `docs/agent-runs/`.
3. WHEN the arbiter disagrees with the checker, THE case SHALL become a failing test and a fix toward needs human review, or a recorded limit.
4. WHERE a needs human review card belongs to an App's sample document, THE card SHALL show a short "Why this needs a person" panel with the 2 sides in plain words.

### Requirement 6: The round 3 judge loop and the submission text

1. Each judge round SHALL be saved in `docs/agent-runs/judge-r3-<n>-<date>.md`.
2. THE Root_Page, the README's first lines and the demo script's first 20 seconds SHALL open with the owner's personal line with its citation, then the strongest real number at display size, then the scale and what a person can do, then the main action.
3. THE README SHALL have "What runs live today, what is a labelled example, what comes next", "Safety, law and privacy" and "Use this in your own AWS project" sections, and `docs/kiro-feedback.md` SHALL list each Kiro friction met with steps, message, version, severity and a suggested fix.

### Requirement 7: Open a PDF, read in the page

**User Story:** As a family member with a price list as a PDF, I want to open the file, so that I do not have to copy its text by hand. (71 of the 77 price lists the field study read were PDFs.)

#### Acceptance Criteria

1. THE App page SHALL show an "Open a PDF" button beside the sample row, with a line that says the file is read in the page and not sent anywhere.
2. WHEN a PDF with a text layer is opened, THE page SHALL read its text with pdf.js, loaded then from the App's own `pdf/` folder, put the text in the box and say so, and SHALL make no request to another origin; the Content-Security-Policy stays as it is.
3. IF the file is over 10 MB or 50 pages, has no text, or cannot be opened, THEN THE page SHALL say so plainly, with what to do, and leave the box as it was.
4. `app.js` SHALL load pdf.js with one dynamic import of `./pdf/pdf.min.mjs` and nothing else; pdf.js is copied as published, with its licence.
