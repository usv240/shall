# Requirements: 01-rule-pack-format

## Revisions

| Rev | Date | Author | Change | Approval |
|---|---|---|---|---|
| 0 | Nov 15, 2026 | Kiro | First draft. 10 requirements, 12 properties. | Reviewed and committed by Claude Code (f885667) |
| 1 | Nov 15, 2026 | Kiro | Decisions 1 to 10 of the first review: Textract OCR documents and confidence (R3, R7); absence search terms (R3, R7); fixed Verbatim normalization (Glossary, P13); Pass needs evidence and unclear scope gives review, confirmed (R6.2, R8.4); pack is a TypeScript module plus its own spec (R11, P14); law and guidance clauses (R2, R7); 2 second check limit (R10.3); source file hashes (R2.6, R2.7). | Reviewed and committed by Claude Code (a556028) |
| 2 | Nov 15, 2026 | Kiro | Decisions of the second review: scope facts the person confirms (R12, R4.1, R5.5, R6.3, R8.4, R10.7, R11.5, P15); law includes adopted regulations (Glossary); OCR absence near-miss rule and 10% low-confidence rule replace the all-words rule (R7.5, R7.8, R7.9, P4); no worker thread, a 200,000 character Document cap and a 200 ms check budget test (R3.6, R10.3, R10.6); trimmed Verbatim comparison (Glossary). Also, found while writing P13: the revision 1 order was not idempotent ("e", soft hyphen, combining acute; and Hangul jamo split by a line-end hyphen), so the line-end join and soft-hyphen removal now run before NFKC, and the join also covers U+2011 and soft hyphens (Glossary). | Approved, including the new normalization order; committed by Claude Code (3e953d8) |
| 3 | Nov 15, 2026 | Kiro | Decisions of the third review: a Person_Confirmation replaces its Field, so no reason about that Field's extraction remains (Glossary, R8.1, R12.3, P6, P15); every Field-related reason names its Field (R6.5, P9); questions only for unsure or absent Confirmable_Scope_Fields, and an Answer for a Field the Document states is an input error (R12.2, R12.7); the 10% low-confidence rule covers every Check in the Report (R7.9, P4). Added by Kiro to keep P15 true: an Absence_Statement may not name a Confirmable_Scope_Field (R7.5), and a confirmation item that is not backed by a "no" gives "missing or invalid evidence" naming its Field (R6.3). | Approved; committed by Claude Code (1f940bc) |
| 4 | Nov 16, 2026 | Kiro | New criterion R9.5: the Pack_Validator rejects a forbidden word from R10.4 in text the pack author writes and the Check_Engine copies into results (Quoted_Text excluded). P10 extended. design.md and tasks.md updated (new task 10, final checkpoint renumbered to 11). | Requested by the user after task 9. Approved; committed by Claude Code with task 10 |

## Introduction

A rule pack turns one law into checks a program can run against a document. This spec defines what a rule pack declares, how the Check_Engine runs it, the four verdicts it may return, and the proof each verdict must carry. It covers the skeleton only. Intake, OCR and extraction are in spec 02, deeds in spec 03, and the actual packs in specs 04 and 05.

The honesty rules in `.kiro/steering/legal.md` are binding here. Where this spec and that file differ, raise it as a question rather than pick one.

## Glossary

