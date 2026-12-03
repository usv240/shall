# Run record: clause-auditor with its Stop hook

Spec 07 task 3.3, Dec 3, 2026. The agent is read only. When it stopped, its Stop hook ran node scripts/clause-check.mjs through the Hook_Log wrapper (docs/agent-runs/hook-runs.tsv, 16:55:53Z, exit 0). Prompt: run the 3 checks, and also audit the New York Pack_Spec and pack, skeleton/mcp/tools.ts and the power's steering. A first run started at about 16:47Z was stopped by hand after a few seconds, before it read anything, because the New York pack was still being written; it left no hook line.

- Command: `kiro-cli chat --agent clause-auditor --v3 --no-interactive --trust-workspace --output-format stream-json <prompt>`
- Engine: v3; session sess_fb36beb6-0c44-49a5-b3d8-5ea9274f2ee1; status success, stop reason end_turn
- Turn time: 137 s; usage: 5.04 credits
- Tool calls: 62. Inputs are cut at 400 and outputs at 900 characters. An en or em dash in a tool output is written [EN DASH] or [EM DASH]. The raw JSON Lines were not kept.

## Tool calls

### 1. Read File (completed)

Input:

```
{"path":".kiro/specs/04-funeral-pack/requirements.md","offset":null,"limit":null}
```

Output:

```
<file name=".kiro/specs/04-funeral-pack/requirements.md" language="markdown" >
<content>
# Requirements: FTC Funeral Rule pack, general price list

Approved Dec 1, 2026 by the user.

## Introduction

This Pack_Spec is the rule pack for the funeral App (spec 03, Requirement 14). It checks 4 statements that 16 CFR Part 453 requires on a funeral home's general price list. Each requirement quotes its clause word for word from `docs/sources/16-cfr-453_2026-11-15.txt`, retrieved 2026-11-15. The pack module is `apps/funeral/packs/ftc-funeral-rule/index.ts` and its Extraction_Plan is `extraction-plan.ts` beside it. The checks are deterministic: a statement is found only when its exact words are in the pasted text.

## Requirements

### Requirement 1: The "general price list" caption

**User Story:** As a person given a price list by a funeral home, I want to see whether it calls itself a general [cut, 8315 characters in all]
```

### 2. Read File (completed)

Input:

```
{"path":".kiro/specs/05-pay-range-ca-pack/requirements.md","offset":null,"limit":null}
```

Output:

```
<file name=".kiro/specs/05-pay-range-ca-pack/requirements.md" language="markdown" >
<content>
# Requirements: California pay scale in job postings pack

Approved Dec 1, 2026 by the user.

## Introduction

This Pack_Spec is the California rule pack of the pay-range App (spec 03, Requirement 15). It is promoted from the test-only pack in `skeleton/test/fixtures/packs/ca-432-3-test/`, which stays unchanged. Law text comes from `docs/sources/ca-lab-432.3_2026-11-15.txt` and agency guidance from `docs/sources/guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt`, both retrieved 2026-11-15. The pack module is `apps/pay-range/packs/ca-lab-432-3/index.ts`. The checks read only the pasted text. No scope question is asked in this version, so a headcount or location the text does not state gives Needs_Human_Review.

## Requirements

### Requirement 1: Pay scale in a job posting

**Use [cut, 4012 characters in all]
```

### 3. Read File (completed)

Input:

```
{"path":".kiro/specs/05-pay-range-wa-pack/requirements.md","offset":null,"limit":null}
```

Output:

```
<file name=".kiro/specs/05-pay-range-wa-pack/requirements.md" language="markdown" >
<content>
# Requirements: Washington wage or salary range in job postings pack

Approved Dec 1, 2026 by the user.

## Introduction

This Pack_Spec is the Washington rule pack of the pay-range App (spec 03, Requirement 16). Law text comes from `docs/sources/wa-rcw-49.58.110_2026-11-15.txt`, retrieved 2026-11-15. The pack module is `apps/pay-range/packs/wa-rcw-49-58-110/index.ts`. The pack has no guidance clause. No scope question is asked in this version.

## Requirements

### Requirement 1: Wage scale or salary range

**User Story:** As a job seeker, I want to know whether a Washington posting states its wage scale or salary range, so that I can ask for it.

> The employer must disclose in each posting for each job opening: (i) The wage scale or salary range, except where the employer is offering only a f [cut, 3706 characters in all]
```

### 4. Read File (completed)

Input:

```
{"path":".kiro/specs/05-pay-range-ny-pack/requirements.md","offset":null,"limit":null}
```

Output:

```
<file name=".kiro/specs/05-pay-range-ny-pack/requirements.md" language="markdown" >
<content>
# Requirements: New York compensation disclosure in job advertisements pack

Approved in advance Dec 3, 2026 by the user, with spec 07-full-kiro-toolbox.

## Introduction

This Pack_Spec is the New York rule pack of the pay-range App. Law text comes from `docs/sources/ny-lab-194-b_2026-11-15.txt`, retrieved 2026-11-15, which is the New York State Senate page for N.Y. Lab. Law 194-b and not the certified edition. The pack module is `apps/pay-range/packs/ny-lab-194-b/index.ts`. The pack has no guidance clause. No scope question is asked in this version.

The pack has one Check, `ny-compensation`. It reads the pay range, the employer size and the work location. It never proposes Not_Applicable. The text alone cannot settle 2 cases, so the Check proposes Needs_Human_Review for them:

- The law also  [cut, 4474 characters in all]
```

### 5. Read File (completed)

Input:

```
{"path":"apps/funeral/packs/ftc-funeral-rule/index.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/funeral/packs/ftc-funeral-rule/index.ts" language="typescript" >
<content>
// The FTC Funeral Rule pack: 4 required statements of a general price list (16 CFR Part 453).
// Spec: .kiro/specs/04-funeral-pack/requirements.md. Each Quoted_Text is a whole line of
// docs/sources/16-cfr-453_2026-11-15.txt (the caption line without its last "; and"), with every
// non-ASCII character written as an escape. The Quote_Forms in extraction-plan.ts are cut from
// these same constants, so the law text is typed once.
import type { CheckDecl, CheckId, CheckInput, CheckProposal, Clause, ClauseId, FieldDecl, FieldId, IsoDate, RemedyId, RulePack } from "../../../../skeleton/src/types.ts";

const RETRIEVED = "2026-11-15" as IsoDate;
const SOURCE = "docs/sources/16-cfr-453_2026-11-15.txt";
const SOURCE_URL = "https://www.ecfr.gov/api/versioner/v1/full/2026-11-12/title-16.xml?part=453";

ex [cut, 10328 characters in all]
```

### 6. Read File (completed)

Input:

```
{"path":"apps/pay-range/packs/ca-lab-432-3/index.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/pay-range/packs/ca-lab-432-3/index.ts" language="typescript" >
<content>
// California pay scale in job postings (Cal. Lab. Code 432.3), promoted from spec 01's test-only pack.
// The 4 Clauses are copies of that pack's, with the same IDs,
// Citations, Quoted_Text, paths and source URLs. Spec: .kiro/specs/05-pay-range-ca-pack/requirements.md.
import type { CheckDecl, CheckId, CheckInput, CheckProposal, Clause, ClauseId, FieldDecl, FieldId, IsoDate, RemedyId, RulePack } from "../../../../skeleton/src/types.ts";
import { LOCATION, LOCATION_TERMS, scopeRows, SIZE, SIZE_TERMS } from "../scope.ts";

const RETRIEVED = "2026-11-15" as IsoDate;
const LAW = "docs/sources/ca-lab-432.3_2026-11-15.txt";
const FAQ = "docs/sources/guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt";
const LAW_URL = "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?l [cut, 5102 characters in all]
```

### 7. Read File (completed)

Input:

```
{"path":"apps/pay-range/packs/wa-rcw-49-58-110/index.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/pay-range/packs/wa-rcw-49-58-110/index.ts" language="typescript" >
<content>
// Washington wage or salary range in job postings (RCW 49.58.110). Each Quoted_Text is taken from
// docs/sources/wa-rcw-49.58.110_2026-11-15.txt, lines 13 and 23. Spec: .kiro/specs/05-pay-range-wa-pack/requirements.md.
import type { CheckDecl, CheckId, CheckInput, CheckProposal, Clause, ClauseId, FieldDecl, FieldId, IsoDate, RemedyId, RulePack } from "../../../../skeleton/src/types.ts";
import { LOCATION, LOCATION_TERMS, scopeRows, SIZE, SIZE_TERMS } from "../scope.ts";

const RETRIEVED = "2026-11-15" as IsoDate;
const SOURCE = "docs/sources/wa-rcw-49.58.110_2026-11-15.txt";
const SOURCE_URL = "https://app.leg.wa.gov/RCW/default.aspx?cite=49.58.110";

export const A_I = "wa-rcw-49.58.110-1-a-i" as ClauseId;
export const A_II = "wa-rcw-49.58.110-1-a-ii" as ClauseId;
export const SCOPE = "wa-rcw [cut, 5362 characters in all]
```

