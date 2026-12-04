// Spec 09: the one live test of the deployed API. Opt-in: it runs only with SHALL_LIVE_TESTS=1 and AWS credentials
// that may call apigateway:GET and apigateway:PATCH on API keys. It creates one key, checks the funeral sample with
// it, then turns the key off and shows the API refuses it. Deleting the key is left to the owner (docs/kiro-feedback.md).
import { readFileSync } from "node:fs";
import { APIGatewayClient, GetApiKeysCommand, UpdateApiKeyCommand } from "@aws-sdk/client-api-gateway";
import { describe, expect, it } from "vitest";
import { sampleDocument } from "../../apps/funeral/src/sample.ts";

const { baseUrl } = JSON.parse(readFileSync(new URL("../endpoint.json", import.meta.url), "utf8")) as { baseUrl: string };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("live API", () => {
  it("live: one key is created, checks the funeral sample, then is turned off and refused", async () => {
    const made = await fetch(`${baseUrl}/v1/keys`, { method: "POST" });
    expect(made.status).toBe(201);
    const { key } = (await made.json()) as { key: string };
    let check: Response | undefined;
    // A new key took more than 60 s to reach the usage plan in the first run on Dec 4, 2026, so this waits up to 3 minutes.
    for (let i = 0; i < 36; i++) {
      check = await fetch(`${baseUrl}/v1/check`, { method: "POST", headers: { "content-type": "application/json", "x-api-key": key }, body: JSON.stringify({ app: "funeral", text: sampleDocument }) });
      if (check.status === 200) break;
      await wait(5000);
    }
    expect(check?.status).toBe(200);
    const body = (await check!.json()) as { outcome: { screen: { summary: string } } };
    expect(body.outcome.screen.summary).toBe("1 possible violation, 3 pass");
    const gateway = new APIGatewayClient({ region: "us-east-1" });
    const listed = await gateway.send(new GetApiKeysCommand({ includeValues: true, nameQuery: "shall-", limit: 500 }));
    const id = listed.items?.find((k) => k.value === key)?.id;
    expect(id).toBeDefined();
    await gateway.send(new UpdateApiKeyCommand({ apiKey: id!, patchOperations: [{ op: "replace", path: "/enabled", value: "false" }] }));
    let refused = 0;
    for (let i = 0; i < 36 && refused !== 403; i++) {
      await wait(5000);
      refused = (await fetch(`${baseUrl}/v1/check`, { method: "POST", headers: { "content-type": "application/json", "x-api-key": key }, body: "{}" })).status;
    }
    expect(refused).toBe(403);
  }, 480_000);
});