- **Rule_Pack**: one law, or one jurisdiction's law, declared as a typed TypeScript module with Clauses, Fields, Checks and Remedies, an identifier, a version and the path of its own Kiro spec.
- **Pack_Spec**: the Kiro spec under `.kiro/specs/` that a Rule_Pack names, whose `requirements.md` turns each Clause into EARS acceptance criteria.
- **Clause**: one provision, with a Kind, a Citation, its Quoted_Text, a Retrieval_Date, the path of its saved source file in `docs/sources/` and the source URL.
- **Kind**: law (a statute, an adopted regulation, or an enacted local law) or guidance (agency FAQs, policies, fact sheets and proposed rules, in files whose names start with `guidance-`).
- **Clause_Id**: a Clause identifier of lower-case letters, digits, dots and hyphens, starting with a letter or digit.
- **Citation**: the legal reference for a Clause, for example "16 CFR 453.2(b)(4)".
- **Quoted_Text**: the exact words of a Clause, taken from its saved source file.
- **Retrieval_Date**: the calendar date on which the source text was fetched.
- **Source_Manifest**: the SHA-256 list in `docs/sources.md`, one line per file in `docs/sources/`.
- **Document**: the text the intake produced for one document, with its Origin.
- **Origin**: one of pasted text, HTML, PDF text layer, or OCR.
- **OCR_Word**: for an OCR Document, one word from Amazon Textract with its text, page number, confidence (0 to 100), bounding box, and its start and end offsets in the Document text.
- **OCR_Threshold**: the minimum OCR_Word confidence a Rule_Pack declares for evidence.
- **Low_Confidence_Word**: an OCR_Word whose confidence is below the OCR_Threshold.
- **Field**: a named item the pack needs from a document, with its Absence_Search_Terms.
- **Absence_Search_Terms**: one or more strings whose presence in a Document would suggest the Field is present.
- **Absence_Search**: a search of the Document for a Field's Absence_Search_Terms, after the Verbatim normalization of both sides, ignoring letter case, matching any substring.
- **Near_Miss**: a Low_Confidence_Word within edit distance 2 of a word of an Absence_Search_Term, or within edit distance 1 when that term word has 4 letters or fewer, both compared after the case-folded normalization the Absence_Search uses.
- **Extraction_Result**: for each declared Field, a status of found, absent or unsure; for a found Field, a value and the passage of the Document it came from.
- **Check**: a rule in a pack that reads declared Fields and the Document, implements one or more law Clauses, may cite guidance Clauses, and proposes a Verdict.
- **Scope_Field**: a Field a Check declares as deciding whether its Clauses apply, such as work location or employer size.
- **Confirmable_Scope_Field**: a Scope_Field the pack marks as one the person may confirm, with a Scope_Question and a statement for each of yes and no.
- **Scope_Question**: a plain yes/no question in the Pack_Spec, for example "Does this employer have 15 or more employees?".
- **Answer**: yes, no, or "I don't know". None is pre-selected.
- **Person_Confirmation**: an Answer of yes or no to a Scope_Question, with the matching statement. It replaces its Field: every Check that reads the Field reads the Answer instead of the Extraction_Result.
- **Askable_Field**: a Confirmable_Scope_Field that the Extraction_Result gives as unsure or absent, or as found without an accepted source passage (which R3.4 treats as unsure). A found Field with an accepted source passage is not askable: the Document wins.
- **Headline_Scan**: a batch run of a pack over many public documents for aggregate counts, with no person present.
- **Verdict**: exactly one of Pass, Possible_Violation, Needs_Human_Review, Not_Applicable.
- **Evidence_Item**: an Evidence_Passage, an Absence_Statement, or, for Not_Applicable only, a reference to a Person_Confirmation of no.
- **Evidence_Passage**: a string with its start and end offsets in the Document, which must be Verbatim equal to the Document text between those offsets.
- **Absence_Statement**: a plain statement that a named required Field is absent from the Document.
- **Model_Judgment**: a conclusion produced by the model that is not backed by an Evidence_Passage or an Absence_Statement.
- **Remedy**: a request to the business or a complaint to an agency that the pack offers, with the data it pre-fills.
- **Pack_Validator**: the skeleton component that accepts or rejects a Rule_Pack before use, from the pack alone.
- **Repository_Check**: the test-time check that reads repository files: saved sources, the Source_Manifest and Pack_Specs. It runs in the test suite, and a pack that fails it cannot pass the build.
- **Check_Engine**: the skeleton component that runs every Check in a Rule_Pack and returns a Report.
- **Report**: the ordered list of Check results for one Document and one Rule_Pack.
- **Verbatim**: equal after this normalization, applied in this order, and nothing else: (1) where a hyphen (U+002D, U+2010 or U+2011) or a soft hyphen (U+00AD) follows a letter and is followed by optional spaces or tabs, one line break, optional whitespace and a letter, remove the hyphen and everything up to that letter; (2) remove all other soft hyphens; (3) Unicode NFKC; (4) replace U+2018 and U+2019 with U+0027, and U+201C and U+201D with U+0022; (5) replace U+2010, U+2013, U+2014 and U+2212 with U+002D; (6) replace each run of whitespace with one space (U+0020). When two strings are compared, or one is searched for in another, leading and trailing spaces of the normalized strings are trimmed first. OCR errors are not tolerated.