### 8. Read File (completed)

Input:

```
{"path":"apps/pay-range/packs/ny-lab-194-b/index.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/pay-range/packs/ny-lab-194-b/index.ts" language="typescript" >
<content>
// New York compensation disclosure in job advertisements (N.Y. Lab. Law 194-b). Each Quoted_Text is taken from
// docs/sources/ny-lab-194-b_2026-11-15.txt. Spec: .kiro/specs/05-pay-range-ny-pack/requirements.md.
// The scope rows are written here and not taken from scope.ts, because the law reaches further than the text can show:
// this Check never proposes not applicable.
import type { CheckDecl, CheckId, CheckInput, CheckProposal, Clause, ClauseId, FieldDecl, FieldId, IsoDate, RemedyId, RulePack } from "../../../../skeleton/src/types.ts";
import { LOCATION, LOCATION_TERMS, SIZE, SIZE_TERMS, UNKNOWN_SCOPE } from "../scope.ts";

const RETRIEVED = "2026-11-15" as IsoDate;
const SOURCE = "docs/sources/ny-lab-194-b_2026-11-15.txt";
const SOURCE_URL = "https://www.nysenate.gov/legislation/laws/LAB/194 [cut, 5162 characters in all]
```

### 9. Read File (completed)

Input:

```
{"path":"docs/sources.md","offset":null,"limit":null}
```

Output:

```
<file name="docs/sources.md" language="markdown" >
<content>
# Sources

Every rule text in this repo comes from the source below, fetched on the stated date. None of it was written from memory. Each `.txt` file in `docs/sources/` starts with a header that gives its URL, retrieval date, method and any changes made to whitespace. Guidance files also start with `Kind: GUIDANCE`.

All retrievals: November 15, 2026.

## Kinds

- **law**: a statute, an adopted regulation, or an enacted local law. A Clause of kind law may support any Verdict. Adopted regulations have `Kind: REGULATION` in their header.
- **guidance**: agency FAQs, fact sheets, policies and proposed rules. Guidance may be quoted as a reason for Needs_Human_Review. It never supports Possible_Violation. File names start with `guidance-`, and only guidance file names do.

## Scope of this version

| Jurisdiction | Status | Reason | [cut, 13126 characters in all]
```

### 10. Read File (completed)

Input:

```
{"path":"docs/sources/16-cfr-453_2026-11-15.txt","offset":null,"limit":null}
```

Output:

```
<file name="docs/sources/16-cfr-453_2026-11-15.txt" language="plaintext" >
<content>
Title: 16 CFR Part 453, Funeral Industry Practices
Source URL: https://www.ecfr.gov/api/versioner/v1/full/2026-11-12/title-16.xml?part=453
Retrieved: 2026-11-15
Method: curl with Accept-Encoding: gzip, deflate. eCFR reported Title 16 up to date as of 2026-11-12, so that is the point-in-time date requested.
Raw file: 16-cfr-453_2026-11-15.xml (sha256 87b8a00150c0b96a0a54d0e30962c6056b88c536464843f18cec7a4d0f6490e3)
Notes: Text below is the character data of the HEAD, P, HED, PSPACE, FP and CITA elements of the raw XML, in document order. No words were changed. The raw XML is the authoritative copy.
------------------------------------------------------------------------

PART 453[EM DASH]FUNERAL INDUSTRY PRACTICES

Authority:

15 U.S.C. 57a(a); 15 U.S.C. 46(g); 5 U.S.C. 552.

Source:

59 FR 1611,  [cut, 28658 characters in all]
```

### 11. Read File (completed)

Input:

```
{"path":"docs/sources/ca-lab-432.3_2026-11-15.txt","offset":null,"limit":null}
```

Output:

```
<file name="docs/sources/ca-lab-432.3_2026-11-15.txt" language="plaintext" >
<content>
Title: California Labor Code section 432.3
Source URL: https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=LAB&sectionNum=432.3
Retrieved: 2026-11-15
Method: The site returned HTTP 403 to curl and to PowerShell Invoke-WebRequest. The text was retrieved with the Kiro web_fetch tool, which returns the page as extracted text, and copied here. No raw HTML was saved.
Notes: Official California Legislative Information site. The page runs subdivisions together on one line. Line breaks and tab runs that the page's HTML placed inside sentences were replaced by single spaces. No words were changed. The page states: Amended by Stats. 2025, Ch. 468, Sec. 1 (SB 642), effective January 1, 2026.
------------------------------------------------------------------------

California Code, LAB 432. [cut, 5814 characters in all]
```

### 12. Read File (completed)

Input:

```
{"path":"docs/sources/wa-rcw-49.58.110_2026-11-15.txt","offset":null,"limit":null}
```

Output:

```
<file name="docs/sources/wa-rcw-49.58.110_2026-11-15.txt" language="plaintext" >
<content>
Title: RCW 49.58.110, Disclosure of wage or salary range by employer
Source URL: https://app.leg.wa.gov/RCW/default.aspx?cite=49.58.110
Retrieved: 2026-11-15
Method: curl with Accept-Encoding: gzip, deflate; text taken from the section body of the saved HTML (tags removed, whitespace collapsed).
Raw file: wa-rcw-49.58.110_2026-11-15.html (sha256 5bde8eda715f2d72ff9ba8e682e71ba4aec0cd64ef8f6faca9c098721e7eb864)
Notes: Official RCW as published by the Washington State Legislature. Text includes the section's history line and Notes, and ends before the site footer.
------------------------------------------------------------------------

Disclosure of wage or salary range by employer[EM DASH]When required[EM DASH]Violations[EM DASH]Remedies.

(1) Required disclosures in postings.

(a) The employer must disclose i [cut, 6968 characters in all]
```

### 13. Read File (completed)

Input:

```
{"path":"docs/sources/ny-lab-194-b_2026-11-15.txt","offset":null,"limit":null}
```

Output:

```
<file name="docs/sources/ny-lab-194-b_2026-11-15.txt" language="plaintext" >
<content>
Title: New York Labor Law section 194-b, Mandatory disclosure of compensation or range of compensation
Source URL: https://www.nysenate.gov/legislation/laws/LAB/194-B
Retrieved: 2026-11-15
Method: curl received only a JavaScript shell page, and the Open Legislation API (legislation.nysenate.gov/api/3) returned HTTP 401 without a key. The text was retrieved with the Kiro web_fetch tool, which returns the rendered page as text, and copied here. No raw HTML was saved.
Notes: New York State Senate Open Legislation, which is not the certified official edition of the Consolidated Laws. The page states "Viewing most recent revision (from 2023-09-22)". Markdown escapes and trailing line-break markers from the fetch tool were removed. Line breaks are the page's own. No words were changed.
---------------------- [cut, 4327 characters in all]
```

### 14. Read File (completed)

Input:

```
{"path":"docs/sources/guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt","offset":null,"limit":null}
```

Output:

```
<file name="docs/sources/guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt" language="plaintext" >
<content>
Kind: GUIDANCE. Not law. May be quoted as a reason for Needs_Human_Review. Never supports Possible_Violation.
Title: California Labor Commissioner's Office, California Equal Pay Act and Pay Transparency Law FAQ
Source URL: https://www.dir.ca.gov/dlse/california_equal_pay_act.htm
Retrieved: 2026-11-15
Method: curl with Accept-Encoding: gzip, deflate; text taken from the saved HTML (tags removed, whitespace collapsed).
Raw file: guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.html (sha256 c2d564baa83379a631880c82d88ddefd37c388b345ac2c28dbd10bc16c56f142)
Notes: Agency FAQ. The page is dated August 24, 2026.
------------------------------------------------------------------------

California Equal Pay Act and Pay Transparency Law (Labor Code sections 43 [cut, 26138 characters in all]
```

### 15. Read File (completed)

Input:

```
{"path":"README.md","offset":null,"limit":null}
```

Output:

```
<file name="README.md" language="markdown" >
<content>
# Shall

Shall lets a person hold a document a business gave them up against a consumer law. It shows each clause the document may not meet, quotes the law word for word, and shows the exact words in the document that the result rests on.

This version, shipped for Dec 4, 2026, checks text you paste into a page in your browser. Nothing you paste leaves the page, and nothing is saved.

This is information, not legal advice.

## Judges: try it

There is no login and nothing to install.

- Start here: https://usv240.github.io/shall/
- Funeral app, for a funeral home's general price list: https://usv240.github.io/shall/funeral/
- Pay-range app, for a job posting: https://usv240.github.io/shall/pay-range/

On either app, press "Use the sample", then the check button ("Check the price list" on the funeral app, "Check the posting" on the pa [cut, 18997 characters in all]
```

