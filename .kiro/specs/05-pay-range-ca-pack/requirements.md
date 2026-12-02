# Requirements: California pay scale in job postings pack

Approved Dec 1, 2026 by the user.

## Introduction

This Pack_Spec is the California rule pack of the pay-range App (spec 03, Requirement 15). It is promoted from the test-only pack in `skeleton/test/fixtures/packs/ca-432-3-test/`, which stays unchanged. Law text comes from `docs/sources/ca-lab-432.3_2026-11-15.txt` and agency guidance from `docs/sources/guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt`, both retrieved 2026-11-15. The pack module is `apps/pay-range/packs/ca-lab-432-3/index.ts`. The checks read only the pasted text. No scope question is asked in this version, so a headcount or location the text does not state gives Needs_Human_Review.

## Requirements

### Requirement 1: Pay scale in a job posting

**User Story:** As a job seeker, I want to know whether a California posting states its pay scale, so that I can ask for it.

> (3) An employer with 15 or more employees shall include the pay scale for a position in any job posting.

#### Acceptance Criteria

1. WHEN the text gives an employer size below 15, THE Check SHALL propose Not_Applicable with the size line as its Evidence_Passage. [clause:ca-lab-432.3-c3]
2. WHEN the text gives a work location that names a state other than California, THE Check SHALL propose Not_Applicable with the location line as its Evidence_Passage. [clause:ca-lab-432.3-c3]
3. IF the work location names no state and holds the word "remote", THEN THE Check SHALL propose Needs_Human_Review, quoting the Labor Commissioner's reading on remote positions and saying that it is guidance, not law. [clause:ca-lab-432.3-c3] [clause:ca-dlse-faq-remote]
4. IF the work location names no state and does not hold the word "remote", THEN THE Check SHALL propose Needs_Human_Review, saying that the text does not show whether the job is in California. [clause:ca-lab-432.3-c3]
5. IF the text does not show the employer size or the work location, THEN THE Check SHALL propose Needs_Human_Review. [clause:ca-lab-432.3-c3]
6. IF the pay scale cannot be read as one range, THEN THE Check SHALL propose Needs_Human_Review and SHALL quote the Labor Commissioner's reading on remote positions and on links to a pay scale. [clause:ca-lab-432.3-c3] [clause:ca-dlse-faq-remote] [clause:ca-dlse-faq-link]
7. WHEN the employer has 15 or more employees, the job is in California and the text states a pay range, THE Check SHALL propose Pass with the range as its Evidence_Passage. [clause:ca-lab-432.3-c3] [clause:ca-lab-432.3-m1]
8. WHEN the employer has 15 or more employees, the job is in California and no pay scale is found, THE Check SHALL propose Possible_Violation with an Absence_Statement for the pay scale. [clause:ca-lab-432.3-c3] [clause:ca-lab-432.3-m1]

### Requirement 2: What a pay scale is

**User Story:** As a job seeker, I want the check to look for a salary or hourly wage range, so that a single amount is not read as a pay scale.

> “Pay scale” means a good faith estimate of the salary or hourly wage range that the employer reasonably expects to pay for the position upon hire.

#### Acceptance Criteria

1. THE Extraction_Plan SHALL read the pay scale with the Pay_Range_Rule, so that only two amounts joined as a range are found. [clause:ca-lab-432.3-m1]
2. IF the text gives only a single amount or a shorthand amount such as "$85k", THEN THE pay scale Field SHALL be unsure. [clause:ca-lab-432.3-m1]

## Agency guidance quoted by this pack

These are guidance, not law. They are quoted only on results that need a person to look.

> The Labor Commissioner’s Office interprets this to mean that the pay scale must be included in the job posting if the position may ever be filled in California, either in-person or remotely. [clause:ca-dlse-faq-remote]

> No, the pay scale for a position must be included in a job posting itself. [clause:ca-dlse-faq-link]
