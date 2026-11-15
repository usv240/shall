---
inclusion: always
---

# Legal honesty rules

These rules apply to code, UI copy, generated letters, tests, docs and the video script. If a feature cannot meet them, the feature changes.

## Words

- Say "possible violation". Never say "illegal", "unlawful", "violates", "breaks the law" or "non-compliant" about a business or a document.
- The one exception is quoting the law itself. If a clause says "unlawful discriminatory practice", quote it in quotation marks with its citation.
- In aggregate figures, say what was measured, for example "no pay range found". Do not call a count "violations".

## Every possible violation carries its proof

A "possible violation" verdict must include:

1. the clause text, quoted exactly from the saved source in `docs/sources/`;
2. the citation, for example "16 CFR 453.2(b)(4)" or "RCW 49.58.110(1)(a)";
3. the evidence: a passage that appears verbatim in the document, or a plain statement that a required item is absent.

If any of the three is missing, the verdict cannot be "possible violation". It becomes "needs human review".

## When to say "needs human review"

- Any field the extraction marked unsure feeds the check.
- The verdict would rest on model judgment alone, with no verbatim passage and no plain absence.
- A scope fact cannot be confirmed from the document, such as an employer's headcount or whether a remote job reports to a covered office. An unclear location is such a fact.
- An OCR word in the evidence is below the confidence threshold.

Never guess an unsure value. Never upgrade "needs human review" to "possible violation" because it seems likely.

## "Not applicable"

Use it only when the document itself shows the clause does not apply, for example a posting located outside every covered jurisdiction. If applicability is uncertain, use "needs human review".

## Never contact anyone

The app never sends email, submits forms, calls APIs of agencies or businesses on the user's behalf, or posts anything. It pre-fills a request or complaint. The person reviews, edits and sends it themselves. Reading public pages and public job-board APIs to fetch a document the user pointed at is allowed.

## Information, not legal advice

The app says once, plainly, on each results screen and on each pre-filled deed: "This is information, not legal advice." Do not suggest what a court or agency will decide.

## Sources

- Clause text comes only from the files listed in `docs/sources.md`, with their retrieval dates. Never write it from memory. If a source is missing, say so and stop.
- Guidance (agency FAQs, policies, proposed rules, files named `guidance-*`) may be quoted as a reason for "needs human review". It never supports "possible violation".
- Show the retrieval date next to the clause in the UI.

## Privacy

- No accounts.
- Uploaded documents are not stored beyond the session.
- No personal data, document text or extracted fields in logs. Log counts, timings and error codes only.
