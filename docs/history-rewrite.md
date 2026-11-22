# Commit history rewrite

On Nov 22, 2026, the `Co-Authored-By` trailers were removed from every commit message. No file in any commit changed, but every commit got a new hash.

Files written before that date cite the old hashes. That includes `.kiro/EVIDENCE.md`, which is append-only and so never edited, and the spec notes and commit messages. This table maps each old hash to its new one.

| Old | New | Commit |
|---|---|---|
| 0d56c7f | 2553ec2 | docs(01): task 11 final checkpoint and traceability; spec 01 complete |
| 0d7bd00 | d89e10c | feat(01): task 9 determinism, wording, logging and the check budget |
| 177da66 | fd17778 | Spec 02 design revision 6 and tasks 4.1, 4.2: fixture record checker |
| 1e1d1e2 | 3878fb8 | docs(02): intake and extraction requirements, first draft |
| 1f940bc | c28a5a9 | feat(01): tasks 2.5 to 7, evidence checking, validator, runner, engine |
| 2636d8d | 15bb05d | Spec 02 task 10: Web_Fetcher loop with the fakes |
| 3daf8e0 | e2a4fbd | fix(guard): check every file tool argument except written text |
| 3e953d8 | 74450a9 | feat(01): tasks 1 and 2, workspace, Repository_Check, hooks, evidence log |
| 5348537 | 3395219 | feat(01): task 10 forbidden words in pack-written text |
| 57e34f3 | bc35931 | Spec 02: requirements revision 5, design revision 4, task 2 |
| 591785d | f27fdd4 | Spec 02 task 7: request classification and byte sniffing |
| 5ca88d9 | e1a8715 | fix(evidence): the Vitest reporter writes via: reporter, not via: hook |
| 5fc0172 | 05876be | docs(01): review notes for task 10 |
| 66b8836 | 02905a8 | Spec 02 task 11: mapped normalization and Quote location |
| 6911416 | 88a1d8c | Spec 02 revision 6 and task 3: unreadable_request, shared generators |
| 7213646 | 1ff9140 | Spec 02: requirements revision 3, design revision 2, tasks updated |
| 804a1aa | 5d75b83 | Spec 02 test timeouts and task 6: intake error messages |
| 84ee179 | 0522f90 | docs(02): requirements revision 1 and design, intake and extraction |
| 92e7853 | 9a74d99 | docs: project brief, written before any Kiro work on this repo |
| a556028 | 27f666c | docs(01): requirements revision 1, design, guidance sources, source hashes |
| a889f13 | ae3d39a | Spec 02: requirements revision 2, design revision 1, tasks |
| aebbde3 | 7e253ef | docs(test-pack): a California city without the state reads as outside |
| bacb771 | 511040f | fix(01): revision 3 cleanup, narrowed evidence guard, test pack location rule |
| be97d4c | eab0a3a | Spec 02 requirements revision 7 and task 9: IP parsing, Address_Policy |
| c0e4ffa | 96635cc | Spec 02 task 5: server package, skeleton subpaths and dependencies |
| cef01c2 | 12b1993 | Spec 02: requirements revision 4, design revision 3, task 1 |
| d013c9f | 13e9589 | Spec 02 task 12: Passage_Number |
| ddfa74f | 45f37fb | feat(01): task 8 person confirmations |
| eeb6846 | 3d32cc9 | Spec 02 task 8: pasted text, and the second half of R1.9 |
| f885667 | 37dbefc | chore(kiro): scaffold, steering, law sources and spec 01 requirements (draft) |
