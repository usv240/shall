// The Key_API's Lambda entry (spec 09 R2). The 2 ports are DynamoDB (the Key_Counts) and API Gateway (the keys).
// api/build.mjs bundles the AWS SDK v3 clients into the function.
import { randomUUID } from "node:crypto";
import { APIGatewayClient, CreateApiKeyCommand, CreateUsagePlanKeyCommand } from "@aws-sdk/client-api-gateway";
import { ConditionalCheckFailedException, DynamoDBClient, UpdateItemCommand } from "@aws-sdk/client-dynamodb";
import { handleKeys, type KeyCounts, type KeyMaker } from "./keys.ts";

const TABLE = process.env.KEY_COUNT_TABLE ?? "";
const USAGE_PLAN = process.env.USAGE_PLAN_ID ?? "";
const dynamo = new DynamoDBClient({});
const gateway = new APIGatewayClient({});

const counts: KeyCounts = {
  async increment(id, limit, expiresAt) {
    try {
      await dynamo.send(
        new UpdateItemCommand({
          TableName: TABLE,
          Key: { id: { S: id } },
          UpdateExpression: expiresAt === null ? "ADD c :one" : "ADD c :one SET expires = :exp",
          ConditionExpression: "attribute_not_exists(c) OR c < :limit",
          ExpressionAttributeValues: { ":one": { N: "1" }, ":limit": { N: String(limit) }, ...(expiresAt === null ? {} : { ":exp": { N: String(expiresAt) } }) },
        }),
      );
      return true;
    } catch (e) {
      if (e instanceof ConditionalCheckFailedException) return false;
      throw e;
    }
  },
  async decrement(id) {
    await dynamo.send(new UpdateItemCommand({ TableName: TABLE, Key: { id: { S: id } }, UpdateExpression: "ADD c :minus", ExpressionAttributeValues: { ":minus": { N: "-1" } } }));
  },
};

const maker: KeyMaker = {
  async create() {
    const key = await gateway.send(new CreateApiKeyCommand({ name: `shall-${randomUUID()}`, enabled: true }));
    if (key.id === undefined || key.value === undefined) throw new Error("no key");
    await gateway.send(new CreateUsagePlanKeyCommand({ usagePlanId: USAGE_PLAN, keyId: key.id, keyType: "API_KEY" }));
    return key.value;
  },
};

interface ProxyEvent {
  readonly httpMethod?: string;
  readonly headers?: Record<string, string | undefined> | null;
  readonly requestContext?: { readonly identity?: { readonly sourceIp?: string } };
}

export async function handler(event: ProxyEvent) {
  const start = Date.now();
  const headers = Object.fromEntries(Object.entries(event.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]));
  const { response, log } = await handleKeys({ method: event.httpMethod ?? "", ip: event.requestContext?.identity?.sourceIp ?? "unknown", origin: headers.origin, now: new Date() }, counts, maker);
  console.log(JSON.stringify({ ...log, ms: Date.now() - start }));
  return response;
}
