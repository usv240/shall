# Requirements: 01-rule-pack-format

## Introduction

A rule pack turns one law into checks a program can run against a document. This spec defines what a rule pack declares, how the Check_Engine runs it, the four verdicts it may return, and the proof each verdict must carry. It covers the skeleton only. Intake and extraction are in spec 02, deeds in spec 03, and the actual packs in specs 04 and 05.

The honesty rules in `.kiro/steering/legal.md` are binding here. Where this spec and that file differ, raise it as a question rather than pick one.

## Glossary

- **Rule_Pack**: a declaration of one law, or one jurisdiction's law, made of Clauses, Fields, Checks and Remedies, with an identifier and a version.
- **Clause**: one provision of law, with a Citation, its Quoted_Text, a Retrieval_Date and a reference to the saved source file in `docs/sources/` and its URL.
- **Citation**: the legal reference for a Clause, for example "16 CFR 453.2(b)(4)".
- **Quoted_Text**: the exact words of a Clause, taken from its saved source file.
- **Retrieval_Date**: the calendar date on which the source text was fetched.
- **Field**: a named item the pack needs from a document, for example "price of embalming" or "pay range".
- **Extraction_Result**: for each declared Field, a status of found, absent or unsure; for a found Field, a value and the passage of the Document it came from.
- **Document**: the text the intake produced for one document the person supplied.
- **Check**: a rule in a pack that reads declared Fields and the Document, implements one or more Clauses, and proposes a Verdict.
- **Verdict**: exactly one of Pass, Possible_Violation, Needs_Human_Review, Not_Applicable.
- **Evidence_Item**: either an Evidence_Passage or an Absence_Statement.
- **Evidence_Passage**: a string with its start and end offsets in the Document, which must appear in the Document verbatim.
- **Absence_Statement**: a plain statement that a named required Field is absent from the Document.
- **Model_Judgment**: a conclusion produced by the model that is not backed by an Evidence_Passage or an Absence_Statement.
- **Remedy**: a request to the business or a complaint to an agency that the pack offers, with the data it pre-fills.
- **Pack_Validator**: the skeleton component that accepts or rejects a Rule_Pack before use.
- **Check_Engine**: the skeleton component that runs every Check in a Rule_Pack and returns a Report.
- **Report**: the ordered list of Check results for one Document and one Rule_Pack.
- **Verbatim**: equal after Unicode NFC normalization and after collapsing each run of whitespace to one space. No other change is allowed.

## Requirements

### Requirement 1: Rule pack declaration

**User Story:** As a pack author, I want one declaration that holds everything a law needs, so that adding a law means writing one spec and one pack.

#### Acceptance Criteria

1. THE Rule_Pack SHALL declare an identifier, a human-readable name, the jurisdiction it covers, a version, and non-empty lists of Clauses, Fields, Checks and Remedies.
2. WHEN a Rule_Pack is loaded, THE Pack_Validator SHALL validate it before the Check_Engine may run it.
3. IF a Rule_Pack fails validation, THEN THE Pack_Validator SHALL reject the whole pack and return every failure found, each naming the item and the rule it breaks.
4. THE Pack_Validator SHALL reject a Rule_Pack in which two Clauses, two Fields, two Checks or two Remedies share an identifier.

### Requirement 2: Clauses

**User Story:** As a person checking a document, I want each clause shown with its citation, exact words and date, so that I can see the law the app relied on.

#### Acceptance Criteria

1. THE Rule_Pack SHALL declare for each Clause an identifier, a Citation, its Quoted_Text, a Retrieval_Date, the path of its saved source file under `docs/sources/` and the source URL.
2. THE Pack_Validator SHALL reject a Clause whose Quoted_Text does not appear Verbatim in the saved source file it names.
3. THE Pack_Validator SHALL reject a Clause whose Retrieval_Date is not a valid calendar date or is later than the date of validation.
4. THE Pack_Validator SHALL reject a Clause whose Citation or Quoted_Text is empty.

### Requirement 3: Fields and extraction results

**User Story:** As a pack author, I want to declare the fields my checks need, so that extraction reads exactly those and marks what it is unsure of.

#### Acceptance Criteria

1. THE Rule_Pack SHALL declare for each Field an identifier, a value type and a plain description the extractor can follow.
2. THE Check_Engine SHALL accept an Extraction_Result only if it gives exactly one status of found, absent or unsure for every Field the pack declares.
3. IF an Extraction_Result gives a Field the status found, THEN THE Check_Engine SHALL require a value and a source passage that appears Verbatim in the Document, and SHALL treat the Field as unsure when either is missing.
4. THE Check_Engine SHALL give a Check access only to the Fields that Check declares it reads.

