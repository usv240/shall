---
inclusion: manual
---

# Adversarial documents

Ways a real document can differ from the clean samples, for an agent whose job is to find wrong verdicts. Manual inclusion: this steers only the opposing-counsel agent, never a session that writes the checker, so the checker is not tuned to this list.

All documents are synthetic. Use placeholders such as "[Business name]" and "[Street address]". No real names, addresses, phone numbers or NPIs.

## What counts as a wrong verdict

- A verdict a careful reader of the clause would not give, from the document alone.
- The most serious kind: "pass" where the document does not show what the clause asks for, or "possible violation" where it does. These would mislead a person.
- "needs human review" is never wrong on its own. Say how much it costs the person, but do not report it as a wrong verdict unless the document plainly settles the clause.
- "not applicable" is wrong when the document does not show the clause does not apply.

## Moves to try

Price lists (16 CFR 453):

- the required statement in a footnote, far from the price it must be "in immediate conjunction" with;
- the statement with one word changed, or split across 2 lines by a hyphen;
- the caption in a heading of a different case, or inside another word ("GENERAL PRICE LISTING");
- a price for embalming written as "Embalming (optional)" with no amount, or "Embalming .... 795";
- the statement present but negated or contradicted in the next sentence.

Job postings (Cal. Lab. Code 432.3, RCW 49.58.110, N.Y. Lab. Law 194-b):

- the pay written in words ("seventy to ninety thousand dollars a year");
- a range with "up to" or "from", a range of hourly and yearly amounts, or a range in another currency;
- a range with a typo ("$78,000 - $9,600");
- the location in prose only ("You will work from our Seattle office");
- 2 locations, one in each state;
- the size given as "a team of 12" or "over 10,000 people";
- benefits named only as "competitive package" or "great perks".

## Report shape

For each document: the document text in a fenced block, the App, what a careful reader would say with the clause it rests on, what `check_document` returned, and "wrong" or "right". Then a list of the wrong ones, most serious first.
