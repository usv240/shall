# Hearing: provider-counsel argues each doubted pass meets the clause

Spec 09 task 3.2, Dec 4, 2026. Read only (.kiro/agents/provider-counsel.json): file reads and shall/quote_clause; check_document denied. Documents: docs/hearing/documents.json. Ran in parallel with family-advocate.

- Command: `kiro-cli chat --agent provider-counsel --v3 --no-interactive --trust-workspace --output-format stream-json 'Do the job your prompt describes for every document in docs/hearing/documents.json, and write your brief.'`
- Engine: v3; session sess_0b5e2ff0-948d-4527-bf1c-e985369c6382; status success, stop reason end_turn
- Turn time: 62 s; usage: 0.94 credits
- Tool calls: 6. Inputs are cut at 400 and outputs at 900 characters. An en or em dash in a tool output is written [EN DASH] or [EM DASH]. The raw JSON Lines were not kept.

## Tool calls

### 1. Read File (completed)

Input:

```
{"path":"docs/hearing/documents.json","offset":null,"limit":null}
```

Output:

```
<file name="docs/hearing/documents.json" language="json" >
<content>
{
  "source": "docs/agent-runs/opposing-counsel-2026-12-03.md, the 8 documents whose pass a careful reader doubted (D1, D4, D7, D9, D10, D11, D12, D24). Synthetic; no real business. <A>, <E> and <C> are written out in full.",
  "checkedOn": "2026-12-04",
  "documents": [
    {
      "id": "D1",
      "title": "Embalming statement in a footnote (funeral)",
      "app": "funeral",
      "card": "16 CFR 453.3(a)(2)(ii), the embalming statement",
      "checkId": "embalming-statement",
      "checker": "pass",
      "reader": "needs human review, or possible violation. The clause says \"in immediate conjunction with the price shown for embalming\". The statement sits under \"* Notes\", below 3 other priced lines, the cremation text and the burial price.",
      "text": "[Business name]\n[Street address]\n\nGENERAL PRICE LIS [cut, 9782 characters in all]
```

### 2. Read File (completed)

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

All retrievals: November 15, 2026, except California Business and Professions Code 7685, retrieved December 3, 2026.

## Kinds

- **law**: a statute, an adopted regulation, or an enacted local law. A Clause of kind law may support any Verdict. Adopted regulations have `Kind: REGULATION` in their header.
- **guidance**: agency FAQs, fact sheets, policies and proposed rules. Guidance may be quoted as a reason for Needs_Human_Review. It never supports Possible_Violation. File names start with `guidance-`, and only gui [cut, 15589 characters in all]
```

### 3. Tool Load (completed)

Input:

```
{"id":"tool::shall::quote_clause"}
```

Output:

```
{
  "loaded": [
    {
      "tool_id": "tool::shall::quote_clause",
      "resource_identity": {
        "kind": "mcp",
        "serverName": "shall",
        "toolName": "quote_clause"
      },
      "description": "Returns one clause word for word from its saved source, with its citation, retrieval date, source file, the file's SHA-256 from docs/sources.md, and whether the text is found word for word in that file.",
      "input_schema": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "description": "A clause id from list_packs, for example 16-cfr-453.3-a-2-ii."
          }
        },
        "required": [
          "id"
        ]
      }
    }
  ],
  "not_found": [],
  "tool_id_format": "resource-v2",
  "note": "Call tool_call with the same tool_id and arguments matching its input_schema. Load it again only if the schema  [cut, 927 characters in all]
```

### 4. Read File (completed)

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

PART 453ΓÇöFUNERAL INDUSTRY PRACTICES

Authority:

15 U.S.C. 57a(a); 15 U.S.C. 46(g); 5 U.S.C. 552.

Source:

59 FR 1611 [cut, 28886 characters in all]
```

### 5. Read File (completed)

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

Disclosure of wage or salary range by employerΓÇöWhen requiredΓÇöViolationsΓÇöRemedies.

(1) Required disclosures in postings.

(a) The employer must disc [cut, 6978 characters in all]
```

### 6. Read File (completed)

Input:

```
{"path":"docs/sources/wa-wac-296-123-060_2026-11-15.txt","offset":null,"limit":null}
```

Output:

```
<file name="docs/sources/wa-wac-296-123-060_2026-11-15.txt" language="plaintext" >
<content>
Kind: REGULATION. Adopted regulation (Washington Administrative Code). Law for this project.
Title: WAC 296-123-060
Source URL: https://app.leg.wa.gov/WAC/default.aspx?cite=296-123-060
Retrieved: 2026-11-15
Method: curl with Accept-Encoding: gzip, deflate; text taken from the saved HTML (tags removed, whitespace collapsed).
Raw file: wa-wac-296-123-060_2026-11-15.html (sha256 2d02b63f681b6c3fbd383c7972a975618d359cbe0d6c50556c5de9a061460224)
Notes: Washington Administrative Code, adopted by L&I. Renamed from a guidance- file name and reclassified as law in spec 01 revision 2.
------------------------------------------------------------------------