### Requirement 4: Checks

**User Story:** As a pack author, I want each check tied to the clauses it implements and the fields it reads, so that every result traces back to the law.

#### Acceptance Criteria

1. THE Rule_Pack SHALL declare for each Check an identifier, the identifiers of the Clauses it implements, the identifiers of the Fields it reads, and the Verdicts it can propose.
2. WHEN a Check runs, THE Check SHALL propose exactly one Verdict together with its Evidence_Items and a plain reason.
3. WHEN a Check proposes a Verdict, THE Check SHALL mark whether the proposal rests on Model_Judgment.

### Requirement 5: Remedies

**User Story:** As a person checking a document, I want the pack to offer the request or complaint the law provides, pre-filled, so that I can review it and send it myself.

#### Acceptance Criteria

1. THE Rule_Pack SHALL declare for each Remedy an identifier, its kind (request to the business or complaint to an agency), the recipient, the Clauses it relies on, and the Report data and Fields it pre-fills.
2. WHERE an agency publishes its own complaint form, THE Rule_Pack SHALL declare that form's official URL for the Remedy.
3. THE Rule_Pack format SHALL NOT include any means to send, submit or post a Remedy.
4. THE Pack_Validator SHALL reject a Remedy that relies on a Clause, or pre-fills a Field, that the pack does not declare.

### Requirement 6: The four verdicts

**User Story:** As a person checking a document, I want every check to end in one clear verdict, so that I know what the app found and what it could not decide.

#### Acceptance Criteria

1. THE Check_Engine SHALL return exactly one Verdict for each Check in the Rule_Pack, from the set Pass, Possible_Violation, Needs_Human_Review and Not_Applicable.
2. THE Check_Engine SHALL return Pass only when the Check proposed Pass and the result carries at least one Evidence_Item.
3. THE Check_Engine SHALL return Not_Applicable only when the Check proposed Not_Applicable and the result carries at least one Evidence_Passage showing why the Clause does not apply.
4. THE Check_Engine SHALL return Possible_Violation only when the result meets every criterion of Requirement 7.
5. WHEN the Check_Engine returns Needs_Human_Review, THE Check_Engine SHALL state the reason, from: unsure Field, Model_Judgment only, missing or invalid evidence, scope fact not confirmed by the Document, or Check error.
6. IF a proposed Verdict does not meet the conditions for that Verdict, THEN THE Check_Engine SHALL return Needs_Human_Review instead.

### Requirement 7: Proof for a possible violation

**User Story:** As a person checking a document, I want every possible violation to show the clause, the citation and the evidence, so that I never rely on the app's word alone.

#### Acceptance Criteria

1. WHEN the Check_Engine returns Possible_Violation, THE result SHALL include the identifier, Citation, Quoted_Text and Retrieval_Date of at least one Clause the Check implements, copied unchanged from the Rule_Pack.
2. WHEN the Check_Engine returns Possible_Violation, THE result SHALL include at least one Evidence_Item.
3. THE Check_Engine SHALL accept an Evidence_Passage only if the text at its offsets in the Document is Verbatim equal to the passage.
4. THE Check_Engine SHALL accept an Absence_Statement only if it names a Field the Check reads and the Extraction_Result gives that Field the status absent.
5. IF a Possible_Violation result lacks any item in criteria 1 to 4, THEN THE Check_Engine SHALL return Needs_Human_Review with the reason "missing or invalid evidence".

### Requirement 8: Model judgment and unsure fields

**User Story:** As a person checking a document, I want anything the model alone decided to go to a human, so that the app never accuses a business on a model's say-so.

#### Acceptance Criteria

1. IF any Field a Check reads has the status unsure, THEN THE Check_Engine SHALL return Needs_Human_Review for that Check.
2. IF a Check marks its proposed Verdict as resting on Model_Judgment, THEN THE Check_Engine SHALL return Needs_Human_Review for that Check.
3. THE Check_Engine SHALL NOT change a Check's proposed Verdict to Possible_Violation, Pass or Not_Applicable. It SHALL either keep the proposed Verdict or return Needs_Human_Review.

### Requirement 9: Clause and check traceability

**User Story:** As a judge reading the repo, I want every clause to map to a check and every check to a clause, so that no law text is ignored and no check is invented.

#### Acceptance Criteria