### 16. Tool Load (completed)

Input:

```
{"id":"tool::code"}
```

Output:

```
{
  "loaded": [
    {
      "tool_id": "tool::code",
      "resource_identity": {
        "kind": "builtin",
        "toolName": "code"
      },
      "description": "Code intelligence with tree-sitter and LSP for semantic code analysis and navigation. Language auto-detected from file extension.\n\nSymbol: Any named element in code [EM DASH] function names, class names, variable names, constants, type names, interfaces, enums.\n\nTREE-SITTER OPERATIONS:\n• search_symbols [EM DASH] Find symbol definitions by name across workspace. Fuzzy by default.\n• lookup_symbols [EM DASH] Batch lookup specific symbols (max 10) with optional source code.\n• get_document_symbols [EM DASH] List all symbols in a file.\n• generate_codebase_overview [EM DASH] Directory tree with file counts, LOC, and symbol summary.\n• search_codebase_map [EM DASH] Focused directory exploration with symbol hints.\n• pattern_search [EM DASH] AST structural search using patterns w [cut, 6458 characters in all]
```

### 17. Code Intelligence (completed)

Input:

```
{"operation":"search_codebase_map","path":"apps"}
```

Output:

```
22 files
apps\funeral\test\ftc-funeral-rule.test.ts [EM DASH] F:run
apps\funeral\src\sample.ts
apps\funeral\src\main.ts
apps\funeral\src\config.ts
apps\pay-range\test\ny-lab-194-b.test.ts
apps\pay-range\test\ca-lab-432-3.test.ts
apps\pay-range\test\pack-run.ts [EM DASH] F:runner
apps\pay-range\test\wa-rcw-49-58-110.test.ts
apps\funeral\packs\index.ts
apps\pay-range\src\sample.ts
apps\pay-range\src\main.ts
apps\pay-range\src\config.ts
apps\pay-range\packs\index.ts
apps\pay-range\packs\scope.ts [EM DASH] I:Scope, F:scopeRows
apps\pay-range\packs\ca-lab-432-3\index.ts [EM DASH] F:payScaleInPosting
apps\pay-range\packs\wa-rcw-49-58-110\index.ts [EM DASH] F:payCheck, F:benefitsCheck
apps\pay-range\packs\wa-rcw-49-58-110\extraction-plan.ts
apps\pay-range\packs\ca-lab-432-3\extraction-plan.ts
apps\funeral\packs\ftc-funeral-rule\index.ts [EM DASH] F:review, F:captionCheck, F:chooseOnlyCheck, F:statementNextToPrice
apps\funeral\packs\ftc-funer [cut, 1056 characters in all]
```

### 18. Code Intelligence (completed)

Input:

```
{"operation":"search_codebase_map","path":"skeleton/browser"}
```

Output:

```
19 files
skeleton\browser\view.ts [EM DASH] T:ViewTag, I:ViewNode, T:ViewChild, F:el, F:toHtml
skeleton\browser\toggletip.ts [EM DASH] T:TipEvent, I:TipState, F:nextTip, F:instantOpen
skeleton\browser\theme-boot.ts
skeleton\browser\shrink-photo.ts [EM DASH] I:DecodedImage, I:ImageCodec, F:shrinkPhoto, F:preparePhotos
skeleton\browser\shell-text.ts [EM DASH] T:CardReading, I:InfoEntry, T:InfoKey, T:RootInfoKey
skeleton\browser\root-page.ts [EM DASH] T:RootFeatured, I:RootPageApp, I:RootPageData, T:PartKey, F:step, F:panel, F:limb, F:renderRootPage, F:rootPageHtml
skeleton\browser\root-main.ts
skeleton\browser\render.ts [EM DASH] F:guideSteps, F:renderBand, F:renderPage, F:clauseBlock, F:cardBody, F:nextStep, F:quoteLink, F:renderCard, F:packScope, F:renderChecklist
skeleton\browser\prefs.ts [EM DASH] F:readGuideClosed, F:writeGuideClosed, F:readTheme, F:writeTheme
skeleton\browser\info.ts [EM DASH] I:InfoTerm, F:info, F:withTerms
skeleton\browser\inde [cut, 1898 characters in all]
```

### 19. Code Intelligence (completed)

Input:

```
{"operation":"search_codebase_map","path":"powers/add-a-law"}
```

Output:

```
2 files
powers\add-a-law\skills\add-a-law\scripts\source-hash.d.mts
powers\add-a-law\skills\add-a-law\scripts\source-hash.mjs [EM DASH] F:headerProblems, F:sumLine
```

### 20. Read File (completed)

Input:

```
{"path":"skeleton/src/reasons.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/src/reasons.ts" language="typescript" >
<content>
// Fixed texts for verdict lines and review reasons (R6.5, R12.5, R12.6). Plain words, no accusing words.
import type { ReviewCode, UsedConfirmation, Verdict } from "./types.ts";

export const VERDICT_LINE: Readonly<Record<Verdict, string>> = {
  pass: "Pass",
  possible_violation: "Possible violation",
  needs_human_review: "Needs human review",
  not_applicable: "Not applicable",
};

export const REASON_TEXT: Readonly<Record<ReviewCode, string>> = {
  unsure_field: "unsure Field",
  model_judgment_only: "Model_Judgment only",
  missing_or_invalid_evidence: "missing or invalid evidence",
  scope_not_confirmed: "scope fact not confirmed",
  low_ocr_confidence: "low OCR confidence",
  absence_contradicted: "absence contradicted by text search",
  guidance_only: "guidance only",
  check_error: "Check error",
};

/** R12 [cut, 1623 characters in all]
```

### 21. Read File (completed)

Input:

```
{"path":"skeleton/src/words.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/src/words.ts" language="typescript" >
<content>
// Words the engine never generates outside quoted law and evidence (R10.4, steering legal.md).
import { foldForSearch } from "./normalize.ts";

export const FORBIDDEN_WORDS: readonly string[] = ["illegal", "unlawful", "violates", "breaks the law", "non-compliant"];

/** Case-insensitive, after the Verbatim normalization, so "VIOLATES" and "non\u2010compliant" are caught. */
export function containsForbiddenWord(text: string): boolean {
  const folded = foldForSearch(text);
  return FORBIDDEN_WORDS.some((w) => folded.includes(w));
}

</content>
</file>
```

### 22. Read File (completed)

Input:

```
{"path":"skeleton/mcp/tools.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/mcp/tools.ts" language="typescript" >
<content>
// The MCP_Server's 3 tools (spec 07 design, "MCP_Server"). Pure apart from the Sources reader.
// check_document returns the Browser_Result itself (D4), so chat and the page cannot disagree.
import { loadShell, runCheckRun, type CheckOutcome } from "../browser/check-run.ts";
import type { VerdictCardView } from "../browser/cards.ts";
import { containsVerbatim } from "../src/normalize.ts";
import type { Clause, IsoDate } from "../src/types.ts";
import type { McpApp, Sources } from "./load.ts";
import type { ToolDef, ToolResult } from "./protocol.ts";

const text = (t: string, isError: boolean, structuredContent?: unknown): ToolResult =>
  structuredContent === undefined ? { content: [{ type: "text", text: t }], isError } : { content: [{ type: "text", text: t }], structuredContent, isError };

function cardText(c: Verdic [cut, 6439 characters in all]
```

### 23. Read File (completed)

Input:

```
{"path":"powers/add-a-law/dev.kiro/steering/legal-honesty-for-packs.md","offset":null,"limit":null}
```

Output:

```
<file name="powers/add-a-law/dev.kiro/steering/legal-honesty-for-packs.md" language="markdown" >
<content>
# Legal honesty for a new pack

The repository's `.kiro/steering/legal.md` is the rule. This file lists only what a pack author must check before calling a pack done. If the two ever differ, `legal.md` wins.

## Verdicts

- A check proposes one of 4 verdicts: pass, possible violation, needs human review, not applicable. Use these exact names in every text a person reads.
- A possible violation carries 3 things: the clause quoted from the saved source, its citation, and either a passage that appears word for word in the document or a plain statement that a required item is absent. If any is missing, the engine turns it into needs human review. Do not work around that.
- Propose not applicable only when the document itself shows the clause does not apply. If the law reaches further th [cut, 1962 characters in all]
```

### 24. Read File (completed)

Input:

```
{"path":"skeleton/browser/cards.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/cards.ts" language="typescript" >
<content>
// The card view model (spec 03 design, "Cards"). Pure: it reads a Report and the Pasted_Text only.
import type { RunResult } from "../src/engine.ts";
import { VERDICT_LINE } from "../src/reasons.ts";
import type { CheckDecl, CheckResult, Clause, ReviewReason, RulePack, Verdict } from "../src/types.ts";
import type { AppFeature, NextStep } from "./app-config.ts";
import { DISCLAIMER, NO_CHECK_RAN, NO_PAY_FOUND, NO_PV_FOUND, PACK_INPUT_ERROR, REASON_LINES, RETRIEVED_PREFIX, SOURCE_PREFIX, type CardReading } from "./shell-text.ts";

export interface ClauseView {
  readonly quotedText: string;
  readonly citation: string;
  readonly retrieved: string;
  readonly source: string;
}

export type EvidenceView =
  | { readonly kind: "passage"; readonly text: string; readonly start: number; readonly end: number }
  | { reado [cut, 10430 characters in all]
```

### 25. Read File (completed)

Input:

```
{"path":"skeleton/browser/shell-text.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/shell-text.ts" language="typescript" >
<content>
// Every fixed string a person reads in the Shell (spec 03 design, "Fixed Shell text"). Plain words,
// no accusing words, no dashes, no exclamation marks (Requirement 18).
import { CHECK_ERROR_TEXT } from "../src/reasons.ts";
import type { ReviewCode, Verdict } from "../src/types.ts";

export const PASTE_LABEL = "Paste the text of the document";
export const CHECK_BUTTON = "Check";
export const SAMPLE_BUTTON = "Use the sample";
export const RESULTS_HEADING = "Results";
export const SCOPE_HEADING = "What this checks and what it does not";
export const SCOPE_CHECKS = "What it checks";
export const SCOPE_NOT_CHECKED = "What it does not check";
export const SCOPE_YOUR_TEXT = "Your text";
export const SCOPE_SENTENCES = [
  "It reads only the text you paste. It does not read web pages, PDFs or photos in this version [cut, 16026 characters in all]
```

### 26. Read File (completed)

Input:

```
{"path":"skeleton/browser/render.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/render.ts" language="typescript" >
<content>
// The page and the Results_Screen as ViewNodes (spec 03 design, "View and rendering", and revision 2).
import type { AppConfig } from "./app-config.ts";
import { requiredItem, type ClauseView, type EvidenceView, type FeatureView, type NextStepView, type VerdictCardView } from "./cards.ts";
import type { CheckOutcome, ShellState } from "./check-run.ts";
import {
  CARD_LABEL, CARD_MORE, EXCERPT_NOTE, KIROWEEN_LINE, NEXT_STEP_LABEL, CHECKLIST_HEADING, CHECKLIST_NOTE, CHECKLIST_PENDING, PACK_SCOPE, PACK_SCOPE_LINK, PACK_SCOPE_ONE, FACT_SOURCE, FOOTER_TEXT, HOME_LABEL, INFO, QUOTE_LINK, FROM_DOCUMENT, GUIDANCE_LABEL, GUIDE_STEPS, LAW_LABEL, LOAD_FAILED, NOT_FOUND, REQUIRED_PREFIX,
  REASONS_LABEL, RESULTS_HEADING, SAMPLE_BUTTON, SCOPE_CHECKS, WORDMARK, SCOPE_HEADING, SCOPE_NOT_CHECKED, SCOPE_SENTENCES, SCOPE_YOUR_TEXT [cut, 12962 characters in all]
```

### 27. Read File (completed)

Input:

```
{"path":"skeleton/browser/app-config.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/app-config.ts" language="typescript" >
<content>
// The App_Config (spec 03 design, "App_Config"). An App gives the Shell one of these. Task 6 adds the checks.
import type { ExtractionPlan } from "../src/extract/plan.ts";
import { containsForbiddenWord } from "../src/words.ts";
import type { RulePack } from "../src/types.ts";
import type { InfoTerm } from "./info.ts";

export interface ShippedPack {
  readonly pack: RulePack;
  readonly plan: ExtractionPlan;
}

/** A footer link to another page of the site (R29.2). `href` is a relative path. */
export interface AppLink {
  readonly text: string;
  readonly href: string;
}

/** One law Clause per Shipped_Pack for the Root_Page, with an optional verbatim excerpt (R38.2). */
export interface FeaturedClause {
  readonly clauseId: string;
  readonly excerpt?: string;
}

export interface AppConfig {
  /** Display o [cut, 11797 characters in all]
```

### 28. Read File (completed)

Input:

```
{"path":"skeleton/browser/info.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/info.ts" language="typescript" >
<content>
// The Info_Button (spec 03 revision 4, Requirement 41, D27). The one builder every page uses. The button has no
// text of its own (its "i" is CSS content) and carries its Info_Text in data-info; help-dom.ts writes that text
// into the Info_Tip only while the tip is open. So a button adds no words to the heading, label or line it sits in.
import type { Verdict } from "../src/types.ts";
import { INFO, READING_INFO, ROOT_INFO, VERDICT_INFO, type CardReading, type InfoKey, type RootInfoKey } from "./shell-text.ts";
import { el, type ViewChild, type ViewNode } from "./view.ts";

/** An App's own term in its App_Config sentence, with its Info_Text (R41.9). */
export interface InfoTerm {
  readonly term: string;
  readonly text: string;
}

/** R41.2: span.info > button.info-button + span.info-tip. */
export function info [cut, 2235 characters in all]
```

### 29. Read File (completed)

Input:

```
{"path":"skeleton/browser/view.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/view.ts" language="typescript" >
<content>
// A small view tree (spec 03 design, "View and rendering"). The page is built as ViewNodes, so tests
// read it in Node and dom.ts turns it into DOM nodes. Text is always a text node, never HTML.
export type ViewTag =
  | "header" | "main" | "section" | "article" | "div" | "h1" | "h2" | "h3" | "h4" | "p"
  | "ul" | "li" | "blockquote" | "details" | "summary" | "label" | "textarea" | "button" | "span" | "a" | "footer" | "ol" | "mark";

export interface ViewNode {
  readonly tag: ViewTag;
  readonly attrs: Readonly<Record<string, string>>;
  readonly children: readonly ViewChild[];
}
export type ViewChild = ViewNode | string;

export function el(tag: ViewTag, attrs: Record<string, string>, ...children: ViewChild[]): ViewNode {
  return { tag, attrs, children };
}

const ESCAPES: Readonly<Record<string, string>> = { "& [cut, 1396 characters in all]
```

### 30. Read File (completed)

Input:

```
{"path":"skeleton/browser/toggletip.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/toggletip.ts" language="typescript" >
<content>
// The toggletip state (spec 03 revision 4, R41.3, R41.4, P19). Pure, with no imports, so the Help_Script
// of the Root_Page bundles only this file and help-dom.ts.

/** An event on Info_Button number `tip` of the page, or on the page as a whole. */
export type TipEvent =
  | { readonly kind: "hover" | "leave" | "focus" | "blur" | "press"; readonly tip: number }
  | { readonly kind: "escape" | "outside" };

/** At most one tip is open. `pressed` is true when a press opened it, so a leave does not close it. */
export interface TipState {
  readonly open: number | null;
  readonly pressed: boolean;
}

export const CLOSED_TIP: TipState = { open: null, pressed: false };

export function nextTip(s: TipState, e: TipEvent): TipState {
  switch (e.kind) {
    case "hover":
    case "focus":
      return { open: e.tip,  [cut, 1468 characters in all]
```

### 31. Read File (completed)

Input:

```
{"path":"skeleton/browser/theme-boot.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/theme-boot.ts" language="typescript" >
<content>
// The Theme_Script (spec 03 revision 5, R47.3, D35). Each page loads it in its head, without defer, so the
// Night_Set is in place before the first paint. It imports only prefs.ts.
import { readTheme } from "./prefs.ts";

if (readTheme()) document.documentElement.dataset.theme = "night";

</content>
</file>
```

### 32. Read File (completed)

Input:

```
{"path":"skeleton/browser/shrink-photo.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/shrink-photo.ts" language="typescript" >
<content>
// App-side photo shrink step for spec 02-intake-and-extraction. See .kiro/specs/02-intake-and-extraction/design.md,
// "Photo shrink step". Scaffold only: the functions are stubs until a later task builds them.

import type { IntakeError } from "../src/intake/ports.ts";

export interface DecodedImage {
  readonly width: number;
  readonly height: number;
  close(): void;
}

export interface ImageCodec {
  /**
   * createImageBitmap(file, { imageOrientation: "from-image" }) in the real codec, so the
   * decoded image is upright and width and height are after the EXIF orientation (R7.13).
   * null if it cannot decode.
   */
  decode(file: Blob): Promise<DecodedImage | null>;
  /** Draws the upright image at width x height on a white background and encodes JPEG with no EXIF. null on failure. */
  encodeJpeg(i [cut, 1622 characters in all]
```

### 33. Read File (completed)

Input:

