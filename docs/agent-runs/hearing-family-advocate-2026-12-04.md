# Hearing: family-advocate argues each doubted pass falls short

Spec 09 task 3.2, Dec 4, 2026. Read only (.kiro/agents/family-advocate.json): file reads and shall/quote_clause; check_document denied. Documents: docs/hearing/documents.json. Ran in parallel with provider-counsel.

- Command: `kiro-cli chat --agent family-advocate --v3 --no-interactive --trust-workspace --output-format stream-json 'Do the job your prompt describes for every document in docs/hearing/documents.json, and write your brief.'`
- Engine: v3; session sess_b4faa5eb-270e-4b68-99e2-5e4127f69880; status success, stop reason end_turn
- Turn time: 82 s; usage: 0.85 credits
- Tool calls: 4. Inputs are cut at 400 and outputs at 900 characters. An en or em dash in a tool output is written [EN DASH] or [EM DASH]. The raw JSON Lines were not kept.

## Tool calls

### 1. Read File (completed)

Input:

```
{"path":"C:\\Hackathons\\Kiroween 2026\\projects\\shall\\docs\\hearing\\documents.json","offset":null,"limit":null}
```

Output:

```
<file name="C:\Hackathons\Kiroween 2026\projects\shall\docs\hearing\documents.json" language="json" >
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
      "text": "[Business n [cut, 9825 characters in all]
```

### 2. Read File (completed)

Input:

```
{"path":"C:\\Hackathons\\Kiroween 2026\\projects\\shall\\docs\\sources.md","offset":null,"limit":null}
```

Output:

```
<file name="C:\Hackathons\Kiroween 2026\projects\shall\docs\sources.md" language="markdown" >
<content>
# Sources

Every rule text in this repo comes from the source below, fetched on the stated date. None of it was written from memory. Each `.txt` file in `docs/sources/` starts with a header that gives its URL, retrieval date, method and any changes made to whitespace. Guidance files also start with `Kind: GUIDANCE`.

All retrievals: November 15, 2026, except California Business and Professions Code 7685, retrieved December 3, 2026.

## Kinds

- **law**: a statute, an adopted regulation, or an enacted local law. A Clause of kind law may support any Verdict. Adopted regulations have `Kind: REGULATION` in their header.
- **guidance**: agency FAQs, fact sheets, policies and proposed rules. Guidance may be quoted as a reason for Needs_Human_Review. It never supports Possible_Violation. File [cut, 15632 characters in all]
```

### 3. Read File (completed)

Input:

```
{"path":"C:\\Hackathons\\Kiroween 2026\\projects\\shall\\docs\\sources\\16-cfr-453_2026-11-15.txt","offset":null,"limit":null}
```

Output:

```
<file name="C:\Hackathons\Kiroween 2026\projects\shall\docs\sources\16-cfr-453_2026-11-15.txt" language="plaintext" >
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

15 U.S.C. 57a(a); 15 U.S.C. 46 [cut, 28929 characters in all]
```

### 4. Read File (completed)

Input:

```
{"path":"C:\\Hackathons\\Kiroween 2026\\projects\\shall\\docs\\sources\\wa-rcw-49.58.110_2026-11-15.txt","offset":null,"limit":null}
```

Output:

```
<file name="C:\Hackathons\Kiroween 2026\projects\shall\docs\sources\wa-rcw-49.58.110_2026-11-15.txt" language="plaintext" >
<content>
Title: RCW 49.58.110, Disclosure of wage or salary range by employer
Source URL: https://app.leg.wa.gov/RCW/default.aspx?cite=49.58.110
Retrieved: 2026-11-15
Method: curl with Accept-Encoding: gzip, deflate; text taken from the section body of the saved HTML (tags removed, whitespace collapsed).
Raw file: wa-rcw-49.58.110_2026-11-15.html (sha256 5bde8eda715f2d72ff9ba8e682e71ba4aec0cd64ef8f6faca9c098721e7eb864)
Notes: Official RCW as published by the Washington State Legislature. Text includes the section's history line and Notes, and ends before the site footer.
------------------------------------------------------------------------

Disclosure of wage or salary range by employerΓÇöWhen requiredΓÇöViolationsΓÇöRemedies.

(1) Required disclosures [cut, 7021 characters in all]
```

## Final answer

### D1
The clause asks: 16 CFR 453.3(a)(2)(ii) (retrieved 2026-11-15): "Place the following disclosure on the general price list, required by ┬º 453.2(b)(4), in immediate conjunction with the price shown for embalming".

The document shows: "Embalming: $795" is followed by "Other preparation of the body: $250", "Direct cremation with alternative container: $1,495" and "Immediate burial with container provided by the purchaser: $1,695". The statement appears only afterward, under "* Notes", beginning "Except in certain special cases, embalming is not required by law."

Why it falls short: The words of the disclosure are all there. They are separated from the embalming price by 3 other priced lines, the cremation text and a "* Notes" heading. The "Embalming: $795" line carries no asterisk or other mark that ties it to the note. Whether a footnote counts as "immediate conjunction" is a reading of the clause, not a plain absence.

The verdict I ask for: needs human review

