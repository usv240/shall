// The Negative_Control (spec 08 R14). A seeded run of each App's own check on generated synthetic documents, which
// counts results that must never happen. Usage: npm run negative-control [-- --seed N --runs N]
// It writes docs/negative-control.json. Same seed, same counts. No network, no file but that one.
import { writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import fc from "fast-check";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const imp = (p) => import(pathToFileURL(join(ROOT, ...p.split("/"))).href);
const APPS = ["funeral", "pay-range"];

/** Rewords a statement by one word in its middle, so it is close to the law's words but not the same. */
export function reword(statement) {
  const words = statement.split(" ");
  const i = Math.floor(words.length / 2);
  words[i] = words[i] === "often" ? "sometimes" : "often";
  return words.join(" ");
}

/** Every text a person reads on the Results_Screen that is not quoted law or quoted evidence. */
function ownWords(screen) {
  const out = [screen.summary, screen.headline.text, screen.headline.sub ?? "", screen.rest ?? "", screen.disclaimer];
  if (screen.module !== null) out.push(screen.module.heading, screen.module.intro, screen.module.label, ...screen.module.lines.map((l) => l.text));
  for (const s of screen.sections) {
    if (s.error !== null) out.push(s.error);
    for (const c of s.cards) out.push(c.verdictLabel, c.reading, c.required, c.reason, ...c.reviewLines, c.care ?? "", ...c.evidence.filter((e) => e.kind === "absent").map((e) => e.description));
  }
  return out;
}

export async function negativeControl({ seed = 20261203, runs = 500 } = {}) {
  const { arbAppText } = await imp("skeleton/test/arbitraries-shell.ts");
  const { loadShell, runCheckRun } = await imp("skeleton/browser/check-run.ts");
  const { containsForbiddenWord } = await imp("skeleton/src/words.ts");
  const today = "2026-12-03";
  const counts = { documents: 0, reworded_documents: 0, packs: 0, cards: 0, possible_violations: 0, unsupported_possible_violations: 0, forbidden_words: 0, reworded_possible_violations: 0 };
  for (const name of APPS) {
    const { config } = await imp(`apps/${name}/src/config.ts`);
    const state = loadShell(config, today);
    counts.packs += config.packs.length;
    const descriptions = new Map(config.packs.flatMap((s) => s.pack.fields.map((f) => [f.id, f.description])));
    const statements = config.packs.flatMap((s) => Object.entries(s.plan.rules).filter(([, r]) => r.kind === "statement").map(([field, r]) => ({ field, forms: r.quoteForms })));
    const texts = fc.sample(arbAppText(config), { seed, numRuns: runs });
    for (const original of texts) {
      // Every statement the text holds word for word is reworded in a twin document.
      let twin = original;
      const changed = new Set();
      for (const s of statements) for (const f of s.forms) if (twin.includes(f)) { twin = twin.replaceAll(f, reword(f)); changed.add(descriptions.get(s.field)); }
      const docs = twin === original ? [[original, false]] : [[original, false], [twin, true]];
      for (const [text, reworded] of docs) {
        const outcome = runCheckRun(state, text);
        counts.documents++;
        if (reworded) counts.reworded_documents++;
        if (outcome.kind !== "results") continue;
        const screen = outcome.screen;
        for (const w of ownWords(screen)) if (containsForbiddenWord(w)) counts.forbidden_words++;
        for (const c of screen.sections.flatMap((s) => s.cards)) {
          counts.cards++;
          if (c.verdict !== "possible_violation") continue;
          counts.possible_violations++;
          const lawOk = c.clauses.some((k) => k.quotedText.trim() !== "" && k.citation.trim() !== "");
          const evidenceOk = c.evidence.length > 0 && c.evidence.every((e) => (e.kind === "passage" ? text.slice(e.start, e.end) === e.text && e.text !== "" : e.description.trim() !== ""));
          if (!lawOk || !evidenceOk) counts.unsupported_possible_violations++;
          // A possible violation that rests on the absence of a statement this twin only reworded.
          if (reworded && c.evidence.some((e) => e.kind === "absent" && changed.has(e.description))) counts.reworded_possible_violations++;
        }
      }
    }
  }
  return { seed, runs_per_app: runs, ...counts };
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (n, d) => {
    const i = process.argv.indexOf(`--${n}`);
    return i > 0 ? Number(process.argv[i + 1]) : d;
  };
  const result = await negativeControl({ seed: arg("seed", 20261203), runs: arg("runs", 500) });
  writeFileSync(join(ROOT, "docs", "negative-control.json"), JSON.stringify(result, null, 2) + "\n");
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}
