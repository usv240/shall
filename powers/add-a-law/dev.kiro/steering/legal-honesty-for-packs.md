# Legal honesty for a new pack

The repository's `.kiro/steering/legal.md` is the rule. This file lists only what a pack author must check before calling a pack done. If the two ever differ, `legal.md` wins.

## Verdicts

- A check proposes one of 4 verdicts: pass, possible violation, needs human review, not applicable. Use these exact names in every text a person reads.
- A possible violation carries 3 things: the clause quoted from the saved source, its citation, and either a passage that appears word for word in the document or a plain statement that a required item is absent. If any is missing, the engine turns it into needs human review. Do not work around that.
- Propose not applicable only when the document itself shows the clause does not apply. If the law reaches further than the document can show (for example a job outside the state that reports to an office in the state), propose needs human review.
- Never upgrade needs human review to possible violation because it seems likely.

## Words

- Never write "illegal", "unlawful", "violates", "breaks the law" or "non-compliant" about a business or a document, in reasons, field descriptions, next steps or tests. The pack validator rejects them.
- Quote the law only inside quotation marks, word for word, with its citation.

## Sources

- Law means statutes, adopted regulations and enacted local laws. Agency FAQs, policies and proposed rules are guidance. Guidance files are named `guidance-*`, and a guidance clause may support needs human review but never possible violation.
- Clause text comes only from a file in `docs/sources/` that is listed with its SHA-256 in `docs/sources.md`. If the source cannot be fetched, say so and stop.

## Copy

- No emojis, no em dashes, no exclamation marks. Plain sentences, one idea each. Speak to the person as "you".
