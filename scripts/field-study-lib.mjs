// Pure helpers for the field study (spec 08, "Field study"). No network, no file access, no log.
// The runner, scripts/field-study.mjs, does the fetching; everything it decides goes through here,
// so the tests in scripts/test/field-study.test.ts can check it without the network.

/** The User-Agent the field study sends. It names the project and the page that explains the study. */
export const USER_AGENT = "ShallFieldStudy/1.0 (+https://github.com/usv240/shall/blob/main/docs/field-study.md)";
/** The robots.txt product token the study answers to, besides "*". */
export const ROBOTS_TOKEN = "shallfieldstudy";
/** The least time between 2 requests, to any host, in milliseconds (one request per second at most). */
export const MIN_GAP_MS = 1100;

/**
 * Reads a robots.txt and returns a test for paths, plus the crawl delay in seconds (0 when none).
 * The group for our token wins over "*". Within a group the longest matching rule wins, and Allow wins a tie.
 */
export function parseRobots(text, token = ROBOTS_TOKEN) {
  const groups = [];
  let current = null;
  let lastWasAgent = false;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (m === null) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === "user-agent") {
      if (!lastWasAgent || current === null) {
        current = { agents: [], rules: [], delay: 0 };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (current === null) continue;
    if (key === "allow" || key === "disallow") current.rules.push({ allow: key === "allow", path: value });
    if (key === "crawl-delay") {
      const n = Number(value);
      if (Number.isFinite(n) && n > 0) current.delay = n;
    }
  }
  const t = token.toLowerCase();
  const mine = groups.filter((g) => g.agents.some((a) => a !== "*" && t.includes(a)));
  const chosen = mine.length > 0 ? mine : groups.filter((g) => g.agents.includes("*"));
  const rules = chosen.flatMap((g) => g.rules).filter((r) => r.path !== "" || !r.allow);
  const delay = Math.max(0, ...chosen.map((g) => g.delay));
  const toRegex = (p) => new RegExp("^" + p.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*").replace(/\\\$$/, "$"));
  return {
    delay,
    allowed(path) {
      let best = null;
      for (const r of rules) {
        if (r.path === "") continue; // "Disallow:" with no path allows everything.
        if (!toRegex(r.path).test(path)) continue;
        if (best === null || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow)) best = r;
      }
      return best === null || best.allow;
    },
  };
}

const WA_CITIES = [
  "Seattle", "Bellevue", "Redmond", "Kirkland", "Tacoma", "Spokane", "Everett", "Bothell", "Olympia", "Renton", "Kent",
  "Bellingham", "Puyallup", "Issaquah", "Lynnwood", "Yakima", "Kennewick", "Richland", "Pasco", "Woodinville", "Tukwila",
  "Federal Way", "Lakewood", "Wenatchee", "Walla Walla", "Mount Vernon", "Burien", "Sammamish", "Mukilteo", "Lacey",
];

/** True when a posting's location line names a place in Washington State (not Washington, D.C.). */
export function isWashington(location) {
  const s = String(location ?? "");
  const noDc = s.replace(/Washington,?\s*D\.?\s*C\.?/gi, " ").replace(/\bDC\b/g, " ");
  if (/\bWA\b/.test(noDc)) return true;
  if (/\bWashington\b/i.test(noDc)) return true;
  return WA_CITIES.some((c) => new RegExp(`\\b${c}\\b`).test(noDc)) && !/\bVancouver,?\s*(BC|B\.C\.|British Columbia|Canada)\b/i.test(noDc);
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "\u2019", lsquo: "\u2018", rdquo: "\u201D", ldquo: "\u201C", ndash: "-", mdash: "-", hellip: "...", bull: "-", middot: "-" };

/** Decodes the HTML character references the job boards use. */
export function decodeEntities(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (all, e) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : all;
    }
    return ENTITIES[e.toLowerCase()] ?? all;
  });
}

