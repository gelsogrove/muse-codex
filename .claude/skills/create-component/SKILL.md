---
name: create-component
description: Creates a reusable React component in the frontend, with styles, translations, tests and export. Use it when the user asks for a new component, a reusable UI element or a variant of an existing component.
---

# Create a React component

Follow these steps in order. The full rules are in `.claude/rules/frontend.md`.

## 1. Search before creating

- Read `frontend/src/components/index.ts`, if it exists.
- If a component already does the job, use it. If it only lacks a variant, add a typed prop instead of duplicating it. In both cases stop here: do not create a new component.

## 2. Choose the location

- Used, or usable, by more than one area: `frontend/src/components/<Name>/`.
- Used by a single page: next to that page, not in `components/`.

State the choice and the reason in your summary.

## 3. Create the files

- `<Name>.tsx`: a function component with hooks. One component per file, PascalCase name.
- `<Name>.test.tsx`: the tests (step 6). Write them first and see them fail.
- `<Name>.module.scss`: only if the component needs styling. Use only the variables from `frontend/src/styles/abstracts/`, no hand-written values. If SCSS is not set up yet (the `sass` package or that folder is missing), stop and ask the user before setting it up.

## 4. Define the props

- An explicit type for every prop. `any` is forbidden.
- Variants (size, state) are typed props.
- Variable content comes through `children` or explicit slots.
- JSDoc comments in English on public props.
- shadcn/ui is used only in the admin area: a component used by the public area must not import it.

## 5. Texts

- No hard-coded text inside the component.
- Visitor area: every visible text has a translation key, such as `booking.form.email`. Add the key to all five files in `frontend/src/i18n/` (`it`, `en`, `es`, `fr`, `de`). A key missing in one language is an error.
- Admin area: Italian only, no translation files.
- Shared components receive their texts through props.

## 6. Accessibility and tests

- Use the right semantic HTML element; add an ARIA role or a label only when the element does not already provide them.
- Interactive components (buttons, fields, menus) handle focus and keyboard inside the component.
- Tests: at least one assertion for each main variant. Interactive components also need a test of the keyboard behaviour; components with no interaction do not.
- Select elements by role or visible text, never by CSS class.

## 7. Export

- If the component is shared, add it to `frontend/src/components/index.ts`. Other areas import only from there.

## 8. Check

- Run `npm run test:unit` and `npm run lint` and report the real result.
- If a script is missing, or Jest does not pick up the new test file, report it as a problem, never as a success.
- If the change touches shared props or APIs, run `/review`.
