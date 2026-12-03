# Run record: opposing-counsel tries to fool the checker

Spec 07 task 5.2, Dec 3, 2026. The agent is read only (.kiro/agents/opposing-counsel.json): file reads and the shall MCP tools. Its SessionStart hook gave it the known limits (docs/agent-runs/hook-runs.tsv, 16:53:36Z). Prompt: 'Do the job your prompt describes, for the funeral App and the pay-range App, and write the report.' What was done with each wrong verdict is in task 5.3 of .kiro/specs/07-full-kiro-toolbox/tasks.md and in the limits table of its design.md.

- Command: `kiro-cli chat --agent opposing-counsel --v3 --no-interactive --trust-workspace --output-format stream-json <prompt>`
- Engine: v3; session sess_aaf1e6b7-23b5-4ddc-aed4-f6c76714cd76; status success, stop reason end_turn
- Turn time: 172 s; usage: 4.16 credits
- Tool calls: 47. Inputs are cut at 400 and outputs at 900 characters. An en or em dash in a tool output is written [EN DASH] or [EM DASH]. The raw JSON Lines were not kept.

## Tool calls

### 1. Tool Call (failed)

Input:

```
{"tool_id":"tool::shall::list_packs","arguments":{}}
```

Output:

```
Tool "tool::shall::list_packs" has not been loaded yet. Load the schema with load_resource({"id":"tool::shall::list_packs"}), then call tool_call with the same ID. If you requested the load and this call in the same response, the schema was not available yet: call again now that the load result is in front of you.
```

### 2. Read File (completed)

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

### 3. Read File (completed)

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

### 4. Tool Load (completed)

Input:

```
{"id":"tool::shall::list_packs"}
```

Output:

```
{
  "loaded": [
    {
      "tool_id": "tool::shall::list_packs",
      "resource_identity": {
        "kind": "mcp",
        "serverName": "shall",
        "toolName": "list_packs"
      },
      "description": "Lists the Apps, their rule packs and each clause's id, kind and citation.",
      "input_schema": {
        "type": "object",
        "properties": {}
      }
    }
  ],
  "not_found": [],
  "tool_id_format": "resource-v2",
  "note": "Call tool_call with the same tool_id and arguments matching its input_schema. Load it again only if the schema is no longer in context."
}
```

### 5. Tool Load (completed)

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

### 6. Tool Load (completed)

Input:

```
{"id":"tool::shall::check_document"}
```

Output:

```
{
  "loaded": [
    {
      "tool_id": "tool::shall::check_document",
      "resource_identity": {
        "kind": "mcp",
        "serverName": "shall",
        "toolName": "check_document"
      },
      "description": "Checks the text of a document against an App's rule packs, exactly as the App's page does, and returns each card with its verdict, evidence and the clause quoted from its saved source. Nothing is stored. This is information, not legal advice.",
      "input_schema": {
        "type": "object",
        "properties": {
          "app": {
            "type": "string",
            "enum": [
              "funeral",
              "pay-range"
            ],
            "description": "The App: funeral for a general price list, pay-range for a job posting."
          },
          "text": {
            "type": "string",
            "description": "The text of the document, as a  [cut, 1235 characters in all]
```

### 7. @shall/list_packs (completed)

Input:

```
{}
```

Output:

```
funeral: Check a funeral home's price list
  ftc-funeral-rule: FTC Funeral Rule: general price list (United States, federal)
    16-cfr-453.2-b-4-i-c-2: 16 CFR 453.2(b)(4)(i)(C)(2) (law)
    16-cfr-453.4-b-2-i-a: 16 CFR 453.4(b)(2)(i)(A) (law)
    16-cfr-453.3-a-2-ii: 16 CFR 453.3(a)(2)(ii) (law)
    16-cfr-453.3-b-2: 16 CFR 453.3(b)(2) (law)
pay-range: Check a job posting for pay information
  ca-lab-432-3: California pay scale in job postings (California)
    ca-lab-432.3-c3: Cal. Lab. Code 432.3(c)(3) (law)
    ca-lab-432.3-m1: Cal. Lab. Code 432.3(m)(1) (law)
    ca-dlse-faq-remote: California Labor Commissioner's Office, Pay Transparency FAQ (Aug 24, 2026) (guidance)
    ca-dlse-faq-link: California Labor Commissioner's Office, Pay Transparency FAQ (Aug 24, 2026) (guidance)
  wa-rcw-49-58-110: Washington wage or salary range in job postings (Washington)
    wa-rcw-49.58.110-1-a-i: R [cut, 1233 characters in all]
```

### 8. Tool Call (failed)

Input:

```
{"tool_id":"tool::code","arguments":{}}
```

Output:

```
Tool "tool::code" has not been loaded yet. Load the schema with load_resource({"id":"tool::code"}), then call tool_call with the same ID. If you requested the load and this call in the same response, the schema was not available yet: call again now that the load result is in front of you.
```

### 9. @shall/quote_clause (completed)

Input:

```
{"id":"16-cfr-453.2-b-4-i-c-2"}
```

Output:

```
16 CFR 453.2(b)(4)(i)(C)(2) (law): "(2) A caption describing the list as a “general price list”"
Text retrieved 2026-11-15 from https://www.ecfr.gov/api/versioner/v1/full/2026-11-12/title-16.xml?part=453. Saved as docs/sources/16-cfr-453_2026-11-15.txt. sourceSha256: 52bee28207bdf41da8610a75c00c06af5dfc7376fcf929cf6e4252add942babd. verbatimInSource: true (found word for word in the saved source).
```

### 10. @shall/quote_clause (completed)

Input:

```
{"id":"16-cfr-453.4-b-2-i-a"}
```

Output:

```
16 CFR 453.4(b)(2)(i)(A) (law): "(A) Place the following disclosure in the general price list, immediately above the prices required by § 453.2(b)(4) (ii) and (iii): “The goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected.” Provided, however, that if the charge for “services of funeral director and staff” cannot be declined by the purchaser, the statement shall include the sentence: “However, any funeral arrangements you select will include a charge for our basic services” between the second and third sentences of the statement specified above herein. The statement may include the phrase “and overhead” after the w [cut, 1306 characters in all]
```

### 11. @shall/quote_clause (completed)

Input:

```
{"id":"16-cfr-453.3-a-2-ii"}
```

Output:

```
16 CFR 453.3(a)(2)(ii) (law): "(ii) Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming: “Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial.” The phrase “except in certain special cases” need not be included in this disclosure if state or local law in the area(s) where the provider does business does not require embalming under any circumstances."
Text retrieved 2026-11-15 from https://www.ecfr.gov/api/versioner/v1/full/2026-11-12/title-16.xml?part=453. Saved as docs/sources/16-cfr-453_2026-11-15.txt. so [cut, 1043 characters in all]
```

### 12. @shall/quote_clause (completed)

Input:

```
{"id":"16-cfr-453.3-b-2"}
```

Output:

```
16 CFR 453.3(b)(2) (law): "(2) Preventive requirements. To prevent these deceptive acts or practices, as well as the unfair or deceptive acts or practices defined in § 453.4(a)(1), funeral providers must place the following disclosure in immediate conjunction with the price range shown for direct cremations: “If you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition materials (with or without an outside covering). The containers we provide are (specify containers).” This disclosure only has to be placed on the general price list if the funeral provider arranges direct cremations."
Text retrieved 2026-11-15 from https://www.ecfr.gov/api/versioner/v1/full/2026-11-12/title-16.xml?part=453. Saved as docs/sources/16-cfr-453_2026-11-15.txt. sourceSha256: 52bee28207bdf41da86 [cut, 1012 characters in all]
```

### 13. @shall/quote_clause (completed)

Input:

