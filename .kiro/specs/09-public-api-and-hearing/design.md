# Design Document

Spec: 09-public-api-and-hearing

## Overview

Spec 09 adds a second door to the same engine. The 2 Apps stay as they are: static pages that make no network request. A REST API on AWS runs the same skeleton code, `loadShell` and `runCheckRun`, in a Lambda function, so a developer gets the page's own result as JSON. A Key_Page on the live site issues keys. The spec also adds a hearing of 3 read-only agents and the round 3 opening order.

## Decisions

- D1: one engine, two doors. `api/src/check.ts` imports the skeleton and the 2 App_Configs and calls `runCheckRun`, as `skeleton/mcp/tools.ts` does. The answer is the Browser_Result itself, so the page, the MCP server and the API cannot disagree. P1 checks this for generated texts.
- D2: why these AWS services (aws.md asks for a stated reason). API Gateway REST is the one AWS service with built-in API keys, usage plans and per-key quotas, so no key logic is written by hand. Lambda runs the TypeScript engine. DynamoDB on demand holds the per-IP and total key counts with a TTL, at no cost when idle. No Bedrock or Textract call is made: the check is deterministic, as on the page.
- D3: privacy. The Check_API keeps nothing: no table, no bucket, and its log line has 4 fields (route, status, app, cards) and the time. The stage has no execution or data trace logging. The Key_API stores `sha256("shall-api-keys|<UTC day>|<IP>")` and a count, with a TTL of 2 days. The day in the hash means one IP cannot be followed across days.
- D4: guards, as in the other Kiroween entries' functions. Each function has its own role (logs of its own group only; the Key_API adds `dynamodb:UpdateItem` on one table and `apigateway:POST` on `/apikeys` and `/usageplans/<plan>/keys`), reserved concurrency 2, 1-day log retention. The stage throttles everything at 5 a second (burst 10) and `POST /v1/keys` at 1 a second (burst 2). The usage plan gives each key 100 requests a day and 1 a second (burst 1). The Key_API caps keys at 3 a day per IP and 200 in all. Bodies over 262,144 bytes get 413. The account's monthly cost budget `hackathon-guardrail-10usd` ($10, alerts at 80% and 100% of actual cost, no filter) covers the stack.
- D5: the policy that names the usage plan is a separate `AWS::IAM::RolePolicy`, and the keys integration names the function by its fixed name, because the first template had a dependency cycle (role, plan, stage, deployment, method, function).
- D6: the AWS SDK v3 clients are bundled, as the Lambda runtimes page recommends ("we recommend that you always include the SDK modules your code uses"), read on Dec 4, 2026 at https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html, which lists `nodejs24.x` with deprecation on Apr 30, 2028.
- D7: CORS. The Key_API answers CORS for `https://usv240.github.io` only, and a request with another Origin header gets 403. A request with no Origin header, such as curl, gets a key. The Check_API sends no CORS header: it is for code, not for pages.
- D8: the Key_Page is the only page whose CSP allows a connection, to the API's origin only. Its script, `skeleton/browser/api-main.ts`, sends one POST when the button is pressed.
- D9: the hearing. 3 CLI agents with read-only tools: `family-advocate` argues the document falls short of the clause, `provider-counsel` argues it meets it, and `arbiter` rules only on the quoted clause and the document text. A disagreement with the checker becomes a failing test and a fix toward needs human review, or a recorded limit.
- D10: the owner's line. `submission/personal-experience.md` does not exist, so the Root_Page opens with line 2 of `submission/personal-lines.md` (marked Recommended), word for word, with its source, the FTC page "The FTC Funeral Rule", checked on Dec 4, 2026.

## Correctness properties

- P1: for any App and any text, the Check_API's outcome equals `runCheckRun` on the page's own config. (`api/test/check.test.ts`)
- P2: the Check_API's log never holds any of the document's text. (`api/test/check.test.ts`)
- P3: over any sequence of requests, no IP gets more than 3 keys a day and no more than 200 keys go out. (`api/test/keys.test.ts`)
- P4: every non-blank text item of a PDF appears in the text put in the box, in its order. (`skeleton/test/unit/pdf-text.test.ts`)

## Test map

| Requirement | Test |
|---|---|
| R1.1 to R1.6 | `api/test/check.test.ts` |
| R2.1 to R2.6 | `api/test/keys.test.ts` |
| R2.2, R3.1, R3.2 | `api/test/template.test.ts` |
| R4.1 to R4.5 | `api/test/docs.test.ts`, `e2e/api-page.spec.ts` |
| Deployed API | `api/test/live.test.ts` (opt-in, `SHALL_LIVE_TESTS=1`) |
| R5 | `apps/*/test/hearing.test.ts` |
| R6.2 | `skeleton/test/repo/site-build.test.ts` (R54.1 order) |

## Deploy

```
node api/build.mjs
# zip api/dist/check/index.mjs and api/dist/keys/index.mjs, upload both to an S3 bucket you own, then:
aws cloudformation deploy --stack-name shall-api --template-file infra/api/template.json \
  --capabilities CAPABILITY_IAM --tags project=shall spec=09 \
  --parameter-overrides CodeBucket=<bucket> CheckCodeKey=<check.zip key> KeysCodeKey=<keys.zip key>
```

The base address goes in `api/endpoint.json`, which the Site_Build, the OpenAPI test and the live test read.
