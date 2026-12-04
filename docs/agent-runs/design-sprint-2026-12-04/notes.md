# Design and impact sprint, Dec 4, 2026

Run record. Started 12:16 pm EST from the Design and Impact sections of `docs/agent-runs/judge-r3-3-2026-12-04.md`. Rules cited from `impeccable/reference/craft-floor.md` (craft floor), `design-taste-frontend/SKILL.md` (taste) and `emil-design-eng/SKILL.md` (emil). The skill files were read as text only.

## Fixes

| Judge row | Rule | Change |
|---|---|---|
| 4 px left rules on cards | Craft floor: "A colored `border-left` ... above 1px on cards". Taste: "Surfaces are separated by a small step in tone" | Cards are a tone step from the page; the verdict tag names the verdict. The pay-range card loses its 6 px rule and its resting shadow (taste: "No shadows on things at rest") |
| Document passages behind a 4 px rule | Taste: "No thin rules" | The passage sits on the surface tone |
| "Card 1" eyebrows | Craft floor: "A kicker or eyebrow above a heading. This one is a ban" | The number opens the heading: "1. Missing" |
| Outlined buttons | Taste: "no 1px outlined boxes" | Secondary buttons and the theme toggle are filled tone steps; verdict tags are filled tints |
| Dotted leaders and double hairlines (funeral) | Taste: "No thin rules" | Removed; the questions sit on the surface tone |
| Info button drawn as an italic "i" | Craft floor: "Unicode glyphs ... standing in for an icon system. Icons are drawn" | A CSS-drawn ring, dot and stem in one 2 px stroke, no text |
| No h1 or action on the root's first screen at 390 px; 5 figures and 6 links at 1440 | Taste: "A clear title on the first screen"; "One dominant image beats six small ones" | The owner's line, the title, the lead and the actions come first. Beside them, the field study is drawn as 77 squares, 16 filled, under "16 of 77". The FTC figure moves below |
| Empty left column beside the cards | Taste: "No blank stretches taller than about half a screen" | At 1024 px and wider the document stays in view (sticky) beside the cards |
| "Source:" alone above its link | Taste: headlines and lines read as one unit | The source link wraps inline after "Source:" |
| 240 ms stagger | Emil: stagger 30 to 80 ms | 60 ms (left uncommitted by the earlier pass; committed here) |

Impact: the first screen at 1440 px now leads with this project's own field study ("16 of 77" price lists print the FTC's embalming statement word for word, and "206 of 300" Washington postings showed one clear pay range), and the scale (3,072,666 deaths in 2024, 62,972,000 hires in 2025), each with its source link.

Not done: a self-hosted display face for the big numbers (craft floor: "A system display face ... is a failure"). It needs a licensed font file, the CSP and the "load no font" test (R37.2) changed, which did not fit before the stop.

## Checks

- Browser checks (`npx playwright test`): 118 passed, including axe with zero findings at 390, 768 and 1440 px in light and night, and the visual checks at 320, 390, 768 and 1440 px. The visual checks measure sizes and edges and attach screenshots; there are no stored pixel baselines to update.
- Vitest, touched files only, with `--no-file-parallelism --maxWorkers=1`: shell-css, shell-page, shell-document, shell-info, site-build, root-sequence, app-build, repository, the shell property tests and the app tests. All pass.
- The IDE hook `repo-check-on-source-save` (PostFileSave) does not fire in the CLI, so its command was run by hand: `skeleton/test/repo/repository.test.ts`, 3 passed. No pack spec changed, so `pack-spec-check-on-save` had nothing to check.

## Screenshots

`before/` and `after/`: the root, both apps and the Key_Page at 390, 768 and 1440 px, light and dark, first screen and results. Full-page shots are kept at 1440 px light only.
