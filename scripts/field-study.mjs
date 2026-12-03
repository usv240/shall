// The field study runner (spec 08, "Field study"; method in docs/field-study.md).
//
//   node scripts/field-study.mjs pay-range [--frame .field-study/pay-boards.txt] [--seed 20261203] [--max 300] [--per 10]
//   node scripts/field-study.mjs funeral   [--frame .field-study/funeral-candidates.txt] [--seed 20261203] [--max 100]
//   node scripts/field-study.mjs clean
//
// It fetches public documents (one request per second at most, robots.txt first), runs each App's own
// extractor and rule pack on the text in headline scan mode, and writes counts only to
// docs/field-study/<app>.json. Raw downloads stay in .field-study/ (gitignored); "clean" deletes them.
// Nothing it writes into the repository names a business, a person, a URL or an address: the runner
// refuses to write a file that contains any identifier of the frame.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { drawSample, frameLines, greenhouseText, htmlToText, isWashington, leaks, leverLocation, leverText, MIN_GAP_MS, parseRobots, seeded, shuffle, tally, unsureKind, USER_AGENT } from "./field-study-lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TMP = join(ROOT, ".field-study");
const RAW = join(TMP, "raw");

const args = process.argv.slice(2);
const cmd = args[0];
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : dflt;
};

// ---- polite fetching -------------------------------------------------------------------------
let last = 0;
let requests = 0;
const robotsCache = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function rawGet(url, accept) {
  const wait = last + MIN_GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  last = Date.now();
  requests++;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 25000);
  try {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: accept }, signal: ctl.signal, redirect: "follow" });
    const buf = Buffer.from(await res.arrayBuffer());
    return { status: res.status, type: res.headers.get("content-type") ?? "", body: buf.subarray(0, 15 * 1024 * 1024), finalUrl: res.url };
  } catch (e) {
    return { status: 0, type: "", body: Buffer.alloc(0), error: String(e?.name ?? "error"), finalUrl: url };
  } finally {
    clearTimeout(timer);
  }
}

async function robotsFor(origin) {
  if (robotsCache.has(origin)) return robotsCache.get(origin);
  const r = await rawGet(`${origin}/robots.txt`, "text/plain");
  // No robots.txt (4xx) means no rules; a server error or no answer means do not crawl.
  const rules = r.status >= 200 && r.status < 300 ? parseRobots(r.body.toString("utf8")) : r.status >= 400 && r.status < 500 ? parseRobots("") : null;
  robotsCache.set(origin, rules);
  return rules;
}

/** GET a URL only when robots.txt allows it. Returns null, with the reason, when it does not. */
async function politeGet(url, accept) {
  const u = new URL(url);
  const rules = await robotsFor(u.origin);
  if (rules === null) return { skipped: "robots_unavailable" };
  if (!rules.allowed(u.pathname + u.search)) return { skipped: "robots_disallow" };
  if (rules.delay > 1) await sleep(rules.delay * 1000 - MIN_GAP_MS);
  return { res: await rawGet(url, accept) };
}

// ---- the Apps' own check ----------------------------------------------------------------------
async function loadApp(name) {
  const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
  const { config } = await imp(`apps/${name}/src/config.ts`);
  const { validatePack } = await imp("skeleton/src/validator.ts");
  const { runPack } = await imp("skeleton/src/engine.ts");
  const { extractFields } = await imp("skeleton/src/extract/extract.ts");
  const { indexText } = await imp("skeleton/src/extract/text-index.ts");
  const today = new Date().toISOString().slice(0, 10);
  const packs = config.packs.map((s) => {
    const v = validatePack(s.pack, today);
    if (!v.ok) throw new Error(`pack ${s.pack.id} did not validate`);
    return { pack: v.pack, plan: s.plan };
  });
  return {
    /** Each pack's extraction and report for one text, exactly as the page runs them, in headline scan mode. */
    check(text) {
      const doc = { origin: "pasted_text", text };
      const index = indexText(text);
      return packs.map(({ pack, plan }) => {
        const fields = extractFields(doc, pack, plan, index);
        const run = runPack(pack, doc, fields, { mode: "headline_scan" });
        return { packId: pack.id, fields, results: run.report?.results ?? run.results ?? [] };
      });
    },
  };
}

const verdictOf = (runs, packId, checkId) => runs.find((r) => r.packId === packId)?.results.find((c) => c.checkId === checkId)?.verdict ?? "missing";
const fieldOf = (runs, packId, fieldId) => runs.find((r) => r.packId === packId)?.fields[fieldId]?.status ?? "missing";
const VERDICTS = ["pass", "possible_violation", "needs_human_review", "not_applicable"];
const FIELD = ["found", "absent", "unsure"];

