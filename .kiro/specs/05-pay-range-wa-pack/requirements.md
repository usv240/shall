# Requirements: Washington wage or salary range in job postings pack

Approved Dec 1, 2026 by the user.

## Introduction

This Pack_Spec is the Washington rule pack of the pay-range App (spec 03, Requirement 16). Law text comes from `docs/sources/wa-rcw-49.58.110_2026-11-15.txt`, retrieved 2026-11-15. The pack module is `apps/pay-range/packs/wa-rcw-49-58-110/index.ts`. The pack has no guidance clause. No scope question is asked in this version.

## Requirements

### Requirement 1: Wage scale or salary range

**User Story:** As a job seeker, I want to know whether a Washington posting states its wage scale or salary range, so that I can ask for it.

> The employer must disclose in each posting for each job opening: (i) The wage scale or salary range, except where the employer is offering only a fixed wage amount for the opening, the employer must disclose the fixed wage amount rather than a scale or range

#### Acceptance Criteria

1. WHEN the employer has 15 or more employees, the job is in Washington and the text states a pay range, THE pay Check SHALL propose Pass with the range as its Evidence_Passage. [clause:wa-rcw-49.58.110-1-a-i] [clause:wa-rcw-49.58.110-3]
2. WHEN the employer has 15 or more employees, the job is in Washington and no pay is found, THE pay Check SHALL propose Possible_Violation with an Absence_Statement for the pay range. [clause:wa-rcw-49.58.110-1-a-i] [clause:wa-rcw-49.58.110-3]
3. IF the pay may be a single fixed amount, a shorthand amount or more than one range, THEN THE pay Check SHALL propose Needs_Human_Review, because the law allows a fixed wage amount and a person needs to check it. [clause:wa-rcw-49.58.110-1-a-i]

### Requirement 2: Benefits and other compensation

**User Story:** As a job seeker, I want to know whether a Washington posting describes its benefits and other pay, so that I can ask for what is not there.

> (ii) a general description of all of the benefits and other compensation to be offered to the hired applicant.

#### Acceptance Criteria

1. WHEN the employer has 15 or more employees, the job is in Washington and no benefit term appears in the text, THE benefits Check SHALL propose Possible_Violation with an Absence_Statement for benefits. [clause:wa-rcw-49.58.110-1-a-ii] [clause:wa-rcw-49.58.110-3]
2. IF any benefit term appears in the text, THEN THE benefits Check SHALL propose Needs_Human_Review, because whether it describes all of the benefits and other compensation needs a person. [clause:wa-rcw-49.58.110-1-a-ii]

### Requirement 3: Employers with 15 or more employees

**User Story:** As a job seeker, I want the check to say when the rule does not apply, so that I do not act on a rule that does not cover the job.

> This section only applies to employers with 15 or more employees.

#### Acceptance Criteria

1. WHEN the text gives an employer size below 15, THE Washington Checks SHALL propose Not_Applicable with the size line as their Evidence_Passage. [clause:wa-rcw-49.58.110-3]
2. WHEN the text gives a work location that names a state other than Washington, THE Washington Checks SHALL propose Not_Applicable with the location line as their Evidence_Passage. [clause:wa-rcw-49.58.110-3]
3. IF the work location names no state, such as "Remote" or "Washington, DC", THEN THE Washington Checks SHALL propose Needs_Human_Review, saying that the text does not show whether the job is in Washington. [clause:wa-rcw-49.58.110-3]
4. IF the text does not show the employer size or the work location, THEN THE Washington Checks SHALL propose Needs_Human_Review. [clause:wa-rcw-49.58.110-3]
