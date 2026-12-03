# Requirements: New York compensation disclosure in job advertisements pack

Approved in advance Dec 3, 2026 by the user, with spec 07-full-kiro-toolbox.

## Introduction

This Pack_Spec is the New York rule pack of the pay-range App. Law text comes from `docs/sources/ny-lab-194-b_2026-11-15.txt`, retrieved 2026-11-15, which is the New York State Senate page for N.Y. Lab. Law 194-b and not the certified edition. The pack module is `apps/pay-range/packs/ny-lab-194-b/index.ts`. The pack has no guidance clause. No scope question is asked in this version.

The pack has one Check, `ny-compensation`. It reads the pay range, the employer size and the work location. It never proposes Not_Applicable. The text alone cannot settle 2 cases, so the Check proposes Needs_Human_Review for them:

- The law also covers a job done outside New York that reports to a supervisor, office or other work site in New York, so a location in another state does not show that the law does not apply.
- The law also covers an employment agent or recruiter of any size, so an employer size below 4 does not show that the law does not apply. That definition is in a different part of the section, which this pack does not quote.

The Check does not check the job description in 194-b(1)(a)(ii), the commission statement in 194-b(1)(b), or the definition of "range of compensation" in 194-b(6)(a).

## Requirements

### Requirement 1: Compensation or a range of compensation

**User Story:** As a job seeker, I want to know whether a New York posting states its pay, so that I can ask for it.

> No employer, employment agency, employee, or agent thereof shall advertise a job, promotion, or transfer opportunity that will physically be performed, at least in part, in the state of New York, including a job, promotion, or transfer opportunity that will physically be performed outside of New York but reports to a supervisor, office, or other work site in New York without disclosing the following: (i) the compensation or a range of compensation for such job, promotion, or transfer opportunity; and

#### Acceptance Criteria

1. WHEN the job is in New York, the employer has 4 or more employees and the text states a pay range, THE ny-compensation Check SHALL propose Pass with the range as its Evidence_Passage. [clause:ny-lab-194-b-1-a-i] [clause:ny-lab-194-b-6-b-i]
2. WHEN the job is in New York, the employer has 4 or more employees and no pay is found, THE ny-compensation Check SHALL propose Possible_Violation with an Absence_Statement for the pay range. [clause:ny-lab-194-b-1-a-i] [clause:ny-lab-194-b-6-b-i]
3. IF the job is in New York, the employer has 4 or more employees and the pay may be a single amount, a shorthand amount or more than one range, THEN THE ny-compensation Check SHALL propose Needs_Human_Review, because a person needs to check whether it is one range. [clause:ny-lab-194-b-1-a-i]
4. IF the work location names a state other than New York, THEN THE ny-compensation Check SHALL propose Needs_Human_Review, because the law also covers a job done outside New York that reports to a supervisor, office or other work site in New York. [clause:ny-lab-194-b-1-a-i]

### Requirement 2: Employers with 4 or more employees

**User Story:** As a job seeker, I want the check to say when it cannot tell whether the rule covers the job, so that I do not rely on a guess.

> (i) any person, corporation, limited liability company, association, labor organization or entity employing four or more employees in any occupation, industry, trade, business or service, or any agent thereof; and

#### Acceptance Criteria

1. IF the text gives an employer size below 4, THEN THE ny-compensation Check SHALL propose Needs_Human_Review, because the law also covers an employment agent or recruiter of any size. [clause:ny-lab-194-b-6-b-i]
2. IF the work location names no state, such as "Remote" or "Albany, NY", THEN THE ny-compensation Check SHALL propose Needs_Human_Review, saying that the text does not show whether the job is in New York. [clause:ny-lab-194-b-1-a-i]
3. IF the text does not show the employer size or the work location, THEN THE ny-compensation Check SHALL propose Needs_Human_Review. [clause:ny-lab-194-b-6-b-i]
4. THE ny-compensation Check SHALL NOT propose Not_Applicable for any text. [clause:ny-lab-194-b-1-a-i] [clause:ny-lab-194-b-6-b-i]
