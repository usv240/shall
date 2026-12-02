---
inclusion: fileMatch
fileMatchPattern: ["apps/**", "skeleton/browser/**", "**/*.tsx", "**/*.jsx", "**/*.css", "**/*.html", "**/tailwind.config.*", "**/postcss.config.*"]
---

# Design system

Both apps share one visual language so they read as one product. Shared components and tokens live in the skeleton or a shared UI package, not copied into each app. Each app may change only its accent color and name.

This is a starting point. Change it in this file, not ad hoc in components.

## Principles

- Calm and readable over clever. A grieving person or a tired job seeker should understand the screen in one read.
- The evidence is the interface. Each verdict shows the quoted clause, the citation, the retrieval date and the quoted passage from the document, in that order.
- Nothing looks like an accusation. No red alarm banners, no warning icons on business names.

## Verdicts

Every verdict shows its name as text. Color is a second signal, never the only one.

| Verdict | Label text | Treatment |
|---|---|---|
| possible violation | Possible violation | amber border and label |
| needs human review | Needs human review | blue-gray border and label |
| pass | Pass | green border and label |
| not applicable | Not applicable | neutral gray, collapsed by default |

Order results: possible violation, needs human review, pass, not applicable.

## Evidence

- Clause text in a block quote with the citation and "Text retrieved <date>" under it.
- The document passage in a separate block quote labeled "From the document".
- When an item is absent, show "Not found in the document:" and the item name, with no block quote.
- Offer a way to see the passage in context in the original document where possible.

## Typography and layout

- System font stack. Body text at least 16px, line height 1.5.
- One column, max width about 70 characters for reading text.
- Plain headings that say what the section is.

## Accessibility

- Meet WCAG 2.2 AA: contrast, focus visible, full keyboard use, labels on every input.
- Use semantic HTML: headings in order, lists for lists, `blockquote` for quotes, `button` for actions.
- Status changes such as "Checking..." are announced to screen readers.
- Respect `prefers-reduced-motion`. No animation is needed to understand anything.

## Intake

- One screen with four options: paste text, web address, PDF, photo.
- Say plainly that the document is not stored after the session.

## Deeds

- Show the pre-filled request or complaint as editable text.
- The actions are "Copy", "Download" and a link to the agency's own form. There is no "Send" button.

## Copy

All visible text follows `copy.md` and `legal.md`.
