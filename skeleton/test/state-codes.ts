// The 51 values R11.5 accepts for `state`, read from the section "State codes" of
// .kiro/specs/02-intake-and-extraction/requirements.md (revision 10, D68). No test retypes the list.
//
// The section holds one fenced code block with the codes on one line, separated by single spaces.
// readStateCodes takes the text from "## State codes" to the next "\n## ", reads the one line inside
// the fence, and splits it on " ". It throws unless it finds exactly 51 codes and no code twice, so a
// changed or broken section stops every test that imports this file.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const REPO = fileURLToPath(new URL("../../", import.meta.url));
const REQUIREMENTS_PATH = `${REPO}.kiro/specs/02-intake-and-extraction/requirements.md`;

/** The state codes in the "State codes" section of a requirements text, in the order written. */
export function readStateCodes(requirements: string): readonly string[] {
  const start = requirements.indexOf("## State codes");
  if (start < 0) throw new Error('requirements.md has no "## State codes" section');
  const next = requirements.indexOf("\n## ", start);
  const section = requirements.slice(start, next < 0 ? undefined : next);
  const block = /```\r?\n(.+?)\r?\n```/.exec(section);
  if (block === null) throw new Error('the "State codes" section has no one-line fenced code block');
  const codes = block[1]!.split(" ");
  if (codes.length !== 51) throw new Error(`the "State codes" section lists ${codes.length} codes, not 51`);
  if (new Set(codes).size !== 51) throw new Error('the "State codes" section lists a code more than once');
  return codes;
}

/** The 51 state codes of R11.5: the 50 US Postal Service codes, then "DC". */
export const STATE_CODES: readonly string[] = readStateCodes(readFileSync(REQUIREMENTS_PATH, "utf8"));