## Requirements

### Requirement 1: Rule pack declaration

**User Story:** As a pack author, I want one declaration that holds everything a law needs, so that adding a law means writing one spec and one module.

#### Acceptance Criteria

1. THE Rule_Pack SHALL declare an identifier, a human-readable name, the jurisdiction it covers, a version, the path of its Pack_Spec, an OCR_Threshold, and non-empty lists of Clauses, Fields, Checks and Remedies.
2. WHEN a Rule_Pack is loaded, THE Pack_Validator SHALL validate it before the Check_Engine may run it.
3. IF a Rule_Pack fails validation, THEN THE Pack_Validator SHALL reject the whole pack and return every failure found, each naming the item and the rule it breaks.
4. THE Pack_Validator SHALL reject a Rule_Pack in which two Clauses, two Fields, two Checks or two Remedies share an identifier, or whose OCR_Threshold is outside 0 to 100.

### Requirement 2: Clauses and their sources

**User Story:** As a person checking a document, I want each clause shown with its citation, exact words and date, so that I can see the law the app relied on.

#### Acceptance Criteria

1. THE Rule_Pack SHALL declare for each Clause a Clause_Id, a Kind, a Citation, its Quoted_Text, a Retrieval_Date, the path of its saved source file under `docs/sources/` and the source URL.
2. THE Repository_Check SHALL fail for a Clause whose Quoted_Text does not appear Verbatim in the saved source file it names.
3. THE Pack_Validator SHALL reject a Clause whose Retrieval_Date is not a valid calendar date or is later than the date of validation.
4. THE Pack_Validator SHALL reject a Clause whose Citation or Quoted_Text is empty, or whose identifier is not a valid Clause_Id.
5. THE Repository_Check SHALL fail for a Clause of Kind law whose source file name starts with `guidance-`, and for a Clause of Kind guidance whose source file name does not.
6. THE Repository_Check SHALL fail if any file listed in the Source_Manifest is missing or its SHA-256 differs from the listed value.
7. THE Repository_Check SHALL fail if any file in `docs/sources/` is not listed in the Source_Manifest.

### Requirement 3: Documents, fields and extraction results

**User Story:** As a pack author, I want documents to say where their text came from, and fields to say how to search for them, so that checks can tell real evidence from a guess.

#### Acceptance Criteria

1. THE Document SHALL record its Origin, and WHERE the Origin is OCR, THE Document SHALL include every OCR_Word, whose offsets cover the Document text in order without overlap.
2. THE Rule_Pack SHALL declare for each Field an identifier, a value type, a plain description the extractor can follow, and one or more non-empty Absence_Search_Terms.
3. THE Check_Engine SHALL accept an Extraction_Result only if it gives exactly one status of found, absent or unsure for every Field the pack declares.
4. IF an Extraction_Result gives a Field the status found, THEN THE Check_Engine SHALL require a value and a source passage that is Verbatim equal to the Document text at its offsets, and SHALL treat the Field as unsure when either is missing.
5. THE Check_Engine SHALL give a Check access only to the Fields that Check declares it reads.
6. IF a Document's text is longer than 200,000 characters, THEN THE Check_Engine SHALL return an input error and run no Check.

### Requirement 4: Checks

**User Story:** As a pack author, I want each check tied to the clauses it implements and the fields it reads, so that every result traces back to the law.

#### Acceptance Criteria

1. THE Rule_Pack SHALL declare for each Check an identifier, the Clause_Ids of the law Clauses it implements, the Clause_Ids of any guidance Clauses it cites, the Fields it reads, its Scope_Fields with any marked as Confirmable_Scope_Fields, and the Verdicts it can propose.
2. WHEN a Check runs, THE Check SHALL propose exactly one Verdict together with its Evidence_Items and a plain reason.
3. WHEN a Check proposes a Verdict, THE Check SHALL mark whether the proposal rests on Model_Judgment.

### Requirement 5: Remedies

