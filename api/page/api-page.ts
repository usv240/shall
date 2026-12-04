// The Key_Page (spec 09 R4). It lives with the API, not in skeleton/browser/, because it names the Apps and is the one page that sends a request.: "Get an API key" and how to call the Check_API. Its words come from this file and its
// data from api/endpoint.json, read by the Site_Build. It is the only page whose Content-Security-Policy allows a
// connection, and only to the API's own origin (R4.2).
import { DISCLAIMER, FOOTER_TEXT, KIROWEEN_LINE, WORDMARK } from "../../skeleton/browser/shell-text.ts";
import { themeToggle } from "../../skeleton/browser/guide.ts";
import { info } from "../../skeleton/browser/info.ts";
import { el, toHtml, type ViewNode } from "../../skeleton/browser/view.ts";
import { ROOT_ICON } from "../../skeleton/browser/root-page.ts";

export interface ApiPageData {
  /** For example https://<id>.execute-api.us-east-1.amazonaws.com/prod */
  readonly baseUrl: string;
  /** The App names the Check_API accepts. */
  readonly apps: readonly string[];
  readonly repo: string;
  /** The real answer of the engine to EXAMPLE_TEXT, cut to the summary and the first card, as JSON. */
  readonly sampleAnswer: string;
}

/** The document of the curl example. */
export const EXAMPLE_TEXT = "General Price List\nThese prices are effective as of January 1, 2026.";

export const API_PAGE_TITLE = "Use Shall from your own code";
export const KEY_BUTTON = "Get an API key";
export const COPY_KEY = "Copy the key";
export const COPY_CURL = "Copy the example";

/** R4.2: the page's policy names the API's origin and nothing else outside the page. */
export function apiPageCsp(baseUrl: string): string {
  const origin = new URL(baseUrl).origin;
  return `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src ${origin}; form-action 'none'; base-uri 'none'; object-src 'none'`;
}

export function curlExample(baseUrl: string, key: string): string {
  return [
    `curl -s -X POST ${baseUrl}/v1/check \\`,
    `  -H "x-api-key: ${key}" \\`,
    `  -H "content-type: application/json" \\`,
    `  -d '${JSON.stringify({ app: "funeral", text: EXAMPLE_TEXT })}'`,
  ].join("\n");
}

const LIMITS = [
  "Each key: 100 requests a day and 1 request a second.",
  "Each network: 3 keys a day. This demo gives out 200 keys in all.",
  "Each request: a JSON body of at most 262,144 bytes.",
  "No account and no email. The key is shown once, so copy it.",
];

export function renderApiPage(d: ApiPageData): ViewNode {
  return el(
    "div",
    { class: "shell" },
    el(
      "header",
      { class: "band", "data-voice": "ui" },
      el(
        "div",
        { class: "frame" },
        el("div", { class: "band-top" }, el("a", { class: "wordmark", href: "../" }, WORDMARK), themeToggle()),
        el(
          "div",
          { class: "band-body" },
          el("h1", {}, API_PAGE_TITLE),
          el("p", { class: "root-lead" }, "Send a funeral price list or a job posting from your own code and get back the same cards the page shows, as JSON: each verdict, its reason, the evidence, and the clause quoted with its citation."),
          el("p", { class: "root-lead" }, "The 2 apps on this site make no network request. This page sends one request, when you press the button below. The API is a separate door. It runs the same check and stores no document text."),
        ),
      ),
    ),
    el(
      "main",
      { class: "root api-page api-columns" },
      el(
        "section",
        { class: "key-panel", "aria-labelledby": "key-heading" },
        el("h2", { id: "key-heading" }, KEY_BUTTON, info("API key", "A key is a long code you send in the x-api-key header. It lets the API count your requests. It is not tied to you: there is no account.")),
        el("p", { class: "buttons" }, el("button", { id: "get-key", class: "primary", type: "button", "data-endpoint": `${d.baseUrl}/v1/keys` }, KEY_BUTTON)),
        el("div", { id: "key-status", class: "key-status", role: "status", "aria-live": "polite" }),
        el(
          "div",
          { id: "key-result", class: "key-result", hidden: "" },
          el("p", { class: "key-label" }, "Your key. It is shown once."),
          el("pre", { class: "key-value" }, el("code", { id: "key-value" }, "")),
          el("p", { class: "buttons" }, el("button", { id: "copy-key", type: "button" }, COPY_KEY)),
          el("p", { class: "key-label" }, "Try it from a terminal:"),
          el("pre", { class: "curl" }, el("code", { id: "curl-example", "data-base": d.baseUrl }, "")),
          el("p", { class: "buttons" }, el("button", { id: "copy-curl", type: "button" }, COPY_CURL)),
        ),
        el("h3", {}, "Limits, as deployed"),
        el("ul", {}, ...LIMITS.map((l) => el("li", {}, l))),
      ),
      el(
        "section",
        { class: "api-docs", "aria-labelledby": "docs-heading" },
        el("h2", { id: "docs-heading" }, "The request and the answer"),
        el("p", {}, "POST ", el("code", {}, "/v1/check"), " with ", el("code", {}, '{"app", "pack", "text"}'), ". ", el("code", {}, "app"), ` is one of ${d.apps.join(" or ")}. `, el("code", {}, "pack"), " is optional and runs one rule pack. The answer has ", el("code", {}, "outcome.screen.summary"), " and one card per check, each with its verdict, reason, evidence and clauses."),
        el("pre", { class: "curl" }, el("code", {}, curlExample(d.baseUrl, "YOUR_KEY"))),
        el("p", { class: "key-label" }, "The answer to this example, cut to the summary and the first card:"),
        el("pre", { class: "curl answer", tabindex: "0", "aria-label": "The sample answer, as JSON" }, el("code", {}, d.sampleAnswer)),
        el("p", {}, "The full description is the OpenAPI 3.1 file ", el("a", { href: `${d.repo}/blob/main/api/openapi.json`, rel: "noreferrer" }, "api/openapi.json"), ", and the code is in ", el("a", { href: `${d.repo}/tree/main/api`, rel: "noreferrer" }, "api/"), "."),
      ),
      el("p", { class: "disclaimer" }, DISCLAIMER),
    ),
    el("footer", { class: "site-footer" }, el("div", { class: "frame" }, el("p", {}, FOOTER_TEXT), el("p", {}, KIROWEEN_LINE))),
  );
}

export function apiPageHtml(d: ApiPageData): string {
  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    `<link rel="icon" href="${ROOT_ICON}">`,
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<meta http-equiv="Content-Security-Policy" content="${apiPageCsp(d.baseUrl)}">`,
    '<meta name="referrer" content="no-referrer">',
    `<title>${toHtml(API_PAGE_TITLE)}: Shall</title>`,
    '<link rel="stylesheet" href="../app.css">',
    '<script src="../theme.js"></script>',
    '<script src="key.js" defer></script>',
    "</head>",
    `<body>${toHtml(renderApiPage(d))}</body>`,
    "</html>",
    "",
  ].join("\n");
}