function writeResult(app, result, identifiers) {
  // An offline rerun reads the raw files of the last online run and only prints: the published counts come from the online run.
  if (args.includes("--offline")) return;
  const out = JSON.stringify(result, null, 2) + "\n";
  const bad = leaks(out, identifiers);
  if (bad.length > 0) throw new Error(`refusing to write: the result names ${bad.length} identifier(s) of the frame`);
  const path = join(ROOT, "docs", "field-study", `${app}.json`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, out);
  console.log(`wrote docs/field-study/${app}.json`);
}

// ---- pay range: Washington postings on public Greenhouse and Lever boards ---------------------
async function payRange() {
  const framePath = opt("frame", join(TMP, "pay-boards.txt"));
  const seed = Number(opt("seed", "20261203"));
  const max = Number(opt("max", "300"));
  const per = Number(opt("per", "10"));
  const frame = frameLines(readFileSync(framePath, "utf8")).map((l) => l.split(/\s+/)).filter((p) => p.length === 2);
  const app = await loadApp("pay-range");
  mkdirSync(RAW, { recursive: true });
  const boards = { listed: frame.length, answered: 0, no_answer: 0, robots_disallow: 0, with_washington_posting: 0 };
  const postings = [];
  const offline = args.includes("--offline");
  for (const [platform, id] of frame) {
    const rawPath = join(RAW, `${platform}-${id}.json`);
    let body;
    if (offline) {
      try { body = readFileSync(rawPath); } catch { boards.no_answer++; continue; }
    } else {
      const url = platform === "greenhouse" ? `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(id)}/jobs?content=true&pay_transparency=true` : `https://api.lever.co/v0/postings/${encodeURIComponent(id)}?mode=json`;
      const g = await politeGet(url, "application/json");
      if (g.skipped) { boards[g.skipped === "robots_disallow" ? "robots_disallow" : "no_answer"]++; continue; }
      if (g.res.status !== 200) { boards.no_answer++; continue; }
      body = g.res.body;
    }
    let data;
    try { data = JSON.parse(body.toString("utf8")); } catch { boards.no_answer++; continue; }
    boards.answered++;
    if (!offline) writeFileSync(rawPath, body);
    const jobs = platform === "greenhouse" ? (data.jobs ?? []) : Array.isArray(data) ? data : [];
    const wa = jobs.filter((j) => isWashington(platform === "greenhouse" ? j.location?.name : leverLocation(j)));
    if (wa.length > 0) boards.with_washington_posting++;
    for (const j of wa) postings.push({ board: `${platform}:${id}`, platform, text: platform === "greenhouse" ? greenhouseText(j) : leverText(j) });
  }
  const sample = drawSample(postings, (p) => p.board, per, max, seeded(seed));
  const pay = [], verdict = [], benefits = [], sizeShown = [], unsure = [];
  const byPlatform = { greenhouse: [], lever: [] };
  for (const p of sample) {
    const runs = app.check(p.text);
    const f = fieldOf(runs, "wa-rcw-49-58-110", "pay_range");
    pay.push(f);
    if (f === "unsure") unsure.push(unsureKind(p.text));
    byPlatform[p.platform].push(f);
    verdict.push(verdictOf(runs, "wa-rcw-49-58-110", "wa-pay-range"));
    benefits.push(verdictOf(runs, "wa-rcw-49-58-110", "wa-benefits"));
    sizeShown.push(fieldOf(runs, "wa-rcw-49-58-110", "employer_size") === "found" ? "shown" : "not_shown");
  }
  const result = {
    study: "pay-range",
    date: new Date().toISOString().slice(0, 10),
    law: "RCW 49.58.110(1)(a)(i)",
    seed, max_postings: max, max_per_employer: per,
    requests,
    boards,
    washington_postings_found: postings.length,
    employers_in_sample: new Set(sample.map((p) => p.board)).size,
    sample: sample.length,
    pay_range_field: tally(pay, FIELD),
    unsure_by_pattern: tally(unsure, ["more_than_one_range", "shorthand_amount", "one_range_other_form", "dollar_amount_no_range", "other"]),
    pay_range_field_by_platform: { greenhouse: tally(byPlatform.greenhouse, FIELD), lever: tally(byPlatform.lever, FIELD) },
    wa_pay_range_verdict: tally(verdict, VERDICTS),
    wa_benefits_verdict: tally(benefits, VERDICTS),
    employer_size_in_text: tally(sizeShown, ["shown", "not_shown"]),
  };
  writeResult("pay-range", result, frame.map(([, id]) => id));
  console.log(JSON.stringify(result, null, 2));
}

