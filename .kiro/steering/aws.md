---
inclusion: fileMatch
fileMatchPattern: ["amplify/**", "**/amplify/**", "**/amplify.yml", "infra/**", "**/infra/**", "**/cdk.json", "**/*.tf", "**/template.yaml", "**/template.yml", "**/buildspec.yml"]
---

# AWS

## Services

- Shipped for Dec 4 (spec 09): the public API, one CloudFormation template in `infra/api/template.json`: Amazon API Gateway (REST, API keys, a usage plan), 2 AWS Lambda functions on Node.js 24, one Amazon DynamoDB on-demand table for key counts. The site is on GitHub Pages. Each function has its own role, reserved concurrency 2 and 1-day logs; the stage logs no request data. Spec 09's design gives the reason for each service.
- Planned: each app hosted separately on AWS Amplify Hosting: two apps, two URLs, one repo.
- Planned (spec 02 tasks 14 to 38): Amazon Textract transcribes photos and scanned PDFs into text with word confidences and bounding boxes. Use the synchronous `DetectDocumentText` API only, one page per call, so no document goes to S3.
- Field extraction uses one model on Amazon Bedrock, reading text. The model never transcribes images.
- Add no other AWS service without a stated reason in the spec's design.

## Look things up, do not guess

- Look up the current Bedrock model ID and its regional availability in the AWS documentation or with the AWS MCP tools before writing it into code or config. Record where you found it and when.
- The same goes for Amplify build image versions, Node.js runtime versions and quotas.
- Keep the inference profile ID and the calling region in configuration, not scattered in code.

## Credentials and secrets

- No secrets, keys or account IDs in code, config files, logs or commits.
- Server-side code gets AWS access through the Amplify compute role or an IAM role, not long-lived access keys.
- Use environment variables or AWS Secrets Manager for anything secret. Commit only `.env.example` with placeholder names.

## Least privilege

- The server role may invoke only the one model it uses, through one US cross-region inference profile. The IAM policy names that profile's ARN and the model's ARN in each US Region the profile routes to, and nothing else. No `bedrock:*`, no `Resource: "*"`.
- The same role may call `textract:DetectDocumentText` and no other Textract action. If the Service Authorization Reference confirms that this action has no resource-level permissions, `Resource: "*"` is allowed for this one action only. Check before writing the policy.
- No role needs S3 write access to user documents, because user documents are not stored.

## Privacy

- Do not store uploaded documents beyond the request or session. No S3 bucket for uploads.
- Do not log document text, OCR output, extracted fields, images or personal data. Log counts, timings, model ID and error codes only.
- Turn off or avoid Bedrock model invocation logging that would capture prompts or outputs.
- Document text sent to Bedrock may be processed in any US Region the inference profile routes to. The App's privacy text and the README say so and list the Regions.

## Cost and limits

- Each call to Bedrock or Textract is made by a request the user started. No background jobs call either.
- Set an upper bound on document size, page count and image size before calling either service, and say so in the UI. Look up Textract's synchronous limits rather than assuming them.
- Handle throttling with a plain error message and a retry the user can trigger.

## Deployment

- Ask the user before any deploy, any change to IAM, or any change to a live Amplify app.
- Each app's Amplify build points at its own folder under `apps/`.
- The headline pay-range scan reads public job boards. It runs on demand from a script, not on a schedule, and its company list and run date are recorded.