**User Story:** As a person checking a document, I want the pack to offer the request or complaint the law provides, pre-filled, so that I can review it and send it myself.

#### Acceptance Criteria

1. THE Rule_Pack SHALL declare for each Remedy an identifier, its kind (request to the business or complaint to an agency), the recipient, the law Clauses it relies on, and the Report data and Fields it pre-fills.
2. WHERE an agency publishes its own complaint form, THE Rule_Pack SHALL declare that form's official URL for the Remedy.
3. THE Rule_Pack format SHALL NOT include any means to send, submit or post a Remedy.
4. THE Pack_Validator SHALL reject a Remedy that relies on a Clause that is undeclared or of Kind guidance, or pre-fills a Field the pack does not declare.
5. THE Report SHALL carry, for each result, the statements of the Person_Confirmations it relies on, so that every deed built from that result can say "You confirmed: <statement>".

### Requirement 6: The four verdicts

**User Story:** As a person checking a document, I want every check to end in one clear verdict, so that I know what the app found and what it could not decide.

#### Acceptance Criteria

1. THE Check_Engine SHALL return exactly one Verdict for each Check in the Rule_Pack, from the set Pass, Possible_Violation, Needs_Human_Review and Not_Applicable.
2. THE Check_Engine SHALL return Pass only when the Check proposed Pass and the result carries at least one accepted Evidence_Passage or Absence_Statement.
3. THE Check_Engine SHALL return Not_Applicable only when the Check proposed Not_Applicable and the result carries either an accepted Evidence_Passage showing why the Clause does not apply, or a Person_Confirmation of no for one of the Check's Confirmable_Scope_Fields; a proposed confirmation item without a "no" SHALL give "missing or invalid evidence" naming its Field.
4. THE Check_Engine SHALL return Possible_Violation only when the result meets every criterion of Requirement 7.
5. WHEN the Check_Engine returns Needs_Human_Review, THE Check_Engine SHALL state one or more reasons from: unsure Field, Model_Judgment only, missing or invalid evidence, scope fact not confirmed, low OCR confidence, absence contradicted by text search, guidance only, or Check error; every reason that concerns one Field SHALL name that Field; and THE Check_Engine MAY quote guidance Clauses the Check cites.
6. IF a proposed Verdict does not meet the conditions for that Verdict, THEN THE Check_Engine SHALL return Needs_Human_Review instead.

### Requirement 7: Proof for a possible violation

**User Story:** As a person checking a document, I want every possible violation to show the clause, the citation and the evidence, so that I never rely on the app's word alone.

#### Acceptance Criteria

1. WHEN the Check_Engine returns Possible_Violation, THE result SHALL include the Clause_Id, Citation, Quoted_Text and Retrieval_Date of at least one law Clause the Check implements, copied unchanged from the Rule_Pack.
2. IF the only Clauses a proposed Possible_Violation relies on are of Kind guidance, THEN THE Check_Engine SHALL return Needs_Human_Review with the reason "guidance only".
3. THE Check_Engine SHALL accept an Evidence_Passage only if it is Verbatim equal to the Document text at its offsets; WHERE the Origin is OCR, THE Check_Engine SHALL attach the page and bounding box of every OCR_Word the passage overlaps.
4. IF any OCR_Word that an Evidence_Passage or a used Field's source passage overlaps is a Low_Confidence_Word, THEN THE Check_Engine SHALL return Needs_Human_Review with the reason "low OCR confidence".
5. THE Check_Engine SHALL accept an Absence_Statement only if it names a Field the Check reads that is not a Confirmable_Scope_Field, the Extraction_Result gives that Field the status absent, the Absence_Search for that Field finds no term, and it is not rejected under criterion 8.
6. IF the Absence_Search for a stated absent Field finds a term, THEN THE Check_Engine SHALL return Needs_Human_Review with the reason "absence contradicted by text search".
7. IF a Possible_Violation result lacks at least one Evidence_Passage or Absence_Statement accepted under criteria 3 to 5, THEN THE Check_Engine SHALL return Needs_Human_Review with the reason "missing or invalid evidence".
8. WHERE the Origin is OCR, IF any Low_Confidence_Word in the Document is a Near_Miss for the stated absent Field's Absence_Search_Terms, THEN THE Check_Engine SHALL reject the Absence_Statement and return Needs_Human_Review with the reason "low OCR confidence".
9. WHERE the Origin is OCR, IF more than 10% of the Document's OCR_Words are Low_Confidence_Words, THEN THE Check_Engine SHALL return Needs_Human_Review with the reason "low OCR confidence" for every Check in that Document's Report.

