---
inclusion: fileMatch
fileMatchPattern: ["apps/**", "skeleton/browser/**", "**/*.tsx", "**/*.jsx", "**/*.css", "**/*.html", "**/tailwind.config.*", "**/postcss.config.*"]
---

# Design system

Both apps share one skeleton and one visual system. Each App sets, through its App_Config only, its title, accent colour, voice (the law serif or the UI sans), moment, optional fact with its source, paste label and hint, sample prompt, Check label, next steps and one App_Feature. Everything else is shared and lives in `skeleton/browser/`.

This is a starting point. Change it in this file, not ad hoc in components.

## Principles

- Calm and readable over clever. A grieving person or a tired job seeker should understand the screen in one read.
- The evidence is the interface. Each verdict shows the quoted clause, the citation, the retrieval date and the quoted passage from the document, in that order.
- Nothing looks like an accusation. No red alarm banners, no warning icons on business names.
- Open on the person's moment, then the answer. Plain, warm and in second person; never a testimonial; any figure is sourced on the page.

## Verdicts

Every verdict shows its name as text. Color is a second signal, never the only one.

| Verdict | Label text | Treatment |
|---|---|---|
| possible violation | Possible violation | amber left rule and tag, amber tint on the card |
| needs human review | Needs human review | blue-gray left rule and tag |
| pass | Pass | green left rule and tag |
| not applicable | Not applicable | neutral gray, collapsed by default |

Order results: possible violation, needs human review, pass, not applicable.

## Evidence

- Clause text in a block quote with the citation and "Text retrieved <date>" under it.
- The document passage in a separate block quote labeled "From the document".
- When an item is absent, show "Not found in the document:" and the item name, with no block quote.
- Offer a way to see the passage in context in the original document where possible.

## Typography and layout

- System font stack. Body text at least 16px, line height 1.5.
- One column below 1024 px. At 1024 px and wider, the paste box on the left and the results on the right (spec 03 revision 2). Reading text stays near 70 characters wide in each column.
- A light and a night colour set. Light on every first visit; night only when the person turns on "Night reading", kept for the tab. Every text, border and focus colour is at least 4.5 to 1 against its own background.
- Each card leads with its verdict and what the law asks for. The full clause sits under "Show the full clause".
- Plain headings that say what the section is.
- Separate surfaces by a tone step. No 1 px rules or boxes outside the paste box and the document's highlight numbers.

## Accessibility

- Meet WCAG 2.2 AA: contrast, focus visible, full keyboard use, labels on every input.
- Use semantic HTML: headings in order, lists for lists, `blockquote` for quotes, `button` for actions.
- Status changes such as "Checking..." are announced to screen readers.
- Motion is transform and opacity only, 200ms or less (900ms for the landing highlight), and only under `prefers-reduced-motion: no-preference`. Nothing needs motion to be understood.

## Intake

- One screen with four options: paste text, web address, PDF, photo.
- Say plainly that the document is not stored after the session.

## Deeds

- Show the pre-filled request or complaint as editable text.
- The actions are "Copy", "Download" and a link to the agency's own form. There is no "Send" button.

## Copy

All visible text follows `copy.md` and `legal.md`.