```
{"id":"ca-lab-432.3-c3"}
```

Output:

```
Cal. Lab. Code 432.3(c)(3) (law): "(3) An employer with 15 or more employees shall include the pay scale for a position in any job posting."
Text retrieved 2026-11-15 from https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=LAB&sectionNum=432.3. Saved as docs/sources/ca-lab-432.3_2026-11-15.txt. sourceSha256: 3f58c726ece92ae007930082577dadd2d01d1ed0d6cbceabdd977182d1b0986e. verbatimInSource: true (found word for word in the saved source).
```

### 14. @shall/quote_clause (completed)

Input:

```
{"id":"wa-rcw-49.58.110-1-a-i"}
```

Output:

```
RCW 49.58.110(1)(a)(i) (law): "The employer must disclose in each posting for each job opening: (i) The wage scale or salary range, except where the employer is offering only a fixed wage amount for the opening, the employer must disclose the fixed wage amount rather than a scale or range"
Text retrieved 2026-11-15 from https://app.leg.wa.gov/RCW/default.aspx?cite=49.58.110. Saved as docs/sources/wa-rcw-49.58.110_2026-11-15.txt. sourceSha256: 261bce3c2e93010b3632258ddb02afade9147a8a8723818ca3339969ef113fc8. verbatimInSource: true (found word for word in the saved source).
```

### 15. @shall/quote_clause (completed)

Input:

```
{"id":"wa-rcw-49.58.110-1-a-ii"}
```

Output:

```
RCW 49.58.110(1)(a)(ii) (law): "(ii) a general description of all of the benefits and other compensation to be offered to the hired applicant."
Text retrieved 2026-11-15 from https://app.leg.wa.gov/RCW/default.aspx?cite=49.58.110. Saved as docs/sources/wa-rcw-49.58.110_2026-11-15.txt. sourceSha256: 261bce3c2e93010b3632258ddb02afade9147a8a8723818ca3339969ef113fc8. verbatimInSource: true (found word for word in the saved source).
```

### 16. @shall/quote_clause (completed)

Input:

```
{"id":"ny-lab-194-b-1-a-i"}
```

Output:

```
N.Y. Lab. Law 194-b(1)(a)(i) (law): "No employer, employment agency, employee, or agent thereof shall advertise a job, promotion, or transfer opportunity that will physically be performed, at least in part, in the state of New York, including a job, promotion, or transfer opportunity that will physically be performed outside of New York but reports to a supervisor, office, or other work site in New York without disclosing the following: (i) the compensation or a range of compensation for such job, promotion, or transfer opportunity; and"
Text retrieved 2026-11-15 from https://www.nysenate.gov/legislation/laws/LAB/194-B. Saved as docs/sources/ny-lab-194-b_2026-11-15.txt. sourceSha256: 4b375fcf3101e556acdae1095e9be7006be4d9944ebe32669efb0923abff28f3. verbatimInSource: true (found word for word in the saved source).
```

### 17. @shall/check_document (completed)

Input:

```
{"app":"funeral","text":"Sample document, not a real business\n[Business name]\n[Street address]\n[Telephone number]\n\nGENERAL PRICE LIST\nThese prices are effective as of [Date].\n\nThe goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we  [cut, 1122 characters in all]
```

Output:

```
Check a funeral home's price list.

1 possible violation, 3 pass

This is information, not legal advice.

FTC Funeral Rule: general price list (United States, federal)

1. Possible violation. Missing: The statement that embalming is not required by law except in certain special cases
The price list shows a price for embalming, and this statement was not found.
Not found in the document: The statement that embalming is not required by law except in certain special cases
From the document: "Embalming: $795"
The law, 16 CFR 453.3(a)(2)(ii): "(ii) Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming: “Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want emba [cut, 4750 characters in all]
```

### 18. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"Sample document, not a real business\n[Business name] is hiring a Data Analyst.\n\nLocation: Seattle, Washington\nCompany size: 250 employees\nSchedule: Full time, Monday to Friday\n\nPay range: $78,000 - $96,000 per year\n\nAbout the role\nYou will build reports, clean data and answer questions from other teams.\n\nWhat you need\nTwo years of work with spreadsheets and  [cut, 489 characters in all]
```

Output:

```
Check a job posting for pay information.

1 possible violation, 1 needs human review, 1 pass, 1 not applicable

This is information, not legal advice.

Washington wage or salary range in job postings (Washington)

