# Design judge, after the design sprint

Score: 3.9 of 5 (previous judge: 3.8).

Read: impeccable `craft-floor.md`, design-taste-frontend `SKILL.md` (house rules and laws of the craft), emil-design-eng `SKILL.md` (motion and press rules), `skeleton/browser/shell.css`. Screenshots are from `after/`, with `before/root-light-1440-first.png` for comparison.

## What changed

The root first screen now leads with the page's one `h1`, "Hold a document up to the law", on the left. The right column holds a unit chart of 77 squares with 16 filled. The chart is real data drawn from the field study, so it replaces decoration with content. In `before/` the `h1` sat in the lower right, below 2 stat blocks. Cards no longer use a coloured left border. Buttons scale to 0.97 on press. Text selection and the caret take colours from the palette. These are real gains, but the app results pages still have the same 2-column imbalance, so the score moves by 0.1.

## Rules

| Rule (quoted from the skill file) | Result | Screenshot |
|---|---|---|
| "Headlines: two lines or fewer, at every width." | Pass | root-light-390-first, funeral-dark-390-results, pay-range-dark-768-results |
| "A clear title on the first screen, in the page's one `h1`" | Pass. In before/ the `h1` was the 4th block on the screen. | root-light-1440-first |
| "Equal outer margins; no section huddled on one side with the other half of the screen empty." | Fail. The left column (Your document) ends near y=1250 and the right column (Results) runs to y=2290. | funeral-light-1440-results, pay-range-light-1440-results |
| "No blank stretches taller than about half a screen." | Fail. About 1000px of empty left column on both results pages. About 350px of empty space below the buttons on the root first screen. | funeral-light-1440-results, root-light-1440-first |
| "Statements are paragraphs ... stays at statement size (36px or less on desktop, 24px on a phone) and runs to about 25 words" | Pass. The serif FTC statement is about 28px and 25 words. | root-light-1440-first |
| "No eyebrows. No small label above a heading, no pill badge above the headline" | Pass. Verdict tags sit inline after the card title, not above a heading. | funeral-light-1440-results |
| "No monospace outside real code blocks." | Pass. Monospace appears only in the EARS, pack-code and API blocks. | root-light-1440-full, api-light-1440-first |
| "No icon-topped feature cards, no rows of identical cards." | Fail. "How a law becomes a check" is a row of 4 equal tone panels with the same label, then text structure. | root-light-1440-full |
| "No shadows on things at rest. No glows." | Pass | all |
| "No gradients." | Pass | all |
| "Buttons: flat, one fill colour, either square-cornered or fully round, decided once" | Fail across the site. Root and funeral use square buttons. Pay range uses pills ("Close the guide", "Edit the text", "Night reading"). | root-light-1440-first, pay-range-light-1440-results |
| "One ground, one ink, one accent. The accent appears on the action and perhaps one other thing." | Pass within each app. Funeral uses brown for the possible violation count and tag. Pay range uses orange. | funeral-light-1440-results, pay-range-light-1440-results |
| "Running text in the full ink. A page set in soft grey reads unfinished." | Pass in light. In dark, small text in the result cards reads as mid grey on near black. | pay-range-dark-768-results |
| "Unicode glyphs or emoji standing in for an icon system." (craft floor, Refuse) | Pass. The info marks are drawn circles. There are too many of them in running text, though (3 in the first funeral paragraph). | funeral-light-1440-first |
| "A colored `border-left` or `border-right` above 1px on cards, list items, callouts, or alerts." (craft floor) | Pass on cards. `.limb` and `.spine` in shell.css (lines 442, 476) still draw 4px side borders, but as a diagram connector, which the brief can earn. | root-light-1440-full |
| "Browser surfaces: ... Text selection, the caret ... Theme them from the palette." (craft floor) | Pass. `::selection` and `caret-color` at shell.css lines 1272 to 1277. | code |
| "Buttons must feel responsive to press" (`scale(0.97)` on `:active`, emil-design-eng) | Pass. 120ms with an ease-out curve, inside prefers-reduced-motion (shell.css lines 845 to 849). | code |
| "Light or dark picked by category. Pick it from the use scene" (craft floor) | Pass. "Night reading" and "Day reading" fit a grieving reader at night. The top bands keep their colour in both modes, so root-dark-1440-first looks the same as the light version except for the toggle. | root-dark-1440-first |
| "Spacing: tight groups, generous separation, more space above a heading than below it." (craft floor) | Partial. Section gaps are 40 to 60px on desktop, well under the 120 to 240px the laws ask for. The paragraph under "Hold a document up to the law" almost touches the `h1`. | root-light-1440-first, root-light-1440-full |

## Top 3 fixes

Ranked by visual gain per minute.

1. **Fill the left void on both results pages.** Wrap the "Your document" heading, the not-found list and the read-only document in one container. Give it `position: sticky; top: 1rem; align-self: start; max-height: calc(100vh - 2rem); overflow: auto` at 1024px and wider, so it stays next to the cards as the reader scrolls. This removes the 1000px blank stretch on funeral-light-1440-results and pay-range-light-1440-results, and each number in the document stays in view beside its card. About 5 minutes in shell.css.
2. **Pick one button shape for the whole site.** In `apps/pay-range/src/theme.css`, set the radius of pay-range buttons (the guide, edit, copy and theme toggle buttons) to the square or near-square radius the root and funeral pages use. Or switch every app to pills, but choose once. Then the 3 pages read as one product built on one skeleton. About 2 minutes.
3. **Close the empty quarter on the root first screen and open the section gaps.** Move the "221 of 278" band up into the left column below the buttons, or cut the unit grid to 4 rows of 20 so the right column ends near the buttons. Then raise the gap between root sections (the `section` margin in shell.css) to at least 7.5rem on desktop. This answers both "No blank stretches" on root-light-1440-first and the spacing law on root-light-1440-full. About 5 minutes.