// ---- funeral: price lists California funeral homes post on their own websites -----------------
async function pdfText(buf) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, useSystemFonts: false, disableFontFace: true, verbosity: 0 });
  const doc = await task.promise;
  const pages = [];
  for (let i = 1; i <= Math.min(doc.numPages, 30); i++) {
    const tc = await (await doc.getPage(i)).getTextContent();
    pages.push(tc.items.map((it) => (it.str ?? "") + (it.hasEOL ? "\n" : " ")).join(""));
  }
  await task.destroy();
  return pages.join("\n");
}

async function funeral() {
  const framePath = opt("frame", join(TMP, "funeral-candidates.txt"));
  const seed = Number(opt("seed", "20261203"));
  const max = Number(opt("max", "100"));
  const frame = frameLines(readFileSync(framePath, "utf8")).map((l) => l.split("\t")[0]).filter((u) => /^https?:\/\//.test(u));
  const app = await loadApp("funeral");
  mkdirSync(RAW, { recursive: true });
  const sample = shuffle(frame, seeded(seed)).slice(0, max);
  const outcome = [], embalming = [], embVerdict = [], caption = [], kinds = [];
  let n = 0;
  const offline = args.includes("--offline");
  const indexPath = join(RAW, "funeral-index.json");
  const index = offline ? JSON.parse(readFileSync(indexPath, "utf8")) : [];
  for (const url of sample) {
    n++;
    let body, isPdf;
    if (offline) {
      const e = index[n - 1];
      if (e.skipped) { outcome.push(e.skipped); embalming.push("not_read"); continue; }
      body = readFileSync(join(RAW, e.file));
      isPdf = e.file.endsWith(".pdf");
    } else {
      const g = await politeGet(url, "application/pdf,text/html;q=0.9,*/*;q=0.5");
      const skipped = g.skipped ?? (g.res.status !== 200 || g.res.body.length === 0 ? "no_answer" : null);
      if (skipped !== null) { index.push({ skipped }); outcome.push(skipped); embalming.push("not_read"); continue; }
      body = g.res.body;
      isPdf = g.res.type.includes("pdf") || body.subarray(0, 5).toString("latin1") === "%PDF-";
      const file = `funeral-${String(n).padStart(3, "0")}.${isPdf ? "pdf" : "html"}`;
      writeFileSync(join(RAW, file), body);
      index.push({ file });
    }
    let text = "";
    try { text = isPdf ? await pdfText(body) : htmlToText(body.toString("utf8")); } catch { text = ""; }
    if (text.replace(/\s/g, "").length < 200) { outcome.push(isPdf ? "no_text_layer" : "no_text"); embalming.push("not_read"); continue; }
    kinds.push(isPdf ? "pdf" : "html");
    outcome.push("read");
    const runs = app.check(text.slice(0, 200000));
    embalming.push(fieldOf(runs, "ftc-funeral-rule", "embalming_statement"));
    embVerdict.push(verdictOf(runs, "ftc-funeral-rule", "embalming-statement"));
    caption.push(fieldOf(runs, "ftc-funeral-rule", "caption"));
  }
  if (!offline) writeFileSync(indexPath, JSON.stringify(index));
  const hosts = [...new Set(frame.map((u) => new URL(u).hostname.replace(/^www\./, "")))];
  const result = {
    study: "funeral",
    date: new Date().toISOString().slice(0, 10),
    law: "16 CFR 453.3(a)(2)(ii)",
    seed, max_documents: max,
    requests,
    candidates: frame.length,
    sample: sample.length,
    fetch_outcome: tally(outcome, ["read", "robots_disallow", "robots_unavailable", "no_answer", "no_text_layer", "no_text"]),
    read_by_kind: tally(kinds, ["pdf", "html"]),
    embalming_statement_field: tally(embalming, [...FIELD, "not_read"]),
    embalming_verdict_of_read: tally(embVerdict, VERDICTS),
    caption_field_of_read: tally(caption, FIELD),
  };
  writeResult("funeral", result, [...hosts, ...frame]);
  console.log(JSON.stringify(result, null, 2));
}

if (cmd === "pay-range") await payRange();
else if (cmd === "funeral") await funeral();
else if (cmd === "clean") { rmSync(TMP, { recursive: true, force: true }); console.log("deleted .field-study/"); }
else { console.error("Use: node scripts/field-study.mjs pay-range | funeral | clean"); process.exit(2); }