```
{"path":"skeleton/browser/root-page.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/root-page.ts" language="typescript" >
<content>
// The Root_Page (spec 03 revision 2, R29; revision 3, R38; revision 5, R54). Every word on it comes from this
// file's data, which the Site_Build reads from the App_Configs, or from shell-text.ts, so it holds no word about any one App.
import type { Fact } from "./app-config.ts";
import { markObligations, renderFeatured, type FeaturedView } from "./featured.ts";
import {
  ADD_LAW_HEADING, ADD_LAW_STEPS, DIAGRAM_HEADING, DIAGRAM_SENTENCE, DISCLAIMER, FACT_SOURCE, FOOTER_TEXT, HERO_LINE, KIROWEEN_LINE,
  PART_ENGINE, PART_EXTRACTOR, ROOT_GUIDE_STEPS, PART_PACKS, PART_SETTINGS, PART_SHELL, ROOT_APPS_HEADING, ROOT_DOC_TITLE, ROOT_HEADLINE,
  ROOT_LEAD, SCOPE_HEADING, SCOPE_SENTENCES, SHARED_LABEL, WORDMARK,
} from "./shell-text.ts";
import { renderGuide, themeToggle } from "./guide.ts";
import { infoFor, rootInfo [cut, 8772 characters in all]
```

### 34. Read File (completed)

Input:

```
{"path":"skeleton/browser/root-main.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/root-main.ts" language="typescript" >
<content>
// The Help_Script of the Root_Page (spec 03 revision 4, D28). It imports only help-dom.ts, and through it
// toggletip.ts and prefs.ts, so the bundle holds no engine code and makes no request.
import { bindGuide, bindInfo, bindTheme, guideClosed } from "./help-dom.ts";

// R42.3: this script runs in the head, before the body is drawn, so a closed Guide is never painted.
if (guideClosed()) document.documentElement.classList.add("guide-closed");
bindInfo(document);
bindGuide(document);
// R47.2: the Theme_Toggle in the header.
bindTheme(document);

</content>
</file>
```

### 35. Read File (completed)

Input:

```
{"path":"skeleton/browser/prefs.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/prefs.ts" language="typescript" >
<content>
// The only browser storage the Shell uses (spec 03 revision 4, D29, and revision 5, D35): 2 flags in the
// session store of the tab, the Guide flag and the Theme_Flag. They hold no pasted text, Field or Report, and the browser
// drops them when the tab closes. Every call sits in a try block, so a refused storage changes nothing else.
const GUIDE_KEY = "shall.guide";
const GUIDE_CLOSED = "closed";
const THEME_KEY = "shall.theme";
const NIGHT = "night";

/** True once the Guide was closed in this tab. False when the browser refuses the storage. */
export function readGuideClosed(): boolean {
  try { return window.sessionStorage.getItem(GUIDE_KEY) === GUIDE_CLOSED; } catch { return false; }
}

/** R42.3. A refused storage still lets the Guide close on this page (R42.4). */
export function writeGuideClosed(): void {
 [cut, 1483 characters in all]
```

### 36. Read File (completed)

Input:

```
{"path":"skeleton/browser/index.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/index.ts" language="typescript" >
<content>
// The Shell (spec 03). Imports only from skeleton/src and skeleton/browser. dom.ts is not exported
// here, because it needs the DOM types; each App's main.ts imports it directly.
export * from "./app-config.ts";
export * from "./shell-text.ts";
export * from "./cards.ts";
export * from "./check-run.ts";export * from "./view.ts";
export * from "./render.ts";
export * from "./root-page.ts";

</content>
</file>
```

### 37. Read File (completed)

Input:

```
{"path":"skeleton/browser/help-dom.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/help-dom.ts" language="typescript" >
<content>
// The DOM binding of the Info_Buttons (spec 03 revision 4, R41.3 to R41.5, design "Info_Button"). Browser only.
// One set of listeners on the document drives the pure state of toggletip.ts. It never parses HTML and never
// touches the network, the console, cookies or the address bar. Its flags go through prefs.ts (D35).
import { readGuideClosed, readTheme, writeGuideClosed, writeTheme } from "./prefs.ts";
import { CLOSED_TIP, instantOpen, nextTip, type TipEvent, type TipState } from "./toggletip.ts";

/** The space an open Info_Tip keeps from each side of the viewport, in CSS pixels (R41.5). */
const EDGE = 8;

/** Shifts an open tip sideways so that it stays inside the viewport. CSSOM, which the CSP allows. */
function place(tip: HTMLElement): void {
  tip.style.left = "0px";
  const vw = document.documentEle [cut, 6972 characters in all]
```

### 38. Read File (completed)

Input:

```
{"path":"skeleton/browser/guide.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/guide.ts" language="typescript" >
<content>
// The Guide (spec 03 revision 4, Requirement 42): "New here?" and 3 steps above the main action.
// help-dom.ts closes it. Each step's name, up to its colon, is set apart.
import { infoFor } from "./info.ts";
import { GUIDE_CLOSE, GUIDE_CLOSED, GUIDE_HEADING, THEME_TOGGLE } from "./shell-text.ts";
import { el, type ViewNode } from "./view.ts";

function step(s: string): ViewNode {
  const at = s.indexOf(": ");
  return at < 0 ? el("li", {}, s) : el("li", {}, el("span", { class: "step-name" }, s.slice(0, at + 1)), s.slice(at + 1));
}

export function renderGuide(steps: readonly string[]): ViewNode {
  return el(
    "section",
    { id: "guide", class: "guide", "aria-labelledby": "guide-heading", "data-closed-text": GUIDE_CLOSED },
    el("h2", { id: "guide-heading" }, GUIDE_HEADING, infoFor("guide")),
    el("ol",  [cut, 1342 characters in all]
```

### 39. Read File (completed)

Input:

```
{"path":"skeleton/browser/featured.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/featured.ts" language="typescript" >
<content>
// Featured_Clauses (spec 03 revision 3, R38.2, and revision 5, R48.1): the one law clause per pack that the
// Header_Band of an App page and the Root_Page show, with each "shall" and "must" marked (D25).
import { OBLIGATION_RE, type AppConfig } from "./app-config.ts";
import { infoFor } from "./info.ts";
import { EXCERPT_NOTE, RETRIEVED_PREFIX } from "./shell-text.ts";
import { el, type ViewChild, type ViewNode } from "./view.ts";

export interface FeaturedView {
  /** The clause text shown: the whole Quoted_Text or a verbatim excerpt of it. */
  readonly text: string;
  readonly citation: string;
  readonly retrievalDate: string;
  readonly excerpt: boolean;
}

/** The Featured_Clauses of an App_Config, in pack order. A clause that is not found is left out (checkAppConfig reports it). */
export function featur [cut, 2350 characters in all]
```

### 40. Read File (completed)

Input:

```
{"path":"skeleton/browser/dom.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/dom.ts" language="typescript" >
<content>
// The DOM binding of the Shell (spec 03 design, "DOM binding"; D14). The only Shell file that touches
// the browser DOM. It never parses HTML and never touches storage (help-dom.ts keeps the 2 flags through prefs.ts), cookies,
// the address bar, the console or the network.
import type { AppConfig } from "./app-config.ts";
import { loadShell, localIsoDate, runCheckRun, type ShellState } from "./check-run.ts";
import { renderDocument } from "./document-view.ts";
import { bindGuide, bindInfo, bindTheme, guideClosed } from "./help-dom.ts";
import { renderChecklist, renderPage, renderResults } from "./render.ts";
import { STATUS_CHECKING, STATUS_READY } from "./shell-text.ts";
import type { ViewChild } from "./view.ts";

/** The part of a Document that toDom uses: create elements and text nodes only. */
export interface [cut, 8286 characters in all]
```

### 41. Read File (completed)

Input:

```
{"path":"skeleton/browser/document-view.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/document-view.ts" language="typescript" >
<content>
// The Document_View (spec 03 revision 3, Requirement 36): the pasted text, read-only, with every passage a
// card quotes marked and numbered with its card. Built from the Results_Screen and the Pasted_Text alone.
import type { ResultsScreen } from "./cards.ts";
import { CARD_LABEL, DOC_HEADING, DOC_NOTE, EDIT_BUTTON, NOT_IN_DOC } from "./shell-text.ts";
import { infoFor } from "./info.ts";
import { el, type ViewChild, type ViewNode } from "./view.ts";

/** One passage a card shows under "From the document": card `card`, its `k`-th passage. */
export interface PassageRef {
  readonly card: number;
  readonly k: number;
  readonly start: number;
  readonly end: number;
}

export function passageRefs(screen: ResultsScreen): PassageRef[] {
  const out: PassageRef[] = [];
  for (const s of screen.sections) {
   [cut, 3106 characters in all]
```

### 42. Read File (completed)

Input:

```
{"path":"skeleton/browser/check-run.ts","offset":null,"limit":null}
```

Output:

```
<file name="skeleton/browser/check-run.ts" language="typescript" >
<content>
// One Check_Run (spec 03 design, "Check run"). Pure and deterministic: no storage, no network, no log.
import { runPack } from "../src/engine.ts";
import { extractFields } from "../src/extract/extract.ts";
import type { ExtractionPlan } from "../src/extract/plan.ts";
import { indexText } from "../src/extract/text-index.ts";
import { intakeError } from "../src/intake/intake-errors.ts";
import { MAX_DOCUMENT_CHARS, type Document, type IsoDate, type ValidatedPack } from "../src/types.ts";
import { validatePack } from "../src/validator.ts";
import type { AppConfig } from "./app-config.ts";
import { buildResultsScreen, type ResultsScreen, type ScreenExtras } from "./cards.ts";
import { EMPTY_PASTE, LOAD_FAILED } from "./shell-text.ts";

export interface LoadedPack {
  readonly pack: ValidatedPack;
  readonly plan: E [cut, 2852 characters in all]
```

### 43. Read File (completed)

Input:

```
{"path":"apps/funeral/src/config.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/funeral/src/config.ts" language="typescript" >
<content>
// The funeral App_Config (spec 03 design, "App configurations").
import type { AppConfig } from "../../../skeleton/browser/app-config.ts";
import { shipped } from "../packs/index.ts";
import { sampleDocument } from "./sample.ts";

export const config: AppConfig = {
  packs: shipped,
  title: "Check a funeral home's price list",
  forWhom: "Paste or type the general price list below. Shall checks it against 4 clauses of the FTC Funeral Rule and quotes the words each result rests on.",
  accentColour: "#3B5B7A",
  sampleDocument,
  notChecked: [
    "It does not check whether prices are fair or correct.",
    "It does not check the casket price list, the outer burial container price list or the statement of goods and services selected.",
    "It does not check the other items a general price list must show, such as  [cut, 4285 characters in all]
```

### 44. Read File (completed)

Input:

```
{"path":"apps/funeral/src/sample.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/funeral/src/sample.ts" language="typescript" >
<content>
// A constructed sample, not a real business (spec 03 R19). Names, addresses and contacts are placeholders.
export const sampleDocument = [
  "Sample document, not a real business",
  "[Business name]",
  "[Street address]",
  "[Telephone number]",
  "",
  "GENERAL PRICE LIST",
  "These prices are effective as of [Date].",
  "",
  "The goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected.",
  "",
  "Basic services of funeral director and staff: $2,195",
  "Transfer of remains to funeral home: $395",
  "Embalming: $795",
  "Other preparation of [cut, 1415 characters in all]
```

### 45. Read File (completed)

Input:

```
{"path":"apps/funeral/src/main.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/funeral/src/main.ts" language="typescript" >
<content>
// The page entry (spec 03 design, "App configurations").
import { mountShell } from "../../../skeleton/browser/dom.ts";
import { config } from "./config.ts";

const root = document.getElementById("shell");
if (root !== null) mountShell(config, root);
</content>
</file>
```

### 46. Read File (completed)

Input:

```
{"path":"apps/funeral/packs/index.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/funeral/packs/index.ts" language="typescript" >
<content>
// The packs the funeral App registers (spec 01 R11, spec 03 R17.5).
import type { ShippedPack } from "../../../skeleton/browser/app-config.ts";
import type { RulePack } from "../../../skeleton/src/types.ts";
import { ftcFuneralRulePlan } from "./ftc-funeral-rule/extraction-plan.ts";
import { ftcFuneralRule } from "./ftc-funeral-rule/index.ts";

export const packs: RulePack[] = [ftcFuneralRule];
export const shipped: [ShippedPack, ...ShippedPack[]] = [{ pack: ftcFuneralRule, plan: ftcFuneralRulePlan }];
</content>
</file>
```

### 47. Read File (completed)

Input:

```
{"path":"apps/funeral/packs/ftc-funeral-rule/extraction-plan.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/funeral/packs/ftc-funeral-rule/extraction-plan.ts" language="typescript" >
<content>
// The Extraction_Plan of the FTC Funeral Rule pack (spec 03 design, "Funeral pack"). Every Quote_Form
// is cut from the Clause text in index.ts, so no law text is typed twice.
import type { ExtractionPlan } from "../../../../skeleton/src/extract/plan.ts";
import { TEXT_CAPTION, TEXT_CHOOSE_ONLY, TEXT_CONTAINER, TEXT_EMBALMING } from "./index.ts";

/** The text after `from` (without its first character, the opening quotation mark) up to `to`. */
function between(s: string, from: string, to: string): string {
  const i = s.indexOf(from);
  const j = s.indexOf(to, i + 1);
  if (i < 0 || j < 0) throw new Error("extraction plan: quoted statement not found in its clause");
  return s.slice(i + 1, j);
}

const CAPTION = between(TEXT_CAPTION, "\u201C", "\u201D");
const CO1 = between(TEXT_CHOOS [cut, 2473 characters in all]
```

### 48. Read File (completed)

Input:

```
{"path":"apps/funeral/test/ftc-funeral-rule.test.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/funeral/test/ftc-funeral-rule.test.ts" language="typescript" >
<content>
// The FTC Funeral Rule pack (spec 03, Requirement 14). Clause text is read from docs/sources/, and
// every document is built from the source text, the pack's own Labels and the Sample_Document.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { runPack } from "../../../skeleton/src/engine.ts";
import { extractFields } from "../../../skeleton/src/extract/extract.ts";
import type { CheckResult, Document, IsoDate } from "../../../skeleton/src/types.ts";
import { validatePack } from "../../../skeleton/src/validator.ts";
import { ftcFuneralRule } from "../packs/ftc-funeral-rule/index.ts";
import { ftcFuneralRulePlan } from "../packs/ftc-funeral-rule/extraction-plan.ts";
import { sampleDocument } from "../ [cut, 9468 characters in all]
```

### 49. Read File (completed)

Input:

```
{"path":"apps/pay-range/src/config.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/pay-range/src/config.ts" language="typescript" >
<content>
// The pay-range App_Config (spec 03 design, "App configurations").
import type { AppConfig } from "../../../skeleton/browser/app-config.ts";
import { shipped } from "../packs/index.ts";
import { sampleDocument } from "./sample.ts";

export const config: AppConfig = {
  packs: shipped,
  title: "Check a job posting for pay information",
  forWhom: "Paste or type the job posting below. Shall checks it against 7 clauses of the California, Washington and New York State pay laws, to see whether it states its pay, and quotes the words each result rests on.",
  accentColour: "#2F5D50",
  sampleDocument,
  notChecked: [
    "It does not check New York City or Colorado law.",
    "It does not check the job description or the commission statement that New York State law also asks for.",
    "It does not check whether the  [cut, 4389 characters in all]
```

### 50. Read File (completed)

Input:

```
{"path":"apps/pay-range/src/sample.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/pay-range/src/sample.ts" language="typescript" >
<content>
// A constructed sample, not a real business (spec 03 R19). Names and contacts are placeholders.
export const sampleDocument = [
  "Sample document, not a real business",
  "[Business name] is hiring a Data Analyst.",
  "",
  "Location: Seattle, Washington",
  "Company size: 250 employees",
  "Schedule: Full time, Monday to Friday",
  "",
  "Pay range: $78,000 - $96,000 per year",
  "",
  "About the role",
  "You will build reports, clean data and answer questions from other teams.",
  "",
  "What you need",
  "Two years of work with spreadsheets and SQL.",
  "Clear writing.",
  "",
  "How to apply",
  "Send your application through [Application link].",
].join("\n");
</content>
</file>
```

### 51. Read File (completed)

Input:

```
{"path":"apps/pay-range/src/main.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/pay-range/src/main.ts" language="typescript" >
<content>
// The page entry (spec 03 design, "App configurations").
import { mountShell } from "../../../skeleton/browser/dom.ts";
import { config } from "./config.ts";

const root = document.getElementById("shell");
if (root !== null) mountShell(config, root);
</content>
</file>
```

### 52. Read File (completed)

Input:

```
{"path":"apps/pay-range/packs/index.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/pay-range/packs/index.ts" language="typescript" >
<content>
// The packs the pay-range App registers (spec 01 R11, spec 03 R17.5), in display order.
import type { ShippedPack } from "../../../skeleton/browser/app-config.ts";
import type { RulePack } from "../../../skeleton/src/types.ts";
import { caLab4323Plan } from "./ca-lab-432-3/extraction-plan.ts";
import { caLab4323 } from "./ca-lab-432-3/index.ts";
import { waRcw4958110Plan } from "./wa-rcw-49-58-110/extraction-plan.ts";
import { waRcw4958110 } from "./wa-rcw-49-58-110/index.ts";
import { nyLab194bPlan } from "./ny-lab-194-b/extraction-plan.ts";
import { nyLab194b } from "./ny-lab-194-b/index.ts";

export const packs: RulePack[] = [caLab4323, waRcw4958110, nyLab194b];
export const shipped: [ShippedPack, ...ShippedPack[]] = [
  { pack: caLab4323, plan: caLab4323Plan },
  { pack: waRcw4958110, plan: waRcw4958110Plan [cut, 969 characters in all]
```

