---
inclusion: always
---

# Legal honesty rules

These rules apply to code, copy, letters, tests, docs and the video. If a feature cannot meet them, the feature changes.

## Words

- Say "possible violation". Never say "illegal", "unlawful", "violates", "breaks the law" or "non-compliant" about a business or a document.
- The one exception is quoting the law itself, in quotation marks with its citation.
- In aggregate figures, say what was measured, for example "no pay range found", never "violations".

## Every possible violation carries its proof

A "possible violation" verdict must include:

1. the clause text, quoted exactly from the saved source in `docs/sources/`;
2. the citation, for example "16 CFR 453.2(b)(4)" or "RCW 49.58.110(1)(a)";
3. the evidence: a passage that appears verbatim in the document, or a plain statement that a required item is absent.

If any is missing, the verdict becomes "needs human review".

## When to say "needs human review"

- Any field the extraction marked unsure feeds the check.
- The verdict would rest on model judgment alone, with no verbatim passage and no plain absence.
- A scope fact, such as headcount or work location, is neither shown by the document nor confirmed by the person.
- OCR confidence is too low for the evidence.

Never guess an unsure value. Never upgrade "needs human review" to "possible violation" because it seems likely.

## Facts the person confirms

A pack may ask a yes/no question about a scope fact, with no answer pre-selected. Every result and deed that relies on the answer says "You confirmed: <statement>". Headline scans never use confirmations.

## "Not applicable"

Use it only when the document shows the clause does not apply, or the person answered "no" to a scope question, worded as what they said. If applicability is uncertain, use "needs human review".

## Never contact anyone

The app never sends email, submits forms, calls agency or business APIs for the user, or posts anything. It pre-fills a request or complaint that the person reviews and sends themselves. Reading public pages and job-board APIs to fetch a document the user pointed at is allowed.

## Information, not legal advice

Each results screen and each deed says once: "This is information, not legal advice." Do not suggest what a court or agency will decide.

## Sources

- Clause text comes only from the files listed in `docs/sources.md`, with their retrieval dates. Never write it from memory. If a source is missing, say so and stop.
- Law means statutes and adopted regulations (and enacted local laws). Guidance means agency FAQs, policies and proposed rules, in files named `guidance-*`. Guidance may be quoted as a reason for "needs human review". It never supports "possible violation".
- Show the retrieval date next to the clause in the UI.

## Privacy

- No accounts.
- Uploaded documents are not stored beyond the session.
- Logs hold counts, timings and error codes only. No personal data, document text or fields.
