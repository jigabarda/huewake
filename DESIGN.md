# Design system

**Status:** draft, not yet agreed with the owner

## Direction

- **For:** [who uses this, and what they are trying to do]
- **Feels:** [three words]
- **Does not feel:** [three words]
- **References:** [two or three real products, and what to borrow from each]
- **Signature:** [the one or two details that make this recognizable, and why they fit]

## Color

Use the role in code, never the raw value.

| Role | Light | Dark | Used for |
| --- | --- | --- | --- |
| `background` | [value] | [value] | Page |
| `surface` | [value] | [value] | Cards, panels, menus |
| `text` | [value] | [value] | Main text, at least 4.5:1 on its background |
| `text-muted` | [value] | [value] | Secondary text, at least 4.5:1 |
| `border` | [value] | [value] | Dividers and outlines |
| `accent` | [value] | [value] | Main action and links only |
| `on-accent` | [value] | [value] | Text on the accent color |
| `focus` | [value] | [value] | Focus ring, at least 3:1 |
| `success`, `warning`, `danger` | [values] | [values] | Status, always with text or an icon too |

## Type

- **Headings:** [family, weights, and why]
- **Body:** [family, weights, and why]
- **Scale:** [sizes and line heights, five to seven steps]
- **Line length:** 45 to 75 characters for reading text

## Space, shape, and depth

- **Spacing scale:** [values]
- **Layout:** [maximum width, grid, and breakpoints]
- **Radius:** [values, and where each applies]
- **Elevation:** [shadows or borders, and when each is used]

## Motion

- **Durations and easing:** [values]
- **Used for:** [what may move, and why]
- Respect the reduced-motion setting.

## Components

| Component | Variants | States checked | Location |
| --- | --- | --- | --- |
| Button | [primary, secondary, danger] | default, hover, focus, disabled, loading | [path] |
| Input | [variants] | default, focus, error, disabled | [path] |

Add a row before building a new component.

## Voice

- **Tone:** [how the product speaks]
- **Buttons:** say what happens, such as "Save changes", not "Submit"
- **Errors:** what went wrong and what to do next
- **Empty states:** what belongs here and how to add the first one

## Avoid

[Patterns this product does not use, and why]

## Changes

| Date | Change | Reason |
| --- | --- | --- |
