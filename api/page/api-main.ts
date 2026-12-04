// The Key_Page script (spec 09 R4.1). The one script on the site that sends a request: one POST to the Key_API
// when the person presses "Get an API key". It sends no document text and stores nothing.
import { bindInfo, bindTheme } from "../../skeleton/browser/help-dom.ts";

bindInfo(document);
bindTheme(document);

function curl(base: string, key: string): string {
  return [
    `curl -s -X POST ${base}/v1/check \\`,
    `  -H "x-api-key: ${key}" \\`,
    `  -H "content-type: application/json" \\`,
    `  -d '${JSON.stringify({ app: "funeral", text: "General Price List\nThese prices are effective as of January 1, 2026." })}'`,
  ].join("\n");
}

async function copy(text: string, status: HTMLElement, done: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = done;
  } catch {
    status.textContent = "We could not copy it. Select the text and copy it yourself.";
  }
}

const button = document.getElementById("get-key") as HTMLButtonElement | null;
const status = document.getElementById("key-status");
const result = document.getElementById("key-result");
const keyValue = document.getElementById("key-value");
const curlCode = document.getElementById("curl-example");

if (button !== null && status !== null && result !== null && keyValue !== null && curlCode !== null) {
  button.addEventListener("click", async () => {
    button.disabled = true;
    status.textContent = "Asking for a key...";
    try {
      const res = await fetch(button.dataset.endpoint ?? "", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      const body = (await res.json()) as { key?: string; error?: string };
      if (res.status === 201 && typeof body.key === "string") {
        keyValue.textContent = body.key;
        curlCode.textContent = curl(curlCode.dataset.base ?? "", body.key);
        result.hidden = false;
        status.textContent = "Your key is ready. Copy it now: this page shows it once.";
        return;
      }
      status.textContent = body.error ?? "We could not make a key just now. Try again in a minute.";
      button.disabled = false;
    } catch {
      status.textContent = "We could not reach the API. Check your connection and try again.";
      button.disabled = false;
    }
  });
  document.getElementById("copy-key")?.addEventListener("click", () => void copy(keyValue.textContent ?? "", status, "The key is copied."));
  document.getElementById("copy-curl")?.addEventListener("click", () => void copy(curlCode.textContent ?? "", status, "The example is copied."));
}