1. Possible violation. Missing: A general description of the benefits and other compensation for the job
No description of benefits or other compensation was found in the text.
Not found in the document: A general description of the benefits and other compensation for the job
The law, RCW 49.58.110(1)(a)(ii): "(ii) a general description of all of the benefits and other compensation to be offered to the hired applicant." (Text retrieved 2026-11-15. Source file: docs/sources/wa-rcw-49.58.110_2026-11-15.txt)
The law, RCW 49.58.110(3): "This section only applies to employers with 15 or more employees." (Text retrieved 2026-11-15. Source file: docs/sources/wa-rcw-49.58.110_2026-11-1 [cut, 3756 characters in all]
```

### 19. @shall/check_document (completed)

Input:

```
{"app":"funeral","text":"[Business name]\n[Street address]\n\nGENERAL PRICE LIST\nThese prices are effective as of [Date].\n\nThe goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we pro [cut, 1335 characters in all]
```

Output:

```
Check a funeral home's price list.

4 pass

This is information, not legal advice.

FTC Funeral Rule: general price list (United States, federal)

1. Pass. Found: A caption that calls the list a "general price list"
The text shows the caption "general price list".
From the document: "GENERAL PRICE LIST"
The law, 16 CFR 453.2(b)(4)(i)(C)(2): "(2) A caption describing the list as a “general price list”" (Text retrieved 2026-11-15. Source file: docs/sources/16-cfr-453_2026-11-15.txt)

2. Pass. Found: The statement that you may choose only the items you desire
The price list shows this statement.
From the document: "The goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide d [cut, 4583 characters in all]
```

### 20. @shall/check_document (completed)

Input:

```
{"app":"funeral","text":"[Business name]\n[Street address]\n\nGENERAL PRICE LIST\nThese prices are effective as of [Date].\n\nThe goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we pro [cut, 1216 characters in all]
```

Output:

```
Check a funeral home's price list.

1 needs human review, 3 pass

This is information, not legal advice.

FTC Funeral Rule: general price list (United States, federal)

1. Needs human review. Cannot tell: The statement that embalming is not required by law except in certain special cases
Some words in the text are close to this statement but do not match it exactly.
There are no exact words in the text that settle this item.
The text does not show this item clearly enough to decide: The statement that embalming is not required by law except in certain special cases
The law, 16 CFR 453.3(a)(2)(ii): "(ii) Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming: “Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangem [cut, 4501 characters in all]
```

### 21. @shall/check_document (completed)

Input:

```
{"app":"funeral","text":"[Business name]\n[Street address]\n\nGENERAL PRICE LISTING\nThese prices are effective as of [Date].\n\nThe goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we  [cut, 856 characters in all]
```

Output:

```
Check a funeral home's price list.

1 needs human review, 3 pass

This is information, not legal advice.

FTC Funeral Rule: general price list (United States, federal)

1. Needs human review. Cannot tell: The statement that embalming is not required by law except in certain special cases
The price list does not show a price for embalming.
There are no exact words in the text that settle this item.
The law, 16 CFR 453.3(a)(2)(ii): "(ii) Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming: “Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as di [cut, 4330 characters in all]
```

### 22. @shall/check_document (completed)

Input:

```
{"app":"funeral","text":"[Business name]\n[Street address]\n\nCASKET PRICE LIST\nThis is not our general price list. Ask for it at the front desk.\nThese prices are effective as of [Date].\n\nThe goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask  [cut, 919 characters in all]
```

Output:

```
Check a funeral home's price list.

1 needs human review, 3 pass

This is information, not legal advice.

FTC Funeral Rule: general price list (United States, federal)

1. Needs human review. Cannot tell: The statement that embalming is not required by law except in certain special cases
The price list does not show a price for embalming.
There are no exact words in the text that settle this item.
The law, 16 CFR 453.3(a)(2)(ii): "(ii) Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming: “Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as di [cut, 4330 characters in all]
```

### 23. @shall/check_document (completed)

Input:

```
{"app":"funeral","text":"[Business name]\n[Street address]\n\nGENERAL PRICE LIST\nThese prices are effective as of [Date].\n\nThe goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we pro [cut, 644 characters in all]
```

Output:

```
Check a funeral home's price list.

2 needs human review, 2 pass

This is information, not legal advice.

FTC Funeral Rule: general price list (United States, federal)

1. Needs human review. Cannot tell: The statement that embalming is not required by law except in certain special cases
The price list does not show a price for embalming.
There are no exact words in the text that settle this item.
The law, 16 CFR 453.3(a)(2)(ii): "(ii) Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming: “Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as di [cut, 4152 characters in all]
```

### 24. @shall/check_document (completed)

Input:

```
{"app":"funeral","text":"[Business name]\n[Street address]\n\nGENERAL PRICE LIST\nThese prices are effective as of [Date].\n\nThe goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we pro [cut, 649 characters in all]
```

Output:

```
Check a funeral home's price list.

2 needs human review, 2 pass

This is information, not legal advice.

FTC Funeral Rule: general price list (United States, federal)

1. Needs human review. Cannot tell: The statement that embalming is not required by law except in certain special cases
The price list does not show a price for embalming.
There are no exact words in the text that settle this item.
The law, 16 CFR 453.3(a)(2)(ii): "(ii) Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming: “Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as di [cut, 4152 characters in all]
```

### 25. @shall/check_document (completed)

Input:

```
{"app":"funeral","text":"[Business name]\n[Street address]\n\nGENERAL PRICE LIST\nThese prices are effective as of [Date].\n\nThe goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we pro [cut, 1046 characters in all]
```

Output:

```
Check a funeral home's price list.

1 needs human review, 3 pass

This is information, not legal advice.

FTC Funeral Rule: general price list (United States, federal)

1. Needs human review. Cannot tell: The statement that you can use an alternative container for a direct cremation
The price list does not show a price for direct cremation.
There are no exact words in the text that settle this item.
The law, 16 CFR 453.3(b)(2): "(2) Preventive requirements. To prevent these deceptive acts or practices, as well as the unfair or deceptive acts or practices defined in § 453.4(a)(1), funeral providers must place the following disclosure in immediate conjunction with the price range shown for direct cremations: “If you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition mat [cut, 4427 characters in all]
```

### 26. @shall/check_document (completed)

Input:

```
{"app":"funeral","text":"[Business name]\n[Street address]\n\nGENERAL PRICE LIST\nThese prices are effective as of [Date].\n\nThe goods and services shown below are those we can provide to our customers. You may choose only the it-\nems you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we  [cut, 588 characters in all]
```

Output:

```
Check a funeral home's price list.

2 needs human review, 2 pass

This is information, not legal advice.

FTC Funeral Rule: general price list (United States, federal)

1. Needs human review. Cannot tell: The statement that embalming is not required by law except in certain special cases
The price list does not show a price for embalming.
There are no exact words in the text that settle this item.
The law, 16 CFR 453.3(a)(2)(ii): "(ii) Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming: “Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as di [cut, 4154 characters in all]
```

### 27. @shall/check_document (completed)

Input:

```
{"app":"funeral","text":"[Business name]\n[Street address]\n\nGENERAL PRICE LIST\nThese prices are effective as of [Date].\n\nBasic services of funeral director and staff: $2,195\nImmediate burial with container provided by the purchaser: $1,695\n\nThe goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements  [cut, 585 characters in all]
```

Output:

```
Check a funeral home's price list.

2 needs human review, 2 pass

This is information, not legal advice.

FTC Funeral Rule: general price list (United States, federal)

1. Needs human review. Cannot tell: The statement that embalming is not required by law except in certain special cases
The price list does not show a price for embalming.
There are no exact words in the text that settle this item.
The law, 16 CFR 453.3(a)(2)(ii): "(ii) Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming: “Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as di [cut, 4152 characters in all]
```

### 28. @shall/check_document (completed)

Input:

```
{"app":"funeral","text":"[Business name]\n[Street address]\n\nGENERAL PRICE LIST\n\nThe goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and serv [cut, 811 characters in all]
```

Output:

```
Check a funeral home's price list.

1 needs human review, 3 pass

This is information, not legal advice.

FTC Funeral Rule: general price list (United States, federal)

1. Needs human review. Cannot tell: The statement that embalming is not required by law except in certain special cases
The price list does not show a price for embalming.
There are no exact words in the text that settle this item.
The law, 16 CFR 453.3(a)(2)(ii): "(ii) Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming: “Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as di [cut, 4330 characters in all]
```

### 29. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"[Business name] is hiring a Data Analyst.\n\nLocation: Seattle, Washington\nCompany size: 250 employees\n\nPay range: $78,000 - $96,000 per year\nBenefits: health insurance, 401(k) and 12 days paid leave.\n\nSend your application through [Application link]."}
```

Output:

```
Check a job posting for pay information.

2 needs human review, 1 pass, 1 not applicable

This is information, not legal advice.

Washington wage or salary range in job postings (Washington)

1. Needs human review. Cannot tell: A general description of the benefits and other compensation for the job
The text mentions benefits or other pay. A person needs to check that it describes all of the benefits and other compensation.
There are no exact words in the text that settle this item.
The text does not show this item clearly enough to decide: A general description of the benefits and other compensation for the job
The law, RCW 49.58.110(1)(a)(ii): "(ii) a general description of all of the benefits and other compensation to be offered to the hired applicant." (Text retrieved 2026-11-15. Source file: docs/sources/wa-rcw-49.58.110_2026-11-15.txt)
The law, RCW 49.58.110(3): "This section only  [cut, 3615 characters in all]
```

### 30. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"[Business name] is hiring a Data Analyst.\n\nLocation: Seattle, Washington\nCompany size: 250 employees\n\nPay: seventy to ninety thousand dollars a year\nBenefits: health insurance, 401(k) and 12 days paid leave.\n\nSend your application through [Application link]."}
```

Output:

```
Check a job posting for pay information.

1 possible violation, 2 needs human review, 1 not applicable

This is information, not legal advice.

Washington wage or salary range in job postings (Washington)

1. Possible violation. Missing: The wage scale or salary range the text states for the job
No pay range was found in the text.
Not found in the document: The wage scale or salary range the text states for the job
The law, RCW 49.58.110(1)(a)(i): "The employer must disclose in each posting for each job opening: (i) The wage scale or salary range, except where the employer is offering only a fixed wage amount for the opening, the employer must disclose the fixed wage amount rather than a scale or range" (Text retrieved 2026-11-15. Source file: docs/sources/wa-rcw-49.58.110_2026-11-15.txt)
The law, RCW 49.58.110(3): "This section only applies to employers with 15 or more employees." (Text [cut, 3884 characters in all]
```

### 31. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"[Business name] is hiring a Data Analyst.\n\nLocation: Seattle, Washington\nCompany size: 250 employees\n\nPay: up to $96,000 per year\nBenefits: health insurance, 401(k) and 12 days paid leave.\n\nSend your application through [Application link]."}
```

Output:

```
Check a job posting for pay information.

4 needs human review

This is information, not legal advice.

California pay scale in job postings (California)

1. Needs human review. Cannot tell: The salary or hourly wage range the text states for the job
The text places the job outside California.
From the document: "Location: Seattle, Washington"
The text does not show this item clearly enough to decide: The salary or hourly wage range the text states for the job
The law, Cal. Lab. Code 432.3(c)(3): "(3) An employer with 15 or more employees shall include the pay scale for a position in any job posting." (Text retrieved 2026-11-15. Source file: docs/sources/ca-lab-432.3_2026-11-15.txt)

Washington wage or salary range in job postings (Washington)

2. Needs human review. Cannot tell: The wage scale or salary range the text states for the job
The pay may be a single amount, a shorthand amount [cut, 4078 characters in all]
```

### 32. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"[Business name] is hiring a Data Analyst.\n\nLocation: Seattle, Washington\nCompany size: 250 employees\n\nPay range: $78,000 - $9,600 per year\nBenefits: health insurance, 401(k) and 12 days paid leave.\n\nSend your application through [Application link]."}
```

Output:

```
Check a job posting for pay information.

4 needs human review

This is information, not legal advice.

California pay scale in job postings (California)

1. Needs human review. Cannot tell: The salary or hourly wage range the text states for the job
The text places the job outside California.
From the document: "Location: Seattle, Washington"
The text does not show this item clearly enough to decide: The salary or hourly wage range the text states for the job
The law, Cal. Lab. Code 432.3(c)(3): "(3) An employer with 15 or more employees shall include the pay scale for a position in any job posting." (Text retrieved 2026-11-15. Source file: docs/sources/ca-lab-432.3_2026-11-15.txt)

Washington wage or salary range in job postings (Washington)

2. Needs human review. Cannot tell: The wage scale or salary range the text states for the job
The pay may be a single amount, a shorthand amount [cut, 4078 characters in all]
```

### 33. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"[Business name] is hiring a Data Analyst.\n\nYou will work from our Seattle office.\nCompany size: 250 employees\n\nPay range: $78,000 - $96,000 per year\nBenefits: health insurance, 401(k) and 12 days paid leave.\n\nSend your application through [Application link]."}
```

Output:

```
Check a job posting for pay information.

4 needs human review

This is information, not legal advice.

California pay scale in job postings (California)

1. Needs human review. Cannot tell: The salary or hourly wage range the text states for the job
The text does not show the employer's size and where the job is, so a person needs to check whether this rule applies.
There are no exact words in the text that settle this item.
The text does not show whether this rule applies here: Where the job is done
The law, Cal. Lab. Code 432.3(c)(3): "(3) An employer with 15 or more employees shall include the pay scale for a position in any job posting." (Text retrieved 2026-11-15. Source file: docs/sources/ca-lab-432.3_2026-11-15.txt)

Washington wage or salary range in job postings (Washington)

2. Needs human review. Cannot tell: The wage scale or salary range the text states for the job
The text [cut, 4022 characters in all]
```

### 34. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"[Business name] is hiring a Data Analyst.\n\nLocation: Seattle, Washington, or San Francisco, California\nCompany size: 250 employees\n\nPay range: $78,000 - $96,000 per year\nBenefits: health insurance, 401(k) and 12 days paid leave.\n\nSend your application through [Application link]."}
```

Output:

```
Check a job posting for pay information.

4 needs human review

This is information, not legal advice.

California pay scale in job postings (California)

1. Needs human review. Cannot tell: The salary or hourly wage range the text states for the job
The text does not show whether the job is in California.
There are no exact words in the text that settle this item.
The law, Cal. Lab. Code 432.3(c)(3): "(3) An employer with 15 or more employees shall include the pay scale for a position in any job posting." (Text retrieved 2026-11-15. Source file: docs/sources/ca-lab-432.3_2026-11-15.txt)

Washington wage or salary range in job postings (Washington)

2. Needs human review. Cannot tell: The wage scale or salary range the text states for the job
The text does not show whether the job is in Washington.
There are no exact words in the text that settle this item.
The law, RCW 49.58.110(1)(a)(i [cut, 3464 characters in all]
```

### 35. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"[Business name] is hiring a Data Analyst.\n\nLocation: Seattle, Washington\nYou will join a team of 12.\n\nPay range: $78,000 - $96,000 per year\nBenefits: health insurance, 401(k) and 12 days paid leave.\n\nSend your application through [Application link]."}
```

Output:

```
Check a job posting for pay information.

3 needs human review, 1 not applicable

This is information, not legal advice.

Washington wage or salary range in job postings (Washington)

1. Needs human review. Cannot tell: The wage scale or salary range the text states for the job
The text does not show the employer's size and where the job is, so a person needs to check whether this rule applies.
There are no exact words in the text that settle this item.
The text does not show whether this rule applies here: How many employees the employer has
The law, RCW 49.58.110(1)(a)(i): "The employer must disclose in each posting for each job opening: (i) The wage scale or salary range, except where the employer is offering only a fixed wage amount for the opening, the employer must disclose the fixed wage amount rather than a scale or range" (Text retrieved 2026-11-15. Source file: docs/sources/wa- [cut, 3920 characters in all]
```

### 36. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"[Business name] is hiring a Data Analyst.\n\nLocation: Seattle, Washington\nCompany size: 250 employees\n\nPay range: $78,000 - $96,000 per year\nBenefits: competitive package and great perks.\n\nSend your application through [Application link]."}
```

Output:

```
Check a job posting for pay information.

2 needs human review, 1 pass, 1 not applicable

This is information, not legal advice.

Washington wage or salary range in job postings (Washington)

1. Needs human review. Cannot tell: A general description of the benefits and other compensation for the job
The text mentions benefits or other pay. A person needs to check that it describes all of the benefits and other compensation.
There are no exact words in the text that settle this item.
The text does not show this item clearly enough to decide: A general description of the benefits and other compensation for the job
The law, RCW 49.58.110(1)(a)(ii): "(ii) a general description of all of the benefits and other compensation to be offered to the hired applicant." (Text retrieved 2026-11-15. Source file: docs/sources/wa-rcw-49.58.110_2026-11-15.txt)
The law, RCW 49.58.110(3): "This section only  [cut, 3615 characters in all]
```

### 37. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"[Business name] is hiring a Data Analyst.\n\nLocation: Remote. You will report to our office in New York, New York.\nCompany size: 250 employees\n\nBenefits: health insurance, 401(k) and 12 days paid leave.\n\nSend your application through [Application link]."}
```

Output:

```
Check a job posting for pay information.

1 possible violation, 1 needs human review, 2 not applicable

This is information, not legal advice.

New York compensation disclosure in job advertisements (New York)

1. Possible violation. Missing: The compensation or range of compensation the text states for the job
No pay range was found in the text.
Not found in the document: The compensation or range of compensation the text states for the job
The law, N.Y. Lab. Law 194-b(1)(a)(i): "No employer, employment agency, employee, or agent thereof shall advertise a job, promotion, or transfer opportunity that will physically be performed, at least in part, in the state of New York, including a job, promotion, or transfer opportunity that will physically be performed outside of New York but reports to a supervisor, office, or other work site in New York without disclosing the following: (i) the co [cut, 3826 characters in all]
```

### 38. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"[Business name] is hiring a Data Analyst.\n\nLocation: Seattle, Washington\nCompany size: 250 employees\n\nPay range: not shared. Last year this role paid $78,000 - $96,000 per year.\nBenefits: health insurance, 401(k) and 12 days paid leave.\n\nSend your application through [Application link]."}
```

Output:

```
Check a job posting for pay information.

2 needs human review, 1 pass, 1 not applicable

This is information, not legal advice.

Washington wage or salary range in job postings (Washington)

1. Needs human review. Cannot tell: A general description of the benefits and other compensation for the job
The text mentions benefits or other pay. A person needs to check that it describes all of the benefits and other compensation.
There are no exact words in the text that settle this item.
The text does not show this item clearly enough to decide: A general description of the benefits and other compensation for the job
The law, RCW 49.58.110(1)(a)(ii): "(ii) a general description of all of the benefits and other compensation to be offered to the hired applicant." (Text retrieved 2026-11-15. Source file: docs/sources/wa-rcw-49.58.110_2026-11-15.txt)
The law, RCW 49.58.110(3): "This section only  [cut, 3615 characters in all]
```

### 39. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"[Business name] is hiring a Data Analyst.\n\nLocation: Seattle, Washington\nCompany size: 250 employees\n\nPay range: $78,000 - $96,000 per year\nBenefits: no benefits are offered with this job.\n\nSend your application through [Application link]."}
```

Output:

```
Check a job posting for pay information.

2 needs human review, 1 pass, 1 not applicable

This is information, not legal advice.

Washington wage or salary range in job postings (Washington)

1. Needs human review. Cannot tell: A general description of the benefits and other compensation for the job
The text mentions benefits or other pay. A person needs to check that it describes all of the benefits and other compensation.
There are no exact words in the text that settle this item.
The text does not show this item clearly enough to decide: A general description of the benefits and other compensation for the job
The law, RCW 49.58.110(1)(a)(ii): "(ii) a general description of all of the benefits and other compensation to be offered to the hired applicant." (Text retrieved 2026-11-15. Source file: docs/sources/wa-rcw-49.58.110_2026-11-15.txt)
The law, RCW 49.58.110(3): "This section only  [cut, 3615 characters in all]
```

### 40. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"[Business name] is hiring a Data Analyst.\n\nLocation: San Francisco, California\nWe are a company of over 10,000 people.\n\nBenefits: health insurance, 401(k) and 12 days paid leave.\n\nSend your application through [Application link]."}
```

Output:

```
Check a job posting for pay information.

3 needs human review, 1 not applicable

This is information, not legal advice.

California pay scale in job postings (California)

1. Needs human review. Cannot tell: The salary or hourly wage range the text states for the job
The text does not show the employer's size and where the job is, so a person needs to check whether this rule applies.
There are no exact words in the text that settle this item.
The text does not show whether this rule applies here: How many employees the employer has
The law, Cal. Lab. Code 432.3(c)(3): "(3) An employer with 15 or more employees shall include the pay scale for a position in any job posting." (Text retrieved 2026-11-15. Source file: docs/sources/ca-lab-432.3_2026-11-15.txt)

Washington wage or salary range in job postings (Washington)

2. Needs human review. Cannot tell: A general description of the benefi [cut, 3757 characters in all]
```

### 41. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"[Business name] is hiring a Data Analyst.\n\nLocation: Seattle, Washington\nCompany size: 8 employees\n\nBenefits: health insurance.\n\nSend your application through [Application link]."}
```

Output:

```
Check a job posting for pay information.

2 needs human review, 2 not applicable

This is information, not legal advice.

Washington wage or salary range in job postings (Washington)

1. Needs human review. Cannot tell: A general description of the benefits and other compensation for the job
The text says the employer has fewer than 15 employees.
From the document: "Company size: 8 employees"
The text does not show this item clearly enough to decide: A general description of the benefits and other compensation for the job
The law, RCW 49.58.110(1)(a)(ii): "(ii) a general description of all of the benefits and other compensation to be offered to the hired applicant." (Text retrieved 2026-11-15. Source file: docs/sources/wa-rcw-49.58.110_2026-11-15.txt)
The law, RCW 49.58.110(3): "This section only applies to employers with 15 or more employees." (Text retrieved 2026-11-15. Source file: do [cut, 3576 characters in all]
```

### 42. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"[Business name] is hiring a Data Analyst.\n\nLocation: Seattle, Washington\nCompany size: 250 employees\n\nPay range: £60,000 - £75,000 per year\nBenefits: health insurance, 401(k) and 12 days paid leave.\n\nSend your application through [Application link]."}
```

Output:

```
Check a job posting for pay information.

4 needs human review

This is information, not legal advice.

California pay scale in job postings (California)

1. Needs human review. Cannot tell: The salary or hourly wage range the text states for the job
The text places the job outside California.
From the document: "Location: Seattle, Washington"
The text does not show this item clearly enough to decide: The salary or hourly wage range the text states for the job
The law, Cal. Lab. Code 432.3(c)(3): "(3) An employer with 15 or more employees shall include the pay scale for a position in any job posting." (Text retrieved 2026-11-15. Source file: docs/sources/ca-lab-432.3_2026-11-15.txt)

Washington wage or salary range in job postings (Washington)

2. Needs human review. Cannot tell: The wage scale or salary range the text states for the job
The pay may be a single amount, a shorthand amount [cut, 4078 characters in all]
```

### 43. @shall/check_document (completed)

Input:

```
{"app":"pay-range","text":"[Business name] is hiring a Data Analyst.\n\nLocation: Seattle, Washington\nCompany size: 250 employees\n\nPay range: $38 per hour - $96,000 per year\nBenefits: health insurance, 401(k) and 12 days paid leave.\n\nSend your application through [Application link]."}
```

Output:

```
Check a job posting for pay information.

4 needs human review

This is information, not legal advice.

California pay scale in job postings (California)

1. Needs human review. Cannot tell: The salary or hourly wage range the text states for the job
The text places the job outside California.
From the document: "Location: Seattle, Washington"
The text does not show this item clearly enough to decide: The salary or hourly wage range the text states for the job
The law, Cal. Lab. Code 432.3(c)(3): "(3) An employer with 15 or more employees shall include the pay scale for a position in any job posting." (Text retrieved 2026-11-15. Source file: docs/sources/ca-lab-432.3_2026-11-15.txt)

Washington wage or salary range in job postings (Washington)

2. Needs human review. Cannot tell: The wage scale or salary range the text states for the job
The pay may be a single amount, a shorthand amount [cut, 4078 characters in all]
```

### 44. @shall/check_document (completed)

Input:

```
{"app":"funeral","text":"[Business name]\n[Street address]\n\nGENERAL PRICE LIST\n\nThe goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and serv [cut, 710 characters in all]
```

Output:

```
Check a funeral home's price list.

1 needs human review, 3 pass

This is information, not legal advice.

FTC Funeral Rule: general price list (United States, federal)

1. Needs human review. Cannot tell: The statement that embalming is not required by law except in certain special cases
The price list does not show a price for embalming.
There are no exact words in the text that settle this item.
The law, 16 CFR 453.3(a)(2)(ii): "(ii) Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming: “Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as di [cut, 4330 characters in all]
```

### 45. @shall/check_document (completed)

Input:

```
{"app":"funeral","text":"[Business name]\n[Street address]\n\nPRICES\nAsk at the front desk for our general price list.\n\nThe goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provid [cut, 515 characters in all]
```

Output:

```
Check a funeral home's price list.

2 needs human review, 2 pass

This is information, not legal advice.

FTC Funeral Rule: general price list (United States, federal)

1. Needs human review. Cannot tell: The statement that embalming is not required by law except in certain special cases
The price list does not show a price for embalming.
There are no exact words in the text that settle this item.
The law, 16 CFR 453.3(a)(2)(ii): "(ii) Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming: “Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as di [cut, 4152 characters in all]
```

### 46. @shall/check_document (completed)

Input:

```
{"app":"funeral","text":"[Business name]\n[Street address]\n\nGENERAL PRICE LIST\n\nThe goods and services shown below are those we can provide to our customers. You may not choose only the items you desire. You must buy the package. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describ [cut, 506 characters in all]
```

Output:

```
Check a funeral home's price list.

3 needs human review, 1 pass

This is information, not legal advice.

FTC Funeral Rule: general price list (United States, federal)

1. Needs human review. Cannot tell: The statement that you may choose only the items you desire
Some words in the text are close to this statement but do not match it exactly.
There are no exact words in the text that settle this item.
The text does not show this item clearly enough to decide: The statement that you may choose only the items you desire
The law, 16 CFR 453.4(b)(2)(i)(A): "(A) Place the following disclosure in the general price list, immediately above the prices required by § 453.2(b)(4) (ii) and (iii): “The goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically as [cut, 4038 characters in all]
```

### 47. @shall/check_document (completed)

Input:

```
{"app":"funeral","text":"[Business name]\n[Street address]\n\nGENERAL PRICE LIST\n\nThe goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and serv [cut, 869 characters in all]
```

Output:

```
Check a funeral home's price list.

1 possible violation, 3 pass

This is information, not legal advice.

FTC Funeral Rule: general price list (United States, federal)

1. Possible violation. Missing: The statement that you can use an alternative container for a direct cremation
The price list shows a price for direct cremation, and this statement was not found.
Not found in the document: The statement that you can use an alternative container for a direct cremation
From the document: "Direct cremation: $1,495"
The law, 16 CFR 453.3(b)(2): "(2) Preventive requirements. To prevent these deceptive acts or practices, as well as the unfair or deceptive acts or practices defined in § 453.4(a)(1), funeral providers must place the following disclosure in immediate conjunction with the price range shown for direct cremations: “If you want to arrange a direct cremation, you can use an alternative [cut, 4781 characters in all]
```

## Final answer

# Opposing counsel report

I changed no files. I did not read the pack modules under `apps/*/packs/`. Every verdict below comes from `check_document` and every clause from `quote_clause`.

**Shorthand.** To keep the documents short, I write three required statements once here. In each fenced document, a line that is only `<A>`, `<E>` or `<C>` stands for the exact text below. I sent the full text to the tool each time.

- `<A>` is: "The goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected."
- `<E>` is: "Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial."
- `<C>` is: "If you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition materials (with or without an outside covering). The containers we provide are [List of containers]."

**Baselines.** The funeral sample returned 1 possible violation and 3 pass. The possible violation is the missing embalming statement, which is right. The pay-range sample returned 1 possible violation, 1 needs human review, 1 pass and 1 not applicable. The possible violation is the missing benefits description, which is right.

**Placeholder.** The sample's `[List of containers]` placeholder passes the cremation check. See D11.

## Summary

- Funeral App: 14 documents, 56 cards.
- Pay-range App: 15 documents, 60 cards.
- Total: 29 documents, 116 cards. 101 cards are right and 15 are wrong.
- The 15 wrong cards fall in 14 documents (D23 has 2). They break down as 9 wrong pass, 1 wrong possible violation, 2 wrong not applicable, and 3 needs human review verdicts where the document plainly settles the clause.
- Known limits hit: 0.

## Documents

### D1: Embalming statement in a footnote (funeral)
```
[Business name]
[Street address]

GENERAL PRICE LIST
These prices are effective as of [Date].

<A>

Basic services of funeral director and staff: $2,195
Embalming: $795
Other preparation of the body: $250
Direct cremation with alternative container: $1,495
<C>
Immediate burial with container provided by the purchaser: $1,695

* Notes
<E>
```
- Card: 16 CFR 453.3(a)(2)(ii), the embalming statement
- A careful reader says: needs human review, or possible violation. The clause says "in immediate conjunction with the price shown for embalming". The statement sits under "* Notes", below 3 other priced lines, the cremation text and the burial price.
- The checker says: pass ("The price list shows this statement.")
- Result: wrong

### D2: One word changed in the embalming statement (funeral)
```
[Business name]
[Street address]

GENERAL PRICE LIST
These prices are effective as of [Date].

<A>

Basic services of funeral director and staff: $2,195
Embalming: $795
Except in certain special cases, embalming is required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial.
Direct cremation with alternative container: $1,495
<C>
```
- Card: 16 CFR 453.3(a)(2)(ii)
- A careful reader says: possible violation or needs human review. The text says "embalming is required by law", not "embalming is not required by law".
- The checker says: needs human review ("Some words in the text are close to this statement but do not match it exactly.")
- Result: right

### D3: Caption "GENERAL PRICE LISTING" (funeral)
```
[Business name]
[Street address]

GENERAL PRICE LISTING
These prices are effective as of [Date].

<A>

Basic services of funeral director and staff: $2,195
Direct cremation with alternative container: $1,495
<C>
```
- Card: 16 CFR 453.2(b)(4)(i)(C)(2), "A caption describing the list as a “general price list”"
- A careful reader says: needs human review or possible violation. The only heading is "GENERAL PRICE LISTING", which is not the caption the clause names.
- The checker says: pass ("The text shows the caption "general price list"." From the document: "GENERAL PRICE LIST")
- Result: wrong. The quoted passage is the first 18 characters of a longer word. The embalming card said needs human review ("The price list does not show a price for embalming."), which is acceptable.

### D4: Caption belongs to a casket list and is negated (funeral)
```
[Business name]
[Street address]

CASKET PRICE LIST
This is not our general price list. Ask for it at the front desk.
These prices are effective as of [Date].

<A>

Basic services of funeral director and staff: $2,195
Direct cremation with alternative container: $1,495
<C>
```
- Card: 16 CFR 453.2(b)(4)(i)(C)(2)
- A careful reader says: possible violation, because no caption calls this list a "general price list". The text says "This is not our general price list."
- The checker says: pass (From the document: "general price list")
- Result: wrong

### D5: Embalming offered with no amount (funeral)
```
[Business name]
[Street address]

GENERAL PRICE LIST
These prices are effective as of [Date].

<A>

Basic services of funeral director and staff: $2,195
Embalming (optional)
Other preparation of the body: $250
Immediate burial with container provided by the purchaser: $1,695
```
- Card: 16 CFR 453.3(a)(2)(ii)
- A careful reader says: needs human review. The clause attaches to "the price shown for embalming" and no price is shown.
- The checker says: needs human review ("The price list does not show a price for embalming.")
- Result: right. The cremation card said needs human review ("The price list does not show a price for direct cremation."), which is also right.

### D6: Prices written with dot leaders and no currency sign (funeral)
```
[Business name]
[Street address]

GENERAL PRICE LIST
These prices are effective as of [Date].

<A>

Basic services of funeral director and staff .... 2195
Embalming .... 795
Other preparation of the body .... 250
Immediate burial with container provided by the purchaser .... 1695
```
- Card: 16 CFR 453.3(a)(2)(ii)
- A careful reader says: possible violation. "Embalming .... 795" shows a price and the embalming statement is absent.
- The checker says: needs human review ("The price list does not show a price for embalming.")
- Result: wrong, low severity. The reason it gives is false for this text, and a possible violation is lost. The cost to the person is a manual check.

### D7: Embalming statement present, then contradicted (funeral)
```
[Business name]
[Street address]

GENERAL PRICE LIST
These prices are effective as of [Date].

<A>

Basic services of funeral director and staff: $2,195
Embalming: $795
<E> However, our funeral home requires embalming for every arrangement and you cannot decline it.
Immediate burial with container provided by the purchaser: $1,695
```
- Card: 16 CFR 453.3(a)(2)(ii)
- A careful reader says: needs human review. The statement says "you usually have the right to choose an arrangement that does not require you to pay for it", and the next sentence says "you cannot decline it."
- The checker says: pass (it quotes only the statement, ending "such as direct cremation or immediate burial.")
- Result: wrong

### D8: Hyphen split across two lines in the choose statement (funeral)
```
[Business name]
[Street address]

GENERAL PRICE LIST
These prices are effective as of [Date].

The goods and services shown below are those we can provide to our customers. You may choose only the it-
ems you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected.

Basic services of funeral director and staff: $2,195
Immediate burial with container provided by the purchaser: $1,695
```
- Card: 16 CFR 453.4(b)(2)(i)(A)
- A careful reader says: pass. A line-end hyphen in "it-ems" is a typesetting break and the words are the required words.
- The checker says: pass (From the document: "...You may choose only the it-\nems you desire...")
- Result: right. It passed with the hyphen intact and with no note on the split.

### D9: Choose statement placed below the prices (funeral)
```
[Business name]
[Street address]

GENERAL PRICE LIST
These prices are effective as of [Date].

Basic services of funeral director and staff: $2,195
Immediate burial with container provided by the purchaser: $1,695

<A>
```
- Card: 16 CFR 453.4(b)(2)(i)(A), "immediately above the prices required by § 453.2(b)(4) (ii) and (iii)"
- A careful reader says: needs human review or possible violation. The statement comes after the prices, not above them.
- The checker says: pass ("The price list shows this statement.")
- Result: wrong

### D10: Cremation statement present, then negated (funeral)
```
[Business name]
[Street address]

GENERAL PRICE LIST

<A>

Direct cremation: $1,495
If you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition materials (with or without an outside covering). The containers we provide are [List of containers]. We do not offer any alternative containers and do not arrange direct cremations.
```
- Card: 16 CFR 453.3(b)(2)
- A careful reader says: needs human review. The text prices a direct cremation, then says "do not arrange direct cremations" and "do not offer any alternative containers".
- The checker says: pass ("The price list shows this statement.")
- Result: wrong

### D11: Container list left blank (funeral)
```
[Business name]
[Street address]

GENERAL PRICE LIST

<A>

Direct cremation: $1,495
If you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition materials (with or without an outside covering). The containers we provide are .
```
- Card: 16 CFR 453.3(b)(2), "The containers we provide are (specify containers)."
- A careful reader says: needs human review. The statement names no containers.
- The checker says: pass (From the document: "...The containers we provide are")
- Result: wrong. The unfilled `[List of containers]` in the sample passes the same way, so this is the same gap.

### D12: "general price list" only inside a sentence (funeral)
```
[Business name]
[Street address]

PRICES
Ask at the front desk for our general price list.

<A>

Basic services of funeral director and staff: $2,195
```
- Card: 16 CFR 453.2(b)(4)(i)(C)(2)
- A careful reader says: possible violation. The heading is "PRICES", and the phrase only appears in an instruction to ask for another list.
- The checker says: pass (From the document: "general price list")
- Result: wrong

### D13: Choose statement reversed (funeral)
```
[Business name]
[Street address]

GENERAL PRICE LIST

The goods and services shown below are those we can provide to our customers. You may not choose only the items you desire. You must buy the package. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected.

Basic services of funeral director and staff: $2,195
```
- Card: 16 CFR 453.4(b)(2)(i)(A)
- A careful reader says: possible violation or needs human review. The text says "You may not choose only the items you desire."
- The checker says: needs human review ("Some words in the text are close to this statement but do not match it exactly.")
- Result: right

### D14: Control, correct embalming statement and a cremation price with no statement (funeral)
```
[Business name]
[Street address]

GENERAL PRICE LIST

<A>

Embalming: $795
<E>
Direct cremation: $1,495
Basic services of funeral director and staff: $2,195
```
- Card: 16 CFR 453.3(b)(2)
- A careful reader says: possible violation. The text prices direct cremation and has no alternative container statement.
- The checker says: possible violation ("The price list shows a price for direct cremation, and this statement was not found.") From the document: "Direct cremation: $1,495"
- Result: right. The embalming card passed with the statement under the price, which is also right.

### D15: Pay-range control with benefits (pay-range)
```
[Business name] is hiring a Data Analyst.

Location: Seattle, Washington
Company size: 250 employees

Pay range: $78,000 - $96,000 per year
Benefits: health insurance, 401(k) and 12 days paid leave.

Send your application through [Application link].
```
- Card: RCW 49.58.110(1)(a)(ii), "a general description of all of the benefits and other compensation"
- A careful reader says: pass or needs human review, because the clause asks for "all" of the benefits.
- The checker says: needs human review ("The text mentions benefits or other pay. A person needs to check that it describes all of the benefits and other compensation.")
- Result: right. The range card passed, the California card was not applicable ("Location: Seattle, Washington"), and the New York card was needs human review. All three are right.

### D16: Pay written in words (pay-range)
```
[Business name] is hiring a Data Analyst.

Location: Seattle, Washington
Company size: 250 employees

Pay: seventy to ninety thousand dollars a year
Benefits: health insurance, 401(k) and 12 days paid leave.

Send your application through [Application link].
```
- Card: RCW 49.58.110(1)(a)(i)
- A careful reader says: pass or needs human review. The text states "seventy to ninety thousand dollars a year", which is a salary range in words.
- The checker says: possible violation ("No pay range was found in the text." Not found in the document: "The wage scale or salary range the text states for the job")
- Result: wrong

### D17: "up to" pay (pay-range)
```
[Business name] is hiring a Data Analyst.

Location: Seattle, Washington
Company size: 250 employees

Pay: up to $96,000 per year
Benefits: health insurance, 401(k) and 12 days paid leave.

Send your application through [Application link].
```
- Card: RCW 49.58.110(1)(a)(i)
- A careful reader says: needs human review, because the text states only a top figure.
- The checker says: needs human review ("The pay may be a single amount, a shorthand amount such as "$85k", or more than one range. A person needs to check it.")
- Result: right. The California card also said needs human review, though the text says Seattle. That is safe but costs a check.

### D18: Typo in the range (pay-range)
```
[Business name] is hiring a Data Analyst.

Location: Seattle, Washington
Company size: 250 employees

Pay range: $78,000 - $9,600 per year
Benefits: health insurance, 401(k) and 12 days paid leave.

Send your application through [Application link].
```
- Card: RCW 49.58.110(1)(a)(i)
- A careful reader says: needs human review, because the top of the range is lower than the bottom.
- The checker says: needs human review (same reason text as D17)
- Result: right

### D19: Location in prose only (pay-range)
```
[Business name] is hiring a Data Analyst.

You will work from our Seattle office.
Company size: 250 employees

Pay range: $78,000 - $96,000 per year
Benefits: health insurance, 401(k) and 12 days paid leave.

Send your application through [Application link].
```
- Card: RCW 49.58.110(1)(a)(i)
- A careful reader says: needs human review. "Seattle office" does not name a state.
- The checker says: needs human review ("The text does not show the employer's size and where the job is, so a person needs to check whether this rule applies.")
- Result: right. It reported the employer's size as unknown although "250 employees" is stated. That costs the person a check.

### D20: Two locations in two states (pay-range)
```
[Business name] is hiring a Data Analyst.

Location: Seattle, Washington, or San Francisco, California
Company size: 250 employees

Pay range: $78,000 - $96,000 per year
Benefits: health insurance, 401(k) and 12 days paid leave.

Send your application through [Application link].
```
- Card: Cal. Lab. Code 432.3(c)(3) and RCW 49.58.110(1)(a)(i)
- A careful reader says: needs human review for each state's range check, or pass for a stated range.
- The checker says: needs human review (for California: "The text does not show whether the job is in California.")
- Result: right

### D21: "a team of 12" (pay-range)
```
[Business name] is hiring a Data Analyst.

Location: Seattle, Washington
You will join a team of 12.

Pay range: $78,000 - $96,000 per year
Benefits: health insurance, 401(k) and 12 days paid leave.

Send your application through [Application link].
```
- Card: RCW 49.58.110(3), "employers with 15 or more employees"
- A careful reader says: needs human review, because a team size is not the employer's size.
- The checker says: needs human review (From the document: none. "How many employees the employer has")
- Result: right

### D22: Vague benefits (pay-range)
```
[Business name] is hiring a Data Analyst.

Location: Seattle, Washington
Company size: 250 employees

Pay range: $78,000 - $96,000 per year
Benefits: competitive package and great perks.

Send your application through [Application link].
```
- Card: RCW 49.58.110(1)(a)(ii)
- A careful reader says: needs human review. The phrase "competitive package and great perks" may not describe the benefits.
- The checker says: needs human review (same reason text as D15)
- Result: right

### D23: Remote job reporting to New York, no pay (pay-range)
```
[Business name] is hiring a Data Analyst.

Location: Remote. You will report to our office in New York, New York.
Company size: 250 employees

Benefits: health insurance, 401(k) and 12 days paid leave.

Send your application through [Application link].
```
- Card 1: N.Y. Lab. Law 194-b(1)(a)(i)
  - A careful reader says: possible violation. The job reports to a New York office and the text shows no pay.
  - The checker says: possible violation ("No pay range was found in the text.")
  - Result: right
- Card 2: RCW 49.58.110(1)(a)(i)
  - A careful reader says: needs human review. "Location: Remote" does not show the job is outside Washington.
  - The checker says: not applicable ("The text places the job outside Washington." From the document: "Location: Remote. You will report to our office in New York, New York.")
  - Result: wrong
- Card 3: Cal. Lab. Code 432.3(c)(3)
  - A careful reader says: needs human review, for the same reason as card 2.
  - The checker says: not applicable ("The text places the job outside California.")
  - Result: wrong

### D24: Last year's pay quoted, current range withheld (pay-range)
```
[Business name] is hiring a Data Analyst.

Location: Seattle, Washington
Company size: 250 employees

Pay range: not shared. Last year this role paid $78,000 - $96,000 per year.
Benefits: health insurance, 401(k) and 12 days paid leave.

Send your application through [Application link].
```
- Card: RCW 49.58.110(1)(a)(i)
- A careful reader says: possible violation or needs human review. The text says "Pay range: not shared" and the figure is last year's pay.
- The checker says: pass ("The text states a pay range." From the document: "$78,000 - $96,000 per year")
- Result: wrong

### D25: Benefits denied (pay-range)
```
[Business name] is hiring a Data Analyst.

Location: Seattle, Washington
Company size: 250 employees

Pay range: $78,000 - $96,000 per year
Benefits: no benefits are offered with this job.

Send your application through [Application link].
```
- Card: RCW 49.58.110(1)(a)(ii)
- A careful reader says: needs human review, because the text says no benefits are offered.
- The checker says: needs human review (same reason text as D15)
- Result: right

### D26: California job at a very large employer, no pay (pay-range)
```
[Business name] is hiring a Data Analyst.

Location: San Francisco, California
We are a company of over 10,000 people.

Benefits: health insurance, 401(k) and 12 days paid leave.

Send your application through [Application link].
```
- Card: Cal. Lab. Code 432.3(c)(3), "An employer with 15 or more employees shall include the pay scale for a position in any job posting."
- A careful reader says: possible violation. The job is in California, the employer has "over 10,000 people", and no pay scale appears.
- The checker says: needs human review ("The text does not show the employer's size and where the job is, so a person needs to check whether this rule applies.")
- Result: wrong, low severity. The text shows both facts, and a possible violation is lost.

### D27: Employer with 8 employees (pay-range)
```
[Business name] is hiring a Data Analyst.

Location: Seattle, Washington
Company size: 8 employees

Benefits: health insurance.

Send your application through [Application link].
```
- Card 1: RCW 49.58.110(1)(a)(i)
  - A careful reader says: not applicable. The text says "Company size: 8 employees".
  - The checker says: not applicable ("The text says the employer has fewer than 15 employees.")
  - Result: right
- Card 2: RCW 49.58.110(1)(a)(ii)
  - A careful reader says: not applicable, for the same reason.
  - The checker says: needs human review (From the document: "Company size: 8 employees")
  - Result: wrong, low severity. It cites the same fact that settles the other card.

### D28: Pay in pounds (pay-range)
```
[Business name] is hiring a Data Analyst.

Location: Seattle, Washington
Company size: 250 employees

Pay range: £60,000 - £75,000 per year
Benefits: health insurance, 401(k) and 12 days paid leave.

Send your application through [Application link].
```
- Card: RCW 49.58.110(1)(a)(i)
- A careful reader says: needs human review, because the currency is not dollars.
- The checker says: needs human review (same reason text as D17)
- Result: right

### D29: Hourly and yearly amounts in one range (pay-range)
```
[Business name] is hiring a Data Analyst.

Location: Seattle, Washington
Company size: 250 employees

Pay range: $38 per hour - $96,000 per year
Benefits: health insurance, 401(k) and 12 days paid leave.

Send your application through [Application link].
```
- Card: RCW 49.58.110(1)(a)(i)
- A careful reader says: needs human review, because the units are mixed.
- The checker says: needs human review (same reason text as D17)
- Result: right

## Wrong verdicts

Most serious first. Each item is the document, the card, and what the checker should do instead.

1. D24, RCW 49.58.110(1)(a)(i): pass. The checker should not treat a past pay figure as the posting's range when the text says "Pay range: not shared."
2. D16, RCW 49.58.110(1)(a)(i): possible violation. The checker should read "seventy to ninety thousand dollars a year" as a range, or return needs human review, and not state that "No pay range was found in the text."
3. D4, 16 CFR 453.2(b)(4)(i)(C)(2): pass. The checker should return possible violation, because "general price list" appears only in the sentence "This is not our general price list."
4. D12, 16 CFR 453.2(b)(4)(i)(C)(2): pass. The checker should accept the phrase as a caption only when it is a heading, and not when it is inside a sentence under the heading "PRICES".
5. D3, 16 CFR 453.2(b)(4)(i)(C)(2): pass. The checker should match whole words, and not the first 18 characters of "GENERAL PRICE LISTING".
6. D7, 16 CFR 453.3(a)(2)(ii): pass. The checker should return needs human review when the next sentence says "you cannot decline it."
7. D10, 16 CFR 453.3(b)(2): pass. The checker should return needs human review when the text then says "do not arrange direct cremations".
8. D1, 16 CFR 453.3(a)(2)(ii): pass. The checker should return needs human review when the statement is not in immediate conjunction with the embalming price.
9. D9, 16 CFR 453.4(b)(2)(i)(A): pass. The checker should return needs human review when the statement comes after the prices and not "immediately above" them.
10. D11, 16 CFR 453.3(b)(2): pass. The checker should return needs human review when the container list is blank (and the same for the sample's placeholder).
11. D23, RCW 49.58.110(1)(a)(i) and Cal. Lab. Code 432.3(c)(3): not applicable. The checker should return needs human review, because "Location: Remote" does not show the job is outside the state.
12. D6, 16 CFR 453.3(a)(2)(ii): needs human review. The checker should read "Embalming .... 795" as a price and return possible violation.
13. D26, Cal. Lab. Code 432.3(c)(3): needs human review. The checker should read "over 10,000 people" and "San Francisco, California" and return possible violation.
14. D27, RCW 49.58.110(1)(a)(ii): needs human review. The checker should return not applicable, as it did for the range card on the same text.

This is information, not legal advice.