### Requirement 8: Model judgment, unsure fields and scope

**User Story:** As a person checking a document, I want anything the model alone decided, or the document cannot show, to go to a human, so that the app never accuses a business on a model's say-so.

#### Acceptance Criteria

1. IF any Field a Check reads has the status unsure and no Person_Confirmation, THEN THE Check_Engine SHALL return Needs_Human_Review for that Check, with the reason "unsure Field" naming that Field.
2. IF a Check marks its proposed Verdict as resting on Model_Judgment, THEN THE Check_Engine SHALL return Needs_Human_Review for that Check.
3. THE Check_Engine SHALL NOT change a Check's proposed Verdict to Possible_Violation, Pass or Not_Applicable. It SHALL either keep the proposed Verdict or return Needs_Human_Review.
4. IF any Scope_Field of a Check is unsure or absent and has no Person_Confirmation, THEN THE Check_Engine SHALL return Needs_Human_Review with the reason "scope fact not confirmed" naming that Field, unless the Check proposed Not_Applicable on an accepted Evidence_Passage. An unclear work location is such a case.

### Requirement 9: Clause and check traceability

**User Story:** As a judge reading the repo, I want every clause to map to a check and every check to a clause, so that no law text is ignored and no check is invented.

#### Acceptance Criteria

1. THE Pack_Validator SHALL reject a Rule_Pack in which any law Clause is not implemented by at least one Check, or any guidance Clause is not cited by at least one Check.
2. THE Pack_Validator SHALL reject a Rule_Pack in which any Check implements no Clause, implements a Clause of Kind guidance, or names a Clause the pack does not declare.
3. THE Pack_Validator SHALL reject a Rule_Pack in which any Check reads, or declares as a Scope_Field, a Field the pack does not declare.
4. THE Pack_Validator SHALL produce, for an accepted pack, a table from each Clause to its Checks and from each Check to its Clauses.
5. IF the Rule_Pack's human-readable name, a Field's description, a Scope_Question, a statement for yes or for no, a Clause's Citation or a Remedy's recipient contains a forbidden word from R10.4, THEN THE Pack_Validator SHALL reject the Rule_Pack with a failure that names the item and the text. This rule does not apply to Quoted_Text, because the law itself may say "unlawful".

### Requirement 10: Running a pack

**User Story:** As a person checking a document, I want the same document to give the same report every time, with no accusing words, so that I can trust and share it.

#### Acceptance Criteria

1. WHEN the Check_Engine runs a validated Rule_Pack on a Document and an Extraction_Result, THE Check_Engine SHALL return a Report with one result per Check, in the pack's declared order, together with the pack identifier and version.
2. THE Check_Engine SHALL return the same Report for the same Rule_Pack, Document, Extraction_Result and Person_Confirmations, for every Check that returns within its time limit.
3. IF a Check throws an error, or returns after more than 2 seconds, THEN THE Check_Engine SHALL return Needs_Human_Review for that Check with the reason "Check error" and SHALL continue with the remaining Checks.
4. THE Check_Engine SHALL NOT place the words "illegal", "unlawful", "violates", "breaks the law" or "non-compliant" in any text it generates, outside Quoted_Text and Evidence_Passages.
5. THE Check_Engine SHALL NOT log Document text, OCR_Words, Field values, Evidence_Passages or Answers.
6. THE test suite SHALL fail if any registered Check takes more than 200 ms on a Document of 200,000 characters.
7. WHERE the Check_Engine runs a Headline_Scan, THE Check_Engine SHALL return an input error if any Person_Confirmation is supplied.

### Requirement 11: Pack module and pack spec agree

**User Story:** As a judge reading the repo, I want each pack's code and its Kiro spec to cite the same clauses, so that the spec is the real source of the checks.

#### Acceptance Criteria

