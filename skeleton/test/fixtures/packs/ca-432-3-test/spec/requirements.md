# Requirements: test pack, California pay scale in job postings (TEST ONLY)

This is a test fixture for spec 01, not a real rule pack. It gives the Repository_Check, the engine properties and the 200 ms check budget test a pack built from saved law text. Clause text comes from `docs/sources/ca-lab-432.3_2026-11-15.txt` and, as guidance, from the Labor Commissioner FAQ saved on 2026-11-15.

## Requirements

### Requirement 1: Pay scale in a job posting

**User Story:** As a job seeker, I want to know whether a California posting states its pay scale, so that I can ask for it or complain.

Scope question: Does this employer have 15 or more employees?

#### Acceptance Criteria

1. WHERE the employer has 15 or more employees, WHEN a posting states a salary or hourly wage range, THE Check SHALL return Pass with the range as its evidence. [clause:ca-lab-432.3-c3] [clause:ca-lab-432.3-m1]
2. WHERE the employer has 15 or more employees, WHEN no pay scale is found in a posting, THE Check SHALL return Possible_Violation with an Absence_Statement for the pay scale. [clause:ca-lab-432.3-c3] [clause:ca-lab-432.3-m1]
3. IF the posting does not show the employer's size and the person has not confirmed it, THEN THE Check SHALL return Needs_Human_Review. [clause:ca-lab-432.3-c3]
4. WHEN the person answers no to the scope question, THE Check SHALL return Not_Applicable, worded as what the person said. [clause:ca-lab-432.3-c3]
5. IF the pay scale cannot be read with confidence, THEN THE Check SHALL return Needs_Human_Review and MAY quote the Labor Commissioner's reading on remote positions and on links to a pay scale. [clause:ca-lab-432.3-c3] [clause:ca-dlse-faq-remote] [clause:ca-dlse-faq-link]
6. WHEN the posting's location names California, THE Check SHALL treat the job as in scope. [clause:ca-lab-432.3-c3]
7. IF the posting's location is remote and does not name California, THEN THE Check SHALL propose Needs_Human_Review, quoting the Labor Commissioner's reading on remote positions and saying that it is guidance, not law, and SHALL NOT propose Possible_Violation. [clause:ca-lab-432.3-c3] [clause:ca-dlse-faq-remote]
8. IF the posting's location gives "CA" without naming California, THEN THE Check SHALL propose Needs_Human_Review, because "CA" can also mean Canada. [clause:ca-lab-432.3-c3]

Note on locations: in this test pack, ", CA" is not read as California because it can also mean Canada. Real packs in spec 04 parse the state from the location instead of matching text. A California city given without the state (for example "San Francisco") reads as outside California in this test pack, which gives a confident wrong not_applicable; real packs in spec 04 must parse the location and send a location they cannot place to review.