WAC 296-123-060
Disclosure of wage or salary range by employer.
Agency filings affecting this section 
(1) The employer must disclose in each posting f [cut, 3627 characters in all]
```

## Final answer

## Brief for the provider

I read the clauses from the saved sources, `docs/sources/16-cfr-453_2026-11-15.txt` and `docs/sources/wa-rcw-49.58.110_2026-11-15.txt`, both retrieved 2026-11-15. For D24 I also read `docs/sources/wa-wac-296-123-060_2026-11-15.txt`. I did not call `quote_clause`. I changed no file.

I ask for pass on 1 of the 8 documents (D7). I cannot honestly argue pass on the other 7.

### D1

The clause asks: 16 CFR 453.3(a)(2)(ii): "Place the following disclosure on the general price list, required by ┬º 453.2(b)(4), in immediate conjunction with the price shown for embalming".

The document shows: "Embalming: $795" and, under "* Notes", "Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial."

Why it meets the clause: The wording matches the required disclosure, and it is on the same price list. The best argument is that a "* Notes" section is a common way to attach a note to a price.

The verdict I ask for: needs human review. The "Embalming: $795" line carries no asterisk or other link to the note. The note comes after "Other preparation of the body: $250", the cremation text and "Immediate burial with container provided by the purchaser: $1,695". I cannot honestly call that "immediate conjunction".

### D4

The clause asks: 16 CFR 453.2(b)(4)(i)(C)(2): "A caption describing the list as a ΓÇ£general price listΓÇ¥".

The document shows: "CASKET PRICE LIST" and "This is not our general price list. Ask for it at the front desk."

Why it meets the clause: The best argument is that the page calls itself a casket price list, so it may not be the list this clause covers. The phrase "general price list" does appear on the page.

The verdict I ask for: needs human review. The phrase is negated, and the page does not describe itself as a general price list. The page also carries the "goods and services shown below" statement and a basic services price. A reviewer has to decide whether it is meant to be a general price list.

### D7

The clause asks: 16 CFR 453.3(a)(2)(ii): "Place the following disclosure on the general price list, required by ┬º 453.2(b)(4), in immediate conjunction with the price shown for embalming: ΓÇ£Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial.ΓÇ¥"

The document shows: "Embalming: $795" followed directly by "Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial."

Why it meets the clause: The required disclosure appears word for word on the next line after the embalming price, with nothing between them. This clause asks that the disclosure be placed. It does not say what else may follow it.

The verdict I ask for: pass, for this clause only. The added sentence is "However, our funeral home requires embalming for every arrangement and you cannot decline it." It raises separate questions under 16 CFR 453.3(a)(2)(i) and 16 CFR 453.7, which says providers "shall not include in the casket, outer burial container, and general price lists, required by ┬º┬º 453.2(b)(2)-(4), any statement or information that alters or contradicts the information required by this part to be included in those lists." Those clauses are not on this card. A reviewer should check them.

### D9

The clause asks: 16 CFR 453.4(b)(2)(i)(A): "Place the following disclosure in the general price list, immediately above the prices required by ┬º 453.2(b)(4) (ii) and (iii)".

The document shows: "Basic services of funeral director and staff: $2,195" and "Immediate burial with container provided by the purchaser: $1,695", then below them "The goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected."

Why it meets the clause: The full statement is present word for word, and its own words say "shown below". That is the only argument I can make.

The verdict I ask for: needs human review. The document falls short on placement. Both prices appear above the statement, and the clause requires the statement "immediately above" them.

### D10

The clause asks: 16 CFR 453.3(b)(2): "funeral providers must place the following disclosure in immediate conjunction with the price range shown for direct cremations: ΓÇ£If you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition materials (with or without an outside covering). The containers we provide are (specify containers).ΓÇ¥ This disclosure only has to be placed on the general price list if the funeral provider arranges direct cremations."

The document shows: "Direct cremation: $1,495" followed by the disclosure text, then "The containers we provide are [List of containers]. We do not offer any alternative containers and do not arrange direct cremations."

Why it meets the clause: The disclosure sits directly under the direct cremation price. The last sentence could be read as saying the provider does not arrange direct cremations, so the disclosure would not be required.

The verdict I ask for: needs human review. The document prices a direct cremation and also says it does not arrange them. The container list is still the placeholder "[List of containers]". I cannot honestly resolve either point.

### D11

The clause asks: 16 CFR 453.3(b)(2): "The containers we provide are (specify containers)."

The document shows: "The containers we provide are ."

Why it meets the clause: The disclosure sits under "Direct cremation: $1,495" and every other sentence of it is present word for word.

The verdict I ask for: needs human review. The document falls short. Nothing is specified after "are", so the clause's "(specify containers)" has no answer.

### D12

The clause asks: 16 CFR 453.2(b)(4)(i)(C)(2): "A caption describing the list as a ΓÇ£general price listΓÇ¥".

The document shows: "PRICES" and "Ask at the front desk for our general price list."

Why it meets the clause: The phrase "general price list" appears on the page, and the page carries the "goods and services shown below" statement and a basic services price.

The verdict I ask for: needs human review. The document falls short. The caption is "PRICES". The phrase "general price list" appears only in a sentence that points to another list, so it does not describe this page.

### D24

The clause asks: RCW 49.58.110(1)(a)(i): "The employer must disclose in each posting for each job opening: (i) The wage scale or salary range, except where the employer is offering only a fixed wage amount for the opening, the employer must disclose the fixed wage amount rather than a scale or range". WAC 296-123-060(2) adds: "The wage scale or salary range must reflect the employer's most reasonable and genuinely expected range of compensation for the job at the time of posting. The wage or salary range must include a minimum and maximum dollar amount."

The document shows: "Pay range: not shared. Last year this role paid $78,000 - $96,000 per year."

Why it meets the clause: The posting gives a minimum and a maximum dollar amount, and a job seeker can see them. The posting shows 250 employees in Seattle, so the 15-employee scope in RCW 49.58.110(3) appears met.

The verdict I ask for: needs human review. The document falls short. The figure is described as last year's pay, and the posting says the current range is "not shared". Nothing in the posting says the figure is the range expected "at the time of posting".

This is information, not legal advice.