### 53. Read File (completed)

Input:

```
{"path":"apps/pay-range/packs/scope.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/pay-range/packs/scope.ts" language="typescript" >
<content>
// Shared scope rows for the pay-range packs (spec 03 design, "California pack" and "Washington pack").
// Only the text decides scope here: no pack asks a scope question in this version (D4).
import type { CheckInput, CheckProposal, ClauseId, FieldId } from "../../../skeleton/src/types.ts";

export const SIZE = "employer_size" as FieldId;
export const LOCATION = "work_location" as FieldId;

export const SIZE_LABELS: [string, ...string[]] = ["Company size", "Company Size", "Employer size", "Number of employees", "Number of Employees", "Employees", "Headcount"];
export const LOCATION_LABELS: [string, ...string[]] = ["Location", "Work location", "Work Location", "Job location", "Job Location", "Office location", "Office Location"];
export const SIZE_TERMS: [string, ...string[]] = ["employees", "headcount", "compan [cut, 2733 characters in all]
```

### 54. Read File (completed)

Input:

```
{"path":"apps/pay-range/packs/ca-lab-432-3/extraction-plan.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/pay-range/packs/ca-lab-432-3/extraction-plan.ts" language="typescript" >
<content>
// The Extraction_Plan of the California pack (spec 03 design, "California pack").
import type { ExtractionPlan } from "../../../../skeleton/src/extract/plan.ts";
import { LOCATION_LABELS, SIZE_LABELS } from "../scope.ts";

export const caLab4323Plan: ExtractionPlan = {
  packId: "ca-lab-432-3",
  rules: {
    pay_scale: { kind: "pay_range" },
    employer_size: { kind: "label_line", labels: SIZE_LABELS, needsAmount: false },
    work_location: { kind: "label_line", labels: LOCATION_LABELS, needsAmount: false },
  },
};
</content>
</file>
```

### 55. Read File (completed)

Input:

```
{"path":"apps/pay-range/packs/wa-rcw-49-58-110/extraction-plan.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/pay-range/packs/wa-rcw-49-58-110/extraction-plan.ts" language="typescript" >
<content>
// The Extraction_Plan of the Washington pack (spec 03 design, "Washington pack").
import type { ExtractionPlan } from "../../../../skeleton/src/extract/plan.ts";
import { LOCATION_LABELS, SIZE_LABELS } from "../scope.ts";

export const waRcw4958110Plan: ExtractionPlan = {
  packId: "wa-rcw-49-58-110",
  rules: {
    pay_range: { kind: "pay_range" },
    benefits: { kind: "search_only" },
    employer_size: { kind: "label_line", labels: SIZE_LABELS, needsAmount: false },
    work_location: { kind: "label_line", labels: LOCATION_LABELS, needsAmount: false },
  },
};
</content>
</file>
```

### 56. Read File (completed)

Input:

```
{"path":"apps/pay-range/packs/ny-lab-194-b/extraction-plan.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/pay-range/packs/ny-lab-194-b/extraction-plan.ts" language="typescript" >
<content>
// The Extraction_Plan of the New York pack (spec 05-pay-range-ny-pack).
import type { ExtractionPlan } from "../../../../skeleton/src/extract/plan.ts";
import { LOCATION_LABELS, SIZE_LABELS } from "../scope.ts";

export const nyLab194bPlan: ExtractionPlan = {
  packId: "ny-lab-194-b",
  rules: {
    pay_range: { kind: "pay_range" },
    employer_size: { kind: "label_line", labels: SIZE_LABELS, needsAmount: false },
    work_location: { kind: "label_line", labels: LOCATION_LABELS, needsAmount: false },
  },
};

</content>
</file>
```

### 57. Read File (completed)

Input:

```
{"path":"apps/pay-range/test/ca-lab-432-3.test.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/pay-range/test/ca-lab-432-3.test.ts" language="typescript" >
<content>
// The California pay scale pack (spec 03, Requirement 15). Clause text is read from docs/sources/.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { containsVerbatim } from "../../../skeleton/src/normalize.ts";
import { caPayScaleTestPack } from "../../../skeleton/test/fixtures/packs/ca-432-3-test/index.ts";
import { caLab4323 } from "../packs/ca-lab-432-3/index.ts";
import { caLab4323Plan } from "../packs/ca-lab-432-3/extraction-plan.ts";
import { runner } from "./pack-run.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const run = runner(caLab4323, caLab4323Plan);
const one = (lines: string[]) => run(lines).get("pay-scale-in-posting")!;
const IN_CA = ["Company size: 250 emplo [cut, 6193 characters in all]
```

### 58. Read File (completed)

Input:

```
{"path":"apps/pay-range/test/wa-rcw-49-58-110.test.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/pay-range/test/wa-rcw-49-58-110.test.ts" language="typescript" >
<content>
// The Washington pay range pack (spec 03, Requirement 16). Clause text is read from docs/sources/.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { containsVerbatim } from "../../../skeleton/src/normalize.ts";
import { waRcw4958110 } from "../packs/wa-rcw-49-58-110/index.ts";
import { waRcw4958110Plan } from "../packs/wa-rcw-49-58-110/extraction-plan.ts";
import { runner } from "./pack-run.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const SOURCE = readFileSync(ROOT + "docs/sources/wa-rcw-49.58.110_2026-11-15.txt", "utf8");
const run = runner(waRcw4958110, waRcw4958110Plan);
const IN_WA = ["Company size: 250 employees", "Location: Seattle, Washington"];
const PAY = "Pay [cut, 5839 characters in all]
```

### 59. Read File (completed)

Input:

```
{"path":"apps/pay-range/test/ny-lab-194-b.test.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/pay-range/test/ny-lab-194-b.test.ts" language="typescript" >
<content>
// The New York pay range pack (N.Y. Lab. Law 194-b), Pack_Spec .kiro/specs/05-pay-range-ny-pack.
// Clause text is read from docs/sources/, never retyped.
//
// Coverage: R1.1 to R1.4 and R2.1 to R2.4 of the Pack_Spec, and P5 (toolbox).
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { containsVerbatim } from "../../../skeleton/src/normalize.ts";
import { nyLab194b } from "../packs/ny-lab-194-b/index.ts";
import { nyLab194bPlan } from "../packs/ny-lab-194-b/extraction-plan.ts";
import { runner } from "./pack-run.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const SOURCE = readFileSync(ROOT + "docs/sources/ny-lab-194-b_2026-11-15.txt", "utf8");
con [cut, 7431 characters in all]
```

### 60. Read File (completed)

Input:

```
{"path":"apps/pay-range/test/pack-run.ts","offset":null,"limit":null}
```

Output:

```
<file name="apps/pay-range/test/pack-run.ts" language="typescript" >
<content>
// Runs one pay-range pack on a document built from lines, the same way the Shell does.
import { buildCard, type VerdictCardView } from "../../../skeleton/browser/cards.ts";
import { runPack } from "../../../skeleton/src/engine.ts";
import { extractFields } from "../../../skeleton/src/extract/extract.ts";
import type { ExtractionPlan } from "../../../skeleton/src/extract/plan.ts";
import type { CheckResult, Document, IsoDate, RulePack } from "../../../skeleton/src/types.ts";
import { validatePack } from "../../../skeleton/src/validator.ts";

export function runner(raw: RulePack, plan: ExtractionPlan) {
  const v = validatePack(raw, "2026-12-01" as IsoDate);
  if (!v.ok) throw new Error(JSON.stringify(v.failures));
  const pack = v.pack;
  return (lines: string[]): Map<string, { result: CheckResult; card: Verdi [cut, 1281 characters in all]
```

### 61. Read File (completed)

Input:

```
{"path":"README.md","offset":105,"limit":4}
```

Output:

```
<file name="README.md" language="markdown" >
<content>
- scope questions, which would let you confirm facts such as headcount;
- the New York State job description and commission statement (194-b(1)(a)(ii) and 194-b(1)(b)), and New York City and Colorado.

## Third-party material and pre-existing work
</content>
</file>
Note: To continue, use offset 109.
```

### 62. Code Intelligence (completed)

Input:

```
{"operation":"pattern_search","pattern":"\"Cannot tell\"","path":"skeleton/browser"}
```

Output:

```
C:\Hackathons\Kiroween 2026\projects\shall\skeleton\browser\shell-text.ts:66-66
'''
Cannot tell
'''

C:\Hackathons\Kiroween 2026\projects\shall\skeleton\browser\shell-text.ts:158-158
'''
Cannot tell
'''

C:\Hackathons\Kiroween 2026\projects\shall\skeleton\browser\cards.ts:75-75
'''
Cannot tell
'''

C:\Hackathons\Kiroween 2026\projects\shall\skeleton\test\repo\sample-documents.test.ts:59-59
'''
Cannot tell
'''

C:\Hackathons\Kiroween 2026\projects\shall\apps\pay-range\test\ca-lab-432-3.test.ts:59-59
'''
Cannot tell
'''

C:\Hackathons\Kiroween 2026\projects\shall\skeleton\test\unit\shell-cards.test.ts:80-80
'''
Cannot tell
'''

C:\Hackathons\Kiroween 2026\projects\shall\skeleton\test\unit\shell-cards.test.ts:104-104
'''
Cannot tell
'''

C:\Hackathons\Kiroween 2026\projects\shall\skeleton\test\property\shell-card-wording.property.test.ts:16-16
'''
Cannot tell
'''

C:\Hackathons\Kiroween 202 [cut, 995 characters in all]
```

## Final answer

I'll start by reading the four Pack_Specs, the four pack modules, and the source index.
Next I'll read the source files the packs name.
Now I'll read the CA guidance source, the README and the other files for checks 2 and 3. I also need a way to list directories, so I'll load the code tool.
The quotes in Check 1 line up with the sources so far. Now I'll list the files for Check 2.
I'll read the skeleton files and the power's steering file first.
I've read 5 of the 19 browser files. Next are the other 14 and the apps files.
The browser files are done. Now I'll read every other `.ts` file under `apps/`.
Before writing the report, I'll confirm the line numbers of the README's "Deferred" citations and of the card reading labels.
# Clause audit report

## Summary
Check 1 covered 4 Pack_Specs, 11 law requirements and 2 guidance clauses, and had no findings. Check 2 covered 45 files and had 1 finding. Check 3 covered 12 distinct clause citations and the README's citations, and had 1 finding. Both findings are judgment calls.

I changed no file. I could not recompute SHA-256 hashes because I have no shell tool, so Check 3 confirms only that each source file is listed in `docs/sources.md`.

## Checked

### Check 1: quoted clause text
Each pack module quotes the same text as its Pack_Spec. Every quote appears word for word in its named source file. Each clause's `retrievalDate` of 2026-11-15 matches the file name and the "Retrieved:" header line. Guidance clauses come from a file starting `guidance-`, and law clauses do not.

- Funeral pack, source `docs/sources/16-cfr-453_2026-11-15.txt`:
  - R1, 16 CFR 453.2(b)(4)(i)(C)(2), the caption. Pass. The pack text is the source line without its closing "; and".
  - R2, 16 CFR 453.4(b)(2)(i)(A), the choose-only statement. Pass.
  - R3, 16 CFR 453.3(a)(2)(ii), the embalming statement. Pass.
  - R4, 16 CFR 453.3(b)(2), the alternative container statement. Pass.
- California pack, source `docs/sources/ca-lab-432.3_2026-11-15.txt`:
  - R1, Cal. Lab. Code 432.3(c)(3). Pass.
  - R2, Cal. Lab. Code 432.3(m)(1). Pass. The spec and the pack leave out the source's leading "(1) ", and the rest is identical.
  - Guidance `ca-dlse-faq-remote` and `ca-dlse-faq-link`, source `docs/sources/guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt`. Pass. Both match the spec's quotes, including the curly apostrophe in "Commissioner’s". The file has the `guidance-` prefix and "Kind: GUIDANCE".
- Washington pack, source `docs/sources/wa-rcw-49.58.110_2026-11-15.txt`:
  - R1, RCW 49.58.110(1)(a)(i). Pass. The quote stops before "; and (ii)".
  - R2, RCW 49.58.110(1)(a)(ii). Pass.
  - R3, RCW 49.58.110(3). Pass.
- New York pack, source `docs/sources/ny-lab-194-b_2026-11-15.txt`:
  - R1, N.Y. Lab. Law 194-b(1)(a)(i). Pass. The source has line breaks inside the sentence, and one blank line between "following:" and "(i)". I treated that as whitespace. Under a strict reading of "a line break", the blank line could count as a difference.
  - R2, N.Y. Lab. Law 194-b(6)(b)(i). Pass.

### Check 2: verdict strings and wording
Files read:

- `skeleton/src/reasons.ts`. Pass. `VERDICT_LINE` holds only the 4 names.
- `skeleton/src/words.ts`. Pass. It defines the banned list and shows nothing to a person.
- `skeleton/mcp/tools.ts`. Pass. The disclaimer sits in the `check_document` description and in the result text.
- `powers/add-a-law/dev.kiro/steering/legal-honesty-for-packs.md`. Pass. It names the banned words only to forbid them, as `legal.md` does.
- All 19 files under `skeleton/browser/`:
  - `cards.ts`, `shell-text.ts`, `render.ts`, `app-config.ts` and `info.ts` hold all the visible text. They show only the 4 verdict names, and "violation" appears only after "possible ". The banned words are not shown. They appear only as the `FORBIDDEN_WORDS` list, and the word "violation" appears as a string code in the `infoTextProblem` check. Neither is shown to a person.
  - `cards.ts` and `shell-text.ts` hold the card reading labels. See Finding 1.
  - The other 14 files have no verdict wording. They are `view.ts`, `toggletip.ts`, `theme-boot.ts`, `shrink-photo.ts`, `root-page.ts`, `root-main.ts`, `prefs.ts`, `index.ts`, `help-dom.ts`, `guide.ts`, `featured.ts`, `dom.ts`, `document-view.ts` and `check-run.ts`. Pass.
- Disclaimer: `DISCLAIMER` in `shell-text.ts` is exactly "This is information, not legal advice." The results screen shows it once in `render.ts`, and the root page shows it once. Pass.
- All 22 `.ts` files under `apps/` have no banned words and no "violation" outside "possible violation". Pass. The files are:
  - Funeral app: `config.ts`, `sample.ts`, `main.ts`, `packs/index.ts`, the pack `index.ts`, `extraction-plan.ts` and its test.
  - Pay-range app: `config.ts`, `sample.ts`, `main.ts`, `packs/index.ts`, `scope.ts`, the `index.ts` and `extraction-plan.ts` of each of the 3 packs, 3 pack tests and `pack-run.ts`.

### Check 3: citations and source files
Each citation below names a `sourcePath` that exists, and each source file is listed in `docs/sources.md`. The section number appears in the file text.

- Funeral: 16 CFR 453.2(b)(4)(i)(C)(2), 453.4(b)(2)(i)(A), 453.3(a)(2)(ii) and 453.3(b)(2). Pass.
- California: Cal. Lab. Code 432.3(c)(3) and 432.3(m)(1). Pass.
- California guidance: "California Labor Commissioner's Office, Pay Transparency FAQ (Aug 24, 2026)". Pass. It has no section number, and the file is dated "August 24, 2026".
- Washington: RCW 49.58.110(1)(a)(i), (1)(a)(ii) and (3). Pass.
- New York: N.Y. Lab. Law 194-b(1)(a)(i) and 194-b(6)(b)(i). Pass.
- README: the 11 law citations in "The two apps" match the pack modules. Pass.
- README "Legal sources": Georgia v. Public.Resource.Org and 17 U.S.C. 105. Pass. The README still says they are not clauses Shall checks or shows.
- README "Deferred": 194-b(1)(a)(ii) and 194-b(1)(b). See Finding 2.

## Findings

### Finding 1: Card reading labels name verdicts in other words
- Check: 2
- File and line: `skeleton/browser/cards.ts:75`, `skeleton/browser/shell-text.ts:66` and `skeleton/browser/shell-text.ts:158`
- What: `cardReading` returns "Cannot tell" for needs human review and "Does not apply" for not applicable. `render.ts` shows the reading as the card heading, beside the verdict tag. For example, a card is headed "Cannot tell" and tagged "Needs human review". The `READING_INFO` text says "The page could not decide from the text alone."
- Why it matters: `copy.md` says "always these exact verdict names", and the audit rule counts any other wording that names a verdict. Spec 03 design D2 defines these readings on purpose, and the verdict name is always shown with them. So this may be accepted wording.
- Suggested fix: Decide whether the readings are allowed as a separate label, and say so in `legal.md` or `copy.md`, or rename them.

### Finding 2: README cites 2 New York sections that have no clause
- Check: 3
- File and line: `README.md:107`
- What: The "Deferred" list says "the New York State job description and commission statement (194-b(1)(a)(ii) and 194-b(1)(b))". Both sections are in `docs/sources/ny-lab-194-b_2026-11-15.txt`, but no pack clause carries either citation. Nothing in `docs/sources.md` or the packs ties them to a `sourcePath` as clauses.
- Why it matters: The audit asks that each README citation resolve through a clause that names a saved source. The README labels them deferred, and the apps never show them. The Pack_Spec for New York says the Check does not cover them.
- Suggested fix: Keep them as deferred and note they are not clauses yet, or remove the section numbers until a clause exists.