1. THE Pack_Validator SHALL reject a Rule_Pack in which any Clause is not implemented by at least one Check.
2. THE Pack_Validator SHALL reject a Rule_Pack in which any Check implements no Clause, or names a Clause the pack does not declare.
3. THE Pack_Validator SHALL reject a Rule_Pack in which any Check reads a Field the pack does not declare.
4. THE Pack_Validator SHALL produce, for an accepted pack, a table from each Clause to its Checks and from each Check to its Clauses.

### Requirement 10: Running a pack

**User Story:** As a person checking a document, I want the same document to give the same report every time, with no accusing words, so that I can trust and share it.

#### Acceptance Criteria

1. WHEN the Check_Engine runs a validated Rule_Pack on a Document and an Extraction_Result, THE Check_Engine SHALL return a Report with one result per Check, in the pack's declared order, together with the pack identifier and version.
2. THE Check_Engine SHALL return the same Report for the same Rule_Pack, Document and Extraction_Result.
3. IF a Check throws an error or exceeds its time limit, THEN THE Check_Engine SHALL return Needs_Human_Review for that Check with the reason "Check error" and SHALL continue with the remaining Checks.
4. THE Check_Engine SHALL NOT place the words "illegal", "unlawful", "violates", "breaks the law" or "non-compliant" in any text it generates, outside Quoted_Text and Evidence_Passages.
5. THE Check_Engine SHALL NOT log Document text, Field values or Evidence_Passages.

## Correctness properties

Each property holds for every validated Rule_Pack, Document and Extraction_Result the generators can produce, and for every registered pack. Each becomes one fast-check property (see `.kiro/steering/testing.md`).

- **P1. One verdict per check.** A Report has exactly one result per Check in the pack, in declared order, and each result's Verdict is one of the four. (R6.1, R10.1)
- **P2. Possible violations carry their clause.** Every Possible_Violation result names a Clause that the Check implements, and its Citation, Quoted_Text and Retrieval_Date are equal to that Clause's values in the pack. (R7.1)
- **P3. Evidence is verbatim.** For every Evidence_Passage on any result, the Document text at its offsets is Verbatim equal to the passage. (R3.3, R7.3)
- **P4. Absence is confirmed absence.** Every Absence_Statement names a Field the Check reads, and that Field's status in the Extraction_Result is absent, not unsure or found. (R7.4)
- **P5. No verdict without evidence.** Every result whose Verdict is Pass, Possible_Violation or Not_Applicable carries at least one accepted Evidence_Item, and every Not_Applicable result carries at least one Evidence_Passage. (R6.2, R6.3, R7.2)
- **P6. Unsure means review.** If any Field a Check reads is unsure, that Check's Verdict is Needs_Human_Review, whatever the Check proposed. (R8.1, R3.3)
- **P7. Model judgment means review.** If a Check marks its proposal as resting on Model_Judgment, its Verdict is Needs_Human_Review. (R8.2)
- **P8. Downgrade only.** For every Check, the final Verdict equals the proposed Verdict or is Needs_Human_Review. Removing any Evidence_Item from a Possible_Violation proposal never yields a Verdict other than Possible_Violation or Needs_Human_Review, and removing all of them yields Needs_Human_Review. (R6.6, R7.5, R8.3)
- **P9. Review always has a reason.** Every Needs_Human_Review result states one reason from the list in R6.5. (R6.5)
- **P10. Pack integrity.** The Pack_Validator accepts a pack only if every Clause is implemented by at least one Check, every Check implements at least one declared Clause, every Field a Check reads is declared, every Remedy relies only on declared Clauses and Fields, and no two items of one kind share an identifier. Removing any one of these links from an accepted pack makes it rejected, with a failure that names the item. (R1.3, R1.4, R5.4, R9.1, R9.2, R9.3)
- **P11. Clause text matches its source.** For an accepted pack, each Clause's Quoted_Text appears Verbatim in the saved source file it names. Changing any one word of a Quoted_Text makes the pack rejected. (R2.2)
- **P12. Deterministic, total and plain.** Running the Check_Engine twice on the same inputs gives equal Reports. A Check that throws gives Needs_Human_Review with the reason "Check error" and the other Checks still return results. No generated text outside Quoted_Text and Evidence_Passages contains a forbidden word from R10.4. (R10.2, R10.3, R10.4)

Requirements without a property are covered by example tests: R1.1, R1.2, R2.1, R2.3, R2.4, R3.1, R3.2, R3.4, R4.1 to R4.3, R5.1 to R5.3, R6.4, R9.4 and R10.5.