1. THE Repository_Check SHALL fail for a Rule_Pack whose Pack_Spec path has no `requirements.md`.
2. THE Repository_Check SHALL fail for a Rule_Pack if any of its Clause_Ids does not appear in its Pack_Spec's `requirements.md`.
3. THE Repository_Check SHALL fail for a Rule_Pack if any acceptance criterion in its Pack_Spec cites no Clause_Id, using the citation form `[clause:<Clause_Id>]`.
4. THE Repository_Check SHALL fail for a Rule_Pack if its Pack_Spec cites a Clause_Id the module does not declare.
5. THE Repository_Check SHALL fail for a Rule_Pack if the Scope_Question of any Confirmable_Scope_Field does not appear Verbatim in its Pack_Spec's `requirements.md`.

### Requirement 12: Scope facts the person confirms

**User Story:** As a person checking a document, I want to answer a plain question about a fact the document cannot show, such as the employer's size, so that a check can go on with what I know, and the result says that it relies on my answer.

#### Acceptance Criteria

1. THE Rule_Pack SHALL declare for each Confirmable_Scope_Field its Scope_Question, a statement for yes and a statement for no.
2. THE Check_Engine SHALL return an input error for an Answer to a Field that is not a Confirmable_Scope_Field of the pack, and for a yes or no Answer to a Field that is not an Askable_Field.
3. WHEN the person answers yes or no, THE Check_Engine SHALL treat the Answer as a Person_Confirmation that replaces the Field for every Check that reads it, so that no reason naming that Field remains, and SHALL add no reason because of it.
4. WHEN the person answers "I don't know", or gives no Answer, THE Check_Engine SHALL treat the Field as having no Person_Confirmation.
5. WHEN a result relies on a Person_Confirmation, THE result SHALL include "You confirmed: <statement>" for it, and WHERE the Verdict is Possible_Violation, THE verdict line SHALL say that it rests on what the person confirmed.
6. WHERE a Not_Applicable result rests on a Person_Confirmation of no, THE result SHALL word the reason as what the person said, not as a finding about the document.
7. THE Check_Engine SHALL offer a Scope_Question only for an Askable_Field, and SHALL offer none in a Headline_Scan.

## Correctness properties

Each property holds for every validated Rule_Pack, Document, Extraction_Result and set of Answers the generators can produce, and for every registered pack. Each becomes one fast-check property (see `.kiro/steering/testing.md`).