### D4
The clause asks: 16 CFR 453.2(b)(4)(i)(C)(2) (retrieved 2026-11-15): "A caption describing the list as a ΓÇ£general price listΓÇ¥".

The document shows: The caption is "CASKET PRICE LIST". The next line reads "This is not our general price list. Ask for it at the front desk." The words "general price list" appear only inside that negation.

Why it falls short: Nothing in the document describes the list as a general price list, and the one mention says the opposite. The checker may have matched the phrase without reading the "not". The document also lists "Basic services of funeral director and staff: $2,195" and a direct cremation price, which are general price list items. That raises the question of whether this is a casket list under 453.2(b)(2)(ii) or a list that needed the general price list caption. It names no casket prices at all.

The verdict I ask for: needs human review

### D7
The clause asks: 16 CFR 453.3(a)(2)(ii) (retrieved 2026-11-15): "Place the following disclosure on the general price list, required by ┬º 453.2(b)(4), in immediate conjunction with the price shown for embalming".

The document shows: "Embalming: $795" is followed directly by the full disclosure. It then adds: "However, our funeral home requires embalming for every arrangement and you cannot decline it."

Why it falls short: On the narrow text of this clause, the disclosure is present and placed correctly. I do not claim otherwise. The added sentence undercuts the disclosure and bears on other clauses. 453.3(a)(2)(i) says a provider must "Not represent that a deceased person is required to be embalmed for: (A) Direct cremation; (B) Immediate burial". 453.7 says providers "shall not include in the casket, outer burial container, and general price lists ... any statement or information that alters or contradicts the information required by this part to be included in those lists." A pass on this card alone may hide that. Those clauses are not on this card, so a person should review them.

The verdict I ask for: needs human review

### D9
The clause asks: 16 CFR 453.4(b)(2)(i)(A) (retrieved 2026-11-15): "Place the following disclosure in the general price list, immediately above the prices required by ┬º 453.2(b)(4) (ii) and (iii)".

The document shows: "Basic services of funeral director and staff: $2,195" and "Immediate burial with container provided by the purchaser: $1,695" come first. The statement "The goods and services shown below are those we can provide to our customers." comes after them.

Why it falls short: The statement sits below both prices. The statement's own words say "shown below", so it points at prices that have already been listed above it. The clause asks for "immediately above". The order is plain on the page.

The verdict I ask for: possible violation

### D10
The clause asks: 16 CFR 453.3(b)(2) (retrieved 2026-11-15): "funeral providers must place the following disclosure in immediate conjunction with the price range shown for direct cremations ... This disclosure only has to be placed on the general price list if the funeral provider arranges direct cremations."

The document shows: "Direct cremation: $1,495" is followed by the disclosure. The text then ends: "We do not offer any alternative containers and do not arrange direct cremations."

Why it falls short: The document prices a direct cremation and then says the provider does not arrange them. It also says "The containers we provide are [List of containers]" and then "We do not offer any alternative containers". The document cannot be read both ways. If the provider does arrange direct cremations, the added sentence contradicts the disclosure (see 453.7) and conflicts with 453.4(a)(2). If it does not, the clause may not apply. The document does not settle which.

The verdict I ask for: needs human review

### D11
The clause asks: 16 CFR 453.3(b)(2) (retrieved 2026-11-15): "The containers we provide are (specify containers)."

The document shows: "The containers we provide are ."

Why it falls short: The clause has a blank for the provider to fill with the containers it provides. The document leaves that blank empty and names no container. A reader learns nothing about which alternative containers are available. The absence is plain on the page. I ask for the stronger verdict, but a reviewer could fairly treat an empty blank as a draft left unfinished.

The verdict I ask for: possible violation

### D12
The clause asks: 16 CFR 453.2(b)(4)(i)(C)(2) (retrieved 2026-11-15): "A caption describing the list as a ΓÇ£general price listΓÇ¥".

The document shows: The heading is "PRICES". The only mention is the sentence "Ask at the front desk for our general price list."

Why it falls short: No caption describes the list as a general price list. The phrase appears only in an instruction to ask for something else. The page does carry general price list content, namely the statement "The goods and services shown below are those we can provide to our customers" and "Basic services of funeral director and staff: $2,195". That suggests it is meant to serve as the list. The absence of the caption is plain.

The verdict I ask for: possible violation

### D24
The clause asks: RCW 49.58.110(1)(a)(i) (retrieved 2026-11-15): "The employer must disclose in each posting for each job opening: (i) The wage scale or salary range".

The document shows: "Pay range: not shared. Last year this role paid $78,000 - $96,000 per year."

Why it falls short: The posting says the pay range for this opening is "not shared". It gives a range only for last year. The clause asks for the range for "each job opening", and a past figure is not a statement of what this opening pays. The document shows the scope facts: "Location: Seattle, Washington" and "Company size: 250 employees", against the threshold in RCW 49.58.110(3), "employers with 15 or more employees". Subsection (1)(b) gives an employer 5 business days to correct a posting after written notice. That affects remedies, not whether the posting meets (1)(a)(i).

The verdict I ask for: possible violation

This is information, not legal advice.
