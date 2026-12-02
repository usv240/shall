# Requirements: FTC Funeral Rule pack, general price list

Approved Dec 1, 2026 by the user.

## Introduction

This Pack_Spec is the rule pack for the funeral App (spec 03, Requirement 14). It checks 4 statements that 16 CFR Part 453 requires on a funeral home's general price list. Each requirement quotes its clause word for word from `docs/sources/16-cfr-453_2026-11-15.txt`, retrieved 2026-11-15. The pack module is `apps/funeral/packs/ftc-funeral-rule/index.ts` and its Extraction_Plan is `extraction-plan.ts` beside it. The checks are deterministic: a statement is found only when its exact words are in the pasted text.

## Requirements

### Requirement 1: The "general price list" caption

**User Story:** As a person given a price list by a funeral home, I want to see whether it calls itself a general price list, so that I know which rules apply to it.

> (2) A caption describing the list as a “general price list”

#### Acceptance Criteria

1. WHEN the text shows the caption "general price list", THE caption Check SHALL propose Pass with the caption as its Evidence_Passage. [clause:16-cfr-453.2-b-4-i-c-2]
2. IF the caption is absent or unsure, THEN THE caption Check SHALL propose Needs_Human_Review, saying that the text does not show that it is a general price list, and SHALL NOT propose Possible_Violation. [clause:16-cfr-453.2-b-4-i-c-2]

### Requirement 2: The statement that you may choose only the items you desire

**User Story:** As a person planning a funeral, I want to see whether the price list tells me I may choose only the items I want, so that I know I can decline the rest.

> (A) Place the following disclosure in the general price list, immediately above the prices required by § 453.2(b)(4) (ii) and (iii): “The goods and services shown below are those we can provide to our customers. You may choose only the items you desire. If legal or other requirements mean you must buy any items you did not specifically ask for, we will explain the reason in writing on the statement we provide describing the funeral goods and services you selected.” Provided, however, that if the charge for “services of funeral director and staff” cannot be declined by the purchaser, the statement shall include the sentence: “However, any funeral arrangements you select will include a charge for our basic services” between the second and third sentences of the statement specified above herein. The statement may include the phrase “and overhead” after the word “services” if the fee includes a charge for the recovery of unallocated funeral provider overhead;

#### Acceptance Criteria

1. IF the caption is not found, THEN THE choose-only Check SHALL propose Needs_Human_Review, saying that the rule may not apply. [clause:16-cfr-453.4-b-2-i-a]
2. WHEN the caption is found and the statement is found, THE choose-only Check SHALL propose Pass with the statement as its Evidence_Passage. [clause:16-cfr-453.4-b-2-i-a]
3. WHEN the caption is found and the statement is absent, THE choose-only Check SHALL propose Possible_Violation with an Absence_Statement for the statement. [clause:16-cfr-453.4-b-2-i-a]
4. IF the caption is found and the statement is unsure, THEN THE choose-only Check SHALL propose Needs_Human_Review. [clause:16-cfr-453.4-b-2-i-a]
5. THE Extraction_Plan SHALL accept the statement as quoted, the statement with the sentence "However, any funeral arrangements you select will include a charge for our basic services" between its second and third sentences, and that form with "and overhead" after "basic services". [clause:16-cfr-453.4-b-2-i-a]

### Requirement 3: The embalming statement

**User Story:** As a person planning a funeral, I want to see whether the price list says embalming is not required by law, so that I do not pay for it when I do not want it.

> (ii) Place the following disclosure on the general price list, required by § 453.2(b)(4), in immediate conjunction with the price shown for embalming: “Except in certain special cases, embalming is not required by law. Embalming may be necessary, however, if you select certain funeral arrangements, such as a funeral with viewing. If you do not want embalming, you usually have the right to choose an arrangement that does not require you to pay for it, such as direct cremation or immediate burial.” The phrase “except in certain special cases” need not be included in this disclosure if state or local law in the area(s) where the provider does business does not require embalming under any circumstances.

#### Acceptance Criteria

1. IF the caption is not found, THEN THE embalming Check SHALL propose Needs_Human_Review, saying that the rule may not apply. [clause:16-cfr-453.3-a-2-ii]
2. WHEN the caption is found and the statement is found, THE embalming Check SHALL propose Pass with the statement as its Evidence_Passage. [clause:16-cfr-453.3-a-2-ii]
3. IF the caption is found and the statement is unsure, THEN THE embalming Check SHALL propose Needs_Human_Review. [clause:16-cfr-453.3-a-2-ii]
4. WHEN the caption is found, the statement is absent and a price line for embalming is found, THE embalming Check SHALL propose Possible_Violation with an Absence_Statement for the statement and the price line as an Evidence_Passage. [clause:16-cfr-453.3-a-2-ii]
5. IF the caption is found, the statement is absent and no price line for embalming is found, THEN THE embalming Check SHALL propose Needs_Human_Review, saying that the price list does not show a price for embalming. [clause:16-cfr-453.3-a-2-ii]
6. THE Extraction_Plan SHALL accept the statement as quoted and the statement with "except in certain special cases" left out. [clause:16-cfr-453.3-a-2-ii]

### Requirement 4: The alternative container statement

**User Story:** As a person arranging a direct cremation, I want to see whether the price list says I can use an alternative container, so that I know I do not need a casket.

> (2) Preventive requirements. To prevent these deceptive acts or practices, as well as the unfair or deceptive acts or practices defined in § 453.4(a)(1), funeral providers must place the following disclosure in immediate conjunction with the price range shown for direct cremations: “If you want to arrange a direct cremation, you can use an alternative container. Alternative containers encase the body and can be made of materials like fiberboard or composition materials (with or without an outside covering). The containers we provide are (specify containers).” This disclosure only has to be placed on the general price list if the funeral provider arranges direct cremations.

#### Acceptance Criteria

1. IF the caption is not found, THEN THE alternative container Check SHALL propose Needs_Human_Review, saying that the rule may not apply. [clause:16-cfr-453.3-b-2]
2. WHEN the caption is found and the statement is found, THE alternative container Check SHALL propose Pass with the statement as its Evidence_Passage. [clause:16-cfr-453.3-b-2]
3. IF the caption is found and the statement is unsure, THEN THE alternative container Check SHALL propose Needs_Human_Review. [clause:16-cfr-453.3-b-2]
4. WHEN the caption is found, the statement is absent and a price line for direct cremation is found, THE alternative container Check SHALL propose Possible_Violation with an Absence_Statement for the statement and the price line as an Evidence_Passage. [clause:16-cfr-453.3-b-2]
5. IF the caption is found, the statement is absent and no price line for direct cremation is found, THEN THE alternative container Check SHALL propose Needs_Human_Review, saying that the price list does not show a price for direct cremation. [clause:16-cfr-453.3-b-2]
6. THE Extraction_Plan SHALL accept the statement up to "The containers we provide are", because the funeral home fills in the rest. [clause:16-cfr-453.3-b-2]

## Notes

- Q1 of the spec 03 design: a price list with 2 direct cremation price lines makes that Field unsure, so the alternative container card says "Cannot tell" even when the statement is there.
- A statement must match exactly, letter case included. A statement with one word changed is not found, and its card says "Cannot tell" when some of its words are in the text.