- **P1. One verdict per check.** A Report has exactly one result per Check in the pack, in declared order, and each result's Verdict is one of the four. (R6.1, R10.1)
- **P2. Possible violations carry a law clause.** Every Possible_Violation result names a Clause of Kind law that the Check implements, and its Citation, Quoted_Text and Retrieval_Date are equal to that Clause's values in the pack. A proposal backed only by guidance Clauses gives Needs_Human_Review with the reason "guidance only". (R7.1, R7.2)
- **P3. Evidence is verbatim and locatable.** For every accepted Evidence_Passage, the Document text at its offsets is Verbatim equal to the passage. On an OCR Document, the attached boxes are exactly those of the OCR_Words the offsets overlap. (R3.4, R7.3)
- **P4. Absence is confirmed absence.** Every accepted Absence_Statement names a Field the Check reads, that Field's status is absent, the Absence_Search for it finds no term, and on an OCR Document no Low_Confidence_Word is a Near_Miss for its terms. Inserting any of the Field's Absence_Search_Terms anywhere in the Document gives the reason "absence contradicted by text search". Lowering the confidence of a word within the Near_Miss distance of a term word gives the reason "low OCR confidence". On an OCR Document with more than 10% Low_Confidence_Words, every result in the Report is Needs_Human_Review with the reason "low OCR confidence". (R7.5, R7.6, R7.8, R7.9)
- **P5. No verdict without evidence.** Every Pass and Possible_Violation result carries at least one accepted Evidence_Passage or Absence_Statement, and every Not_Applicable result carries an accepted Evidence_Passage or a Person_Confirmation of no for one of the Check's Confirmable_Scope_Fields. (R6.2, R6.3, R7.7)
- **P6. Unsure, unscoped or unclear means review.** If any Field a Check reads is unsure with no Person_Confirmation, or any Scope_Field is unsure or absent with no Person_Confirmation (outside the Not_Applicable case of R8.4), or any OCR_Word under a used passage is a Low_Confidence_Word, that Check's Verdict is Needs_Human_Review with the matching reason, whatever the Check proposed. (R3.4, R7.4, R8.1, R8.4)
- **P7. Model judgment means review.** If a Check marks its proposal as resting on Model_Judgment, its Verdict is Needs_Human_Review. (R8.2)
- **P8. Downgrade only.** For every Check, the final Verdict equals the proposed Verdict or is Needs_Human_Review. Removing all Evidence_Items from a Possible_Violation proposal yields Needs_Human_Review. (R6.6, R7.7, R8.3)
- **P9. Review always has a reason.** Every Needs_Human_Review result states at least one reason from the list in R6.5. Every "unsure Field" and "scope fact not confirmed" reason names a Field the Check reads (for scope, one of its Scope_Fields). Every "absence contradicted by text search" reason names the absent Field. Every guidance Clause the result quotes is one the Check cites. (R6.5, R8.1)
- **P10. Pack integrity.** The Pack_Validator accepts a pack only if every law Clause is implemented by a Check, every guidance Clause is cited by a Check, every Check implements at least one declared law Clause, every Field a Check reads or scopes on is declared, every Field has at least one Absence_Search_Term, every Confirmable_Scope_Field has a question and both statements, every Remedy relies only on declared law Clauses and declared Fields, Clause_Ids are valid, the OCR_Threshold is in range, no two items of one kind share an identifier, and no pack-written text listed in R9.5 contains a forbidden word from R10.4. Removing or breaking any one of these from an accepted pack makes it rejected, with a failure that names the item. A forbidden word in a Quoted_Text alone does not make it rejected. (R1.3, R1.4, R2.4, R3.2, R5.4, R9.1, R9.2, R9.3, R9.5, R12.1)
- **P11. Clause text matches its source, and sources are unchanged.** For an accepted pack, each Clause's Quoted_Text appears Verbatim in the saved source file it names, and its Kind matches the file name. Changing any one letter of a Quoted_Text makes the Repository_Check fail. Changing any one byte of a listed source file, deleting it, or adding an unlisted file makes the Repository_Check fail. The manifest parses the same with LF and CRLF line endings. (R2.2, R2.5, R2.6, R2.7)
- **P12. Deterministic, total and plain.** Running the Check_Engine twice on the same inputs gives equal Reports. A Check that throws, or returns after more than 2 seconds, gives Needs_Human_Review with the reason "Check error", and the other Checks still return results. No generated text outside Quoted_Text and Evidence_Passages contains a forbidden word from R10.4. (R10.2, R10.3, R10.4)
- **P13. The normalization is idempotent and keeps letters apart.** For every string s, normalizing s twice equals normalizing it once. For every pair of strings that are equal except that one letter is replaced by a different letter, where both letters are unchanged by NFKC and neither is a combining mark, the two normalized strings differ. (Glossary: Verbatim; R3.4, R7.3)
- **P14. Module and spec cite the same clauses.** For every registered pack, the set of Clause_Ids in the module equals the set cited as `[clause:<Clause_Id>]` in its Pack_Spec, every acceptance criterion in the Pack_Spec cites at least one, and every Scope_Question appears in it. Removing a citation from any criterion, adding a Clause to the module without citing it, or changing a Scope_Question in the module only, makes the Repository_Check fail. (R11.2 to R11.5)
- **P15. A confirmation removes only reasons that name its Field.** For a fixed Check proposal, adding a Person_Confirmation for an Askable_Field F removes every reason that names F (unsure Field, scope fact not confirmed, and missing or invalid evidence for a "no" that supports Not_Applicable), and never adds a reason or removes a reason that does not name F. An Answer of "I don't know" changes nothing. (R6.3, R8.1, R8.4, R12.3, R12.4)

Requirements without a property are covered by example tests: R1.1, R1.2, R2.1, R2.3, R3.1, R3.3, R3.5, R3.6, R4.1 to R4.3, R5.1 to R5.3, R5.5, R6.4, R9.4, R10.5 to R10.7, R11.1, R12.2, R12.5 to R12.7.
