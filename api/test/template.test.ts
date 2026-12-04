// Spec 09 R2.2, R2.5, R3: the guards in infra/api/template.json, read as JSON. No AWS call.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type Res = { Type: string; Properties: Record<string, any> };
const t = JSON.parse(readFileSync(new URL("../../infra/api/template.json", import.meta.url), "utf8")) as { Resources: Record<string, Res> };
const of = (type: string) => Object.entries(t.Resources).filter(([, r]) => r.Type === type);

describe("API template", () => {
  it("R3.2: each function has reserved concurrency 2 and its own log group with 1-day retention", () => {
    const fns = of("AWS::Lambda::Function");
    expect(fns).toHaveLength(2);
    for (const [, f] of fns) {
      expect(f.Properties.ReservedConcurrentExecutions).toBe(2);
      const group = t.Resources[f.Properties.LoggingConfig.LogGroup.Ref]!;
      expect(group.Properties.RetentionInDays).toBe(1);
    }
  });

  it("R3.1: no IAM statement allows a wildcard action or Resource \"*\"", () => {
    const docs = [...of("AWS::IAM::Role").flatMap(([, r]) => r.Properties.Policies), ...of("AWS::IAM::RolePolicy").map(([, r]) => r.Properties)];
    expect(docs.length).toBe(3);
    {
      for (const p of docs) {
        for (const s of p.PolicyDocument.Statement) {
          expect(JSON.stringify(s.Resource)).not.toBe('"*"');
          for (const a of [s.Action].flat()) expect(a).not.toMatch(/\*/u);
        }
      }
    }
  });

  it("R3.1: the Key_API role may only update the one table and POST to the key paths", () => {
    const stmts = [...t.Resources.KeysRole!.Properties.Policies[0].PolicyDocument.Statement, ...t.Resources.KeysMakeKeysPolicy!.Properties.PolicyDocument.Statement];
    expect(t.Resources.KeysMakeKeysPolicy!.Properties.RoleName).toEqual({ Ref: "KeysRole" });
    expect(stmts.map((s: { Action: string[] }) => s.Action).flat().sort()).toEqual(["apigateway:POST", "dynamodb:UpdateItem", "logs:CreateLogStream", "logs:PutLogEvents"]);
    const paths = JSON.stringify(stmts.find((s: { Sid: string }) => s.Sid === "MakeKeysInThisPlan").Resource);
    expect(paths).toContain("::/apikeys");
    expect(paths).toContain("::/usageplans/${UsagePlan}/keys");
  });

  it("R2.2: the usage plan allows 100 requests a day and 1 a second with a burst of 1", () => {
    const plan = t.Resources.UsagePlan!.Properties;
    expect(plan.Quota).toEqual({ Limit: 100, Period: "DAY" });
    expect(plan.Throttle).toEqual({ RateLimit: 1, BurstLimit: 1 });
  });

  it("R1, R3.2: /v1/check needs a key, POST /v1/keys has a stage throttle, and the stage logs no data", () => {
    expect(t.Resources.CheckPost!.Properties.ApiKeyRequired).toBe(true);
    const settings = t.Resources.Stage!.Properties.MethodSettings as { ResourcePath: string; HttpMethod: string; ThrottlingRateLimit: number; LoggingLevel: string; DataTraceEnabled: boolean }[];
    expect(settings.find((s) => s.ResourcePath === "/~1v1~1keys" && s.HttpMethod === "POST")?.ThrottlingRateLimit).toBe(1);
    for (const s of settings) {
      expect(s.LoggingLevel).toBe("OFF");
      expect(s.DataTraceEnabled).toBe(false);
    }
  });

  it("R2.5: the CORS answer names https://usv240.github.io only", () => {
    const params = t.Resources.KeysOptions!.Properties.Integration.IntegrationResponses[0].ResponseParameters;
    expect(params["method.response.header.Access-Control-Allow-Origin"]).toBe("'https://usv240.github.io'");
  });

  it("R2.3: the Key_Count table is on demand with a TTL on expires", () => {
    const table = t.Resources.KeyCountTable!.Properties;
    expect(table.BillingMode).toBe("PAY_PER_REQUEST");
    expect(table.TimeToLiveSpecification).toEqual({ AttributeName: "expires", Enabled: true });
  });
});
