// Spec 09 R4: the OpenAPI file and the Key_Page agree with the code and the deployed address.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { config as funeral } from "../../apps/funeral/src/config.ts";
import { config as payRange } from "../../apps/pay-range/src/config.ts";
import { apiPageCsp, apiPageHtml } from "../page/api-page.ts";
import { PAGE_CSP } from "../../skeleton/browser/root-page.ts";
import { MAX_BODY_BYTES } from "../src/check.ts";
import { KEYS_PER_IP_PER_DAY, MAX_KEYS_IN_ALL } from "../src/keys.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const openapi = JSON.parse(read("../openapi.json"));
const endpoint = JSON.parse(read("../endpoint.json")) as { baseUrl: string };
const template = JSON.parse(read("../../infra/api/template.json"));

describe("API docs", () => {
  it("R4.4: the OpenAPI file is 3.1, names the deployed address and every pack id", () => {
    expect(openapi.openapi).toBe("3.1.0");
    expect(openapi.servers[0].url).toBe(endpoint.baseUrl);
    const packs = [...funeral.packs, ...payRange.packs].map(({ pack }) => pack.id).sort();
    expect([...openapi.paths["/v1/check"].post.requestBody.content["application/json"].schema.properties.pack.enum].sort()).toEqual(packs);
  });

  it("R4.4: the limits in the OpenAPI file are the limits in the code and the template", () => {
    const d = openapi.info.description as string;
    const plan = template.Resources.UsagePlan.Properties;
    expect(d).toContain(`each key ${plan.Quota.Limit} requests a day and ${plan.Throttle.RateLimit} request a second (burst ${plan.Throttle.BurstLimit})`);
    expect(d).toContain(`each client network ${KEYS_PER_IP_PER_DAY} keys a day; ${MAX_KEYS_IN_ALL} keys in all; a body of at most ${MAX_BODY_BYTES.toLocaleString("en-US")} bytes`);
  });

  it("R4.2: the Key_Page may connect to the API origin only, and the other pages to nothing", () => {
    const csp = apiPageCsp(endpoint.baseUrl);
    expect(csp).toContain(`connect-src ${new URL(endpoint.baseUrl).origin};`);
    expect(csp.match(/https:\/\//gu)).toHaveLength(1);
    expect(PAGE_CSP).toContain("connect-src 'none'");
  });

  it("R4.1, R4.3: the Key_Page has the button, says the apps make no request, and gives the disclaimer once", () => {
    const html = apiPageHtml({ baseUrl: endpoint.baseUrl, apps: ["funeral", "pay-range"], repo: "https://github.com/usv240/shall", sampleAnswer: "{}" });
    expect(html).toContain('id="get-key"');
    expect(html).toContain("The 2 apps on this site make no network request.");
    expect(html.split("This is information, not legal advice.")).toHaveLength(2);
  });
});