/** The visible text of an HTML fragment or page, one block per line, as a person copying it would get it. */
export function htmlToText(html) {
  const s = String(html)
    .replace(/<(script|style|noscript|template|svg|head)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(p|div|li|ul|ol|h[1-6]|tr|table|section|article|header|footer|blockquote|dd|dt|dl)\b[^>]*>/gi, "\n")
    .replace(/<(td|th)\b[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, "");
  return decodeEntities(s)
    .split("\n")
    .map((l) => l.replace(/[ \t\u00A0]+/g, " ").trim())
    .filter((l, i, all) => l !== "" || (i > 0 && all[i - 1] !== ""))
    .join("\n")
    .trim();
}

const money = (cents, currency) => {
  const n = Math.round(Number(cents) / 100);
  const s = n.toLocaleString("en-US");
  return currency === "USD" || currency === undefined || currency === null ? `$${s}` : `${s} ${currency}`;
};

/** A Greenhouse job from the public board API, as the text a person would paste from its page. */
export function greenhouseText(job) {
  const lines = [String(job.title ?? ""), `Location: ${job.location?.name ?? ""}`, "", htmlToText(decodeEntities(job.content ?? ""))];
  for (const r of job.pay_input_ranges ?? []) {
    lines.push("", String(r.title ?? "Pay range"), `${money(r.min_cents, r.currency_type)} - ${money(r.max_cents, r.currency_type)} ${r.currency_type ?? ""}`.trim());
    if (r.blurb) lines.push(htmlToText(r.blurb));
  }
  return lines.join("\n").trim();
}

const INTERVAL = { "per-year-salary": "per year", "per-hour-wage": "per hour", "per-month-salary": "per month", "per-week-salary": "per week", "per-day-wage": "per day", "one-time": "" };

/** A Lever posting from the public postings API, as the text a person would paste from its page. */
export function leverText(p) {
  const loc = [p.categories?.location, ...(p.categories?.allLocations ?? [])].filter((x, i, a) => x && a.indexOf(x) === i).join("; ");
  const lines = [String(p.text ?? ""), `Location: ${loc}`, "", String(p.descriptionPlain ?? "")];
  for (const l of p.lists ?? []) lines.push("", String(l.text ?? ""), htmlToText(l.content ?? ""));
  if (p.additionalPlain) lines.push("", String(p.additionalPlain));
  const r = p.salaryRange;
  if (r && Number.isFinite(r.min) && Number.isFinite(r.max)) {
    lines.push("", `Pay range: ${money(r.min * 100, r.currency)} - ${money(r.max * 100, r.currency)} ${INTERVAL[r.interval] ?? ""}`.trim());
  }
  if (p.salaryDescriptionPlain) lines.push(String(p.salaryDescriptionPlain));
  return lines.join("\n").trim();
}

/** The locations of a Lever posting, joined, for the Washington filter. */
export const leverLocation = (p) => [p.categories?.location, ...(p.categories?.allLocations ?? [])].filter(Boolean).join("; ");

/** A small seeded random number generator (mulberry32), so a rerun with the same seed draws the same sample. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A seeded shuffle that returns a new array. */
export function shuffle(items, rand) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** At most `perGroup` items of each group, then at most `total` items, both drawn with the seeded generator. */
export function drawSample(items, groupOf, perGroup, total, rand) {
  const byGroup = new Map();
  for (const it of items) {
    const g = groupOf(it);
    if (!byGroup.has(g)) byGroup.set(g, []);
    byGroup.get(g).push(it);
  }
  const capped = [...byGroup.keys()].sort().flatMap((g) => shuffle(byGroup.get(g), rand).slice(0, perGroup));
  return shuffle(capped, rand).slice(0, total);
}

/** Counts each value of a list into a plain object with sorted keys, and adds "total". */
export function tally(values, keys) {
  const out = Object.fromEntries(keys.map((k) => [k, 0]));
  for (const v of values) out[v] = (out[v] ?? 0) + 1;
  out.total = values.length;
  return out;
}

/** A share in whole percent, rounded half up, with its count: "41 of 120 (34%)". */
export function share(n, total) {
  if (total === 0) return "0 of 0";
  return `${n} of ${total} (${Math.round((n * 100) / total)}%)`;
}

const RANGE = /(?:\$|USD\s?)\s?\d[\d,]*(?:\.\d+)?\s?[kK]?\s*(?:-|\u2013|\u2014|to)\s*(?:\$|USD\s?)?\s?\d[\d,]*(?:\.\d+)?\s?[kK]?/g;

/** How many dollar ranges a text shows, by a plain pattern (used only to describe "needs a look" postings). */
export function rangeCount(text) {
  return (String(text).match(RANGE) ?? []).length;
}

/** Why a posting's pay field was unsure, by plain patterns, for the study's breakdown. */
export function unsureKind(text) {
  const n = rangeCount(text);
  if (n >= 2) return "more_than_one_range";
  if (/\$\s?\d[\d,.]*\s?[kK]\b/.test(text)) return "shorthand_amount";
  if (n === 1) return "one_range_other_form";
  if (/\$\s?\d/.test(text)) return "dollar_amount_no_range";
  return "other";
}

/** The identifiers in a frame file: lines that are not empty and do not start with "#". */
export function frameLines(text) {
  return String(text).split(/\r?\n/).map((l) => l.trim()).filter((l) => l !== "" && !l.startsWith("#"));
}

/**
 * The privacy check run on every file the study writes into the repository: none of the frame's
 * identifiers, hosts or URLs may appear in it. Returns the ones that do, so the runner can refuse.
 */
export function leaks(output, identifiers) {
  const low = String(output).toLowerCase();
  return identifiers.filter((id) => id.length >= 4 && low.includes(id.toLowerCase()));
}
