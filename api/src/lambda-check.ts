// The Check_API's Lambda entry (spec 09 R1). Bundled by api/build.mjs. It imports the 2 App_Configs, so the
// function holds the same packs and clause text the pages hold. It logs counts only (R1.5).
import { config as funeral } from "../../apps/funeral/src/config.ts";
import { config as payRange } from "../../apps/pay-range/src/config.ts";
import { localIsoDate } from "../../skeleton/browser/check-run.ts";
import { bodyText, handleCheck, type ApiApp } from "./check.ts";

const APPS: readonly ApiApp[] = [
  { name: "funeral", config: funeral },
  { name: "pay-range", config: payRange },
];

interface ProxyEvent {
  readonly body?: string | null;
  readonly isBase64Encoded?: boolean;
}

export async function handler(event: ProxyEvent) {
  const start = Date.now();
  const { response, log } = handleCheck(bodyText(event.body, event.isBase64Encoded), APPS, localIsoDate(new Date()));
  console.log(JSON.stringify({ ...log, ms: Date.now() - start }));
  return response;
}
