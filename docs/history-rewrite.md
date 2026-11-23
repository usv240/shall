# Commit history rewrite

On Nov 22, 2026, the `Co-Authored-By` trailers were removed from every commit message. No file in any commit changed, but every commit got a new hash.

Later on Nov 22, 2026, commit messages were reworded a second time: tool credits in the check notes (who ran a check, who found a fix) were dropped, and the facts in those notes were kept. No file in any commit changed. The "Now" column gives the current hash.

Files written before that date cite the old hashes. That includes `.kiro/EVIDENCE.md`, which is append-only and so never edited, and the spec notes and commit messages. This table maps each old hash to its new one.

| Old | After the trailer rewrite | Now | Commit |
|---|---|---|---|
| 0d56c7f | 2553ec2 | 6529c63 | docs(01): task 11 final checkpoint and traceability; spec 01 complete |
| 0d7bd00 | d89e10c | b17dde6 | feat(01): task 9 determinism, wording, logging and the check budget |
| 177da66 | fd17778 | 4e83b44 | Spec 02 design revision 6 and tasks 4.1, 4.2: fixture record checker |
| 1e1d1e2 | 3878fb8 | 98c0257 | docs(02): intake and extraction requirements, first draft |
| 1f940bc | c28a5a9 | fed2468 | feat(01): tasks 2.5 to 7, evidence checking, validator, runner, engine |
| 2636d8d | 15bb05d | 480c86a | Spec 02 task 10: Web_Fetcher loop with the fakes |
| 3daf8e0 | e2a4fbd | 0a7b072 | fix(guard): check every file tool argument except written text |
| 3e953d8 | 74450a9 | 2afe558 | feat(01): tasks 1 and 2, workspace, Repository_Check, hooks, evidence log |
| 5348537 | 3395219 | 84e886a | feat(01): task 10 forbidden words in pack-written text |
| 57e34f3 | bc35931 | e82e07e | Spec 02: requirements revision 5, design revision 4, task 2 |
| 591785d | f27fdd4 | baaf822 | Spec 02 task 7: request classification and byte sniffing |
| 5ca88d9 | e1a8715 | d42ce49 | fix(evidence): the Vitest reporter writes via: reporter, not via: hook |
| 5fc0172 | 05876be | 1bf6971 | docs(01): review notes for task 10 |
| 66b8836 | 02905a8 | cb5d32d | Spec 02 task 11: mapped normalization and Quote location |
| 6911416 | 88a1d8c | 05924d6 | Spec 02 revision 6 and task 3: unreadable_request, shared generators |
| 7213646 | 1ff9140 | 380715f | Spec 02: requirements revision 3, design revision 2, tasks updated |
| 804a1aa | 5d75b83 | 2450f54 | Spec 02 test timeouts and task 6: intake error messages |
| 84ee179 | 0522f90 | 089c076 | docs(02): requirements revision 1 and design, intake and extraction |
| 92e7853 | 9a74d99 | 62d38fc | docs: project brief, written before any Kiro work on this repo |
| a556028 | 27f666c | 0f538eb | docs(01): requirements revision 1, design, guidance sources, source hashes |
| a889f13 | ae3d39a | 1cb5cb5 | Spec 02: requirements revision 2, design revision 1, tasks |
| aebbde3 | 7e253ef | 1a8f81e | docs(test-pack): a California city without the state reads as outside |
| bacb771 | 511040f | c8fa4b4 | fix(01): revision 3 cleanup, narrowed evidence guard, test pack location rule |
| be97d4c | eab0a3a | 67e3a68 | Spec 02 requirements revision 7 and task 9: IP parsing, Address_Policy |
| c0e4ffa | 96635cc | 84c43ce | Spec 02 task 5: server package, skeleton subpaths and dependencies |
| cef01c2 | 12b1993 | c40ec9f | Spec 02: requirements revision 4, design revision 3, task 1 |
| d013c9f | 13e9589 | 9a10c09 | Spec 02 task 12: Passage_Number |
| ddfa74f | 45f37fb | b617ce2 | feat(01): task 8 person confirmations |
| eeb6846 | 3d32cc9 | 99c64b5 | Spec 02 task 8: pasted text, and the second half of R1.9 |
| f885667 | 37dbefc | 310d5f3 | chore(kiro): scaffold, steering, law sources and spec 01 requirements (draft) |
| (none) | 2b97157 | db86162 | Spec 02 task 13: value shapes |
| (none) | c44af60 | 583dc64 | docs: map old commit hashes to new after the trailer rewrite |
