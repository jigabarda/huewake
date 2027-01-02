# Design system

**Status:** agreed with the owner on 2027-01-02. Changes are listed at the end.

## Direction

- **For:** people who like vision boards but lose touch with them after a week. They open the app for a minute, often in the evening, to look at what they want and tick off a small step.
- **Feels:** modern, calm, tactile
- **Does not feel:** busy, childish, like a productivity tool
- **References:** instant photo prints, for the white border with a caption. A photographer's gray card, for a neutral ground that does not tint the colors next to it. Red pencil marks on contact sheets, for showing which pictures have been worked on.
- **Signature:** the developing print. A goal's picture starts as a pale gray print and develops into full color as steps are done. Nothing else in the app fades this way, so gray always means "not there yet".

## Color

Use the role in code, never the raw value. Grays are neutral on purpose: the pictures are the main color on screen.

| Role | Light | Dark | Used for |
| --- | --- | --- | --- |
| `background` | `#D2D2CF` | `#222221` | Screen |
| `table` | `#C4C4C1` | `#2C2C2B` | The board's page, under the prints |
| `surface` | `#F7F7F5` | `#333332` | Sheets, menus, inputs |
| `print` | `#FCFCFA` | `#F4F4F1` | Print borders and text cards. Stays white in dark, like real paper |
| `onPrint`, `onPrintMuted` | `#1B1B1A`, `#4A4A48` | same | Captions on a print, in both themes |
| `text` | `#1B1B1A` | `#F2F2F0` | Main text |
| `textMuted` | `#4A4A48` | `#B9B9B5` | Secondary text |
| `divider` | `#A9A9A6` | `#4A4A48` | Lines between rows. Never the only edge of a control |
| `control` | `#5F5F5C` | `#9A9A96` | Outlines of inputs, checkboxes, and secondary buttons |
| `action`, `onAction` | `#1B1B1A`, `#F7F7F5` | `#F2F2F0`, `#333332` | Main button |
| `mark`, `onMark` | `#961A16`, `#FFFFFF` | `#FF8A7F`, `#2A0806` | Progress only: completed steps and "Done". On a print, always the light value |
| `focus` | `#1B1B1A` | `#F2F2F0` | Focus ring, 3 wide with a gap of 2 |
| `notice` | `#6B4300` | `#F2C879` | Errors and warnings, always with an icon and words |

Text is at least 4.5:1 on every ground it is used on, and control outlines at least 3:1.

**Red means progress, not danger.** Deleting uses the `action` color with a bin icon, the word "Delete", and a confirmation that names what will be lost.

Color cards offer eight colors: `#1F7F86`, `#E3A62F`, `#C8553D`, `#5B7F4A`, `#3F5F8C`, `#D9A3A0`, `#E9E4D8`, `#2B2B2A`.

## Type

- **Family:** Instrument Sans for everything, in 400, 500, 600, and 700, bundled with the app. It is plain enough to sit beside photos, and slightly narrow, so captions fit on small prints.
- **Missing characters:** the font has no peso sign and no emoji. Those fall back to the phone's own font.
- **Scale (size/line):** 12/16, 14/20, 16/23, 20/26, 24/28, 28/32
- **Roles:** screen title 24 bold, goal title 28 bold, body 16 regular, buttons and captions 14 semibold, caption details 12 medium
- **Larger text:** the interface follows the phone's text size. Captions on prints scale with the board instead, and the item list shows the same words at full size.
- **Line length:** 45 to 75 characters for reading text

## Space, shape, and depth

- **Spacing scale:** 4, 8, 12, 16, 24, 32, 48
- **Layout:** one column with 24 at the sides. The board page is twice as tall as it is wide.
- **Touch targets:** at least 48 by 48
- **Radius:** 2 for prints and cards, 10 for buttons, inputs, and menus, 16 for the top of sheets, full for checkboxes
- **Print border:** 4% of the print's width at the top and sides, and a taller strip with the caption below
- **Elevation:** shadow shows how far a print has lifted off the table, and nothing else. Sheets use `surface` and a dimmed background.

| Level | Shadow | Used for |
| --- | --- | --- |
| Flat | 1 down, 2 blur, 22% black | 0 to 49%, and items that are not goals |
| Lifted | The soft shadow picture at half strength, 18% black | 50 to 99% |
| High | The same at 60%, 22% black. Darker would turn the glow brown | 100% |
| Held | The same at full strength, 36% black | The item being dragged |

## Coming alive

| Progress | Color | Depth | Movement |
| --- | --- | --- | --- |
| 0% | No color, low contrast, slightly bright | Flat | None |
| 1 to 49% | Color and contrast rise with each step | Flat | None |
| 50 to 99% | Mostly full color, still rising | Lifted | The picture drifts slowly inside its border |
| 100% | Full color | High, with a warm glow on the table beneath all prints | One celebration, then a slow drift and a glow that gently rises and falls |

Steps must look different from each other, so color rises slowly at first and faster near the end: 15% at a quarter done, 40% at half, 70% at three quarters, and 100% when finished. Photos that are already black and white cannot show this, so depth, movement, and the caption carry the meaning.

Shadows and the glow are soft pictures made in advance and stretched to fit. A blur is never drawn live, because it was the main cause of slow movement in the prototype.

On a board, photos are loaded at 1.5 times the size they are shown, or 3 times once the page is enlarged, and a gray or color copy that cannot be seen is left out. Android keeps about 124 MB of pictures ready to draw on a 1080 by 2400 screen. Above that, 30 photos drop from about 45 frames per second to 6.

## Motion

| Token | Value | Used for |
| --- | --- | --- |
| `press` | 120 ms, ease-out | Buttons |
| `pickUp` | spring, stiffness 260, damping 22 | Picking up and putting down an item, with a 3% scale |
| `open` | spring, stiffness 180, damping 24 | A print growing from the board into the goal screen |
| `develop` | 600 ms, ease-in-out | Color and depth changing after a step is ticked or unticked |
| `celebrate` | 1600 ms, once per goal | The print lifts, its color opens in a circle from the center, and it settles. Ticking the last step again later does not repeat it |
| `drift` | 12 s loop, 2% of the picture's width | Goals at 50% or more |
| `glow` | 6 s loop, between 70% and full strength | Finished goals |

- Gestures interrupt every animation, and the item continues from where it is.
- Loops stop when off screen, when the app is in the background, and while an item is being dragged.
- **Reduced motion:** no drift, glow loop, springs, or celebration movement. Changes become a 150 ms fade, and finished prints keep a still glow.

## Components

A row without a location is not built yet.

| Component | Location | Variants | States to design |
| --- | --- | --- | --- |
| Button | `src/components/button.tsx` | main, plain | default, pressed, focus, disabled, loading |
| Icon button | `src/components/button.tsx` | icon only, with its name below | default, pressed, focus, disabled |
| Text field | `src/components/field.tsx` | one line, several lines | default, focus, error |
| Sheet | `src/components/sheet.tsx` | menu, form, confirmation | open, with an error |
| Full-screen message | `src/components/message.tsx` | empty, error | default |
| Notice | `src/components/notice.tsx` | working, problem, done with Undo | shown, closed |
| Print | `src/board/card.tsx`, `src/board/board-item.tsx` | photo, text card, color card | selected, held, photo missing, goal at each stage of progress, also in words |
| Goal picture | `src/alive/alive-picture.tsx` | photo, text card, color card | every stage, the celebration |
| Glow and shadow | `src/alive/around.tsx` | glow, shadow | moving, still |
| Page | `src/board/stage.tsx` | default | whole, enlarged, empty board |
| Item controls | `src/app/board/[id].tsx` | move, size, turn, layer | default, pressed, disabled at a limit |
| Board preview | `src/board/board-preview.tsx` | default | default, pressed, focus, empty board |
| Step row | `src/goals/step-row.tsx` | to do, done | default, pressed, focus. Steps move with buttons, not by dragging |
| Goal form | `src/goals/goal-sheet.tsx` | new, edit | default, choosing a month, with an error |
| Goal screen | `src/app/goal/[itemId].tsx` | with steps, without steps | not started, some done, done, goal is gone |

- The first tap on something selects it. A second tap opens its goal.
- A goal is planned for a month, not a day.
- Undo is a button at the top of a board and is always in the same place. Sheets cover it, and messages never do.
- Deleting one item happens at once, because Undo brings it back. Deleting a board asks first.
- Icons are one set of outlined line icons (Lucide, as a font), 24 in size and 2 thick, always with a label or a screen reader name.
- Tilt belongs to the user. New prints land straight, and the app never turns them by itself.

## Voice

- **Tone:** plain and warm, like a friend who remembers what you said. Never pushy about unfinished goals.
- **Progress:** always in words too, such as "3 of 5 steps done", "Not started", or "Done"
- **Buttons:** say what happens, such as "Add photo" or "Save goal"
- **Errors:** what went wrong and what to do next, such as "This backup is incomplete. Your boards were not changed. Try exporting it again."
- **Empty states:** what belongs here and how to add the first one, such as "This board is empty. Add a photo of something you want this year."
- **Permission denied:** what still works, and how to change it, such as "Huewake can't use the camera. You can still add photos from your gallery, or allow the camera in Settings."
- **Late goals:** the date is shown without blame, such as "Planned for March 2027"

## Avoid

- Purple-blue gradients, glass effects, and emoji as icons: they compete with the pictures
- Streaks, scores, and badges: the picture is the reward
- Colored or textured backgrounds behind a board: they change how the photos look
- Fake tape, pins, and handwriting: the print is enough, and more would look like a scrapbook kit

## Changes

| Date | Change | Reason |
| --- | --- | --- |
| 2027-01-02 | Lighter shadows for lifted and finished prints, and photos loaded at the size they are shown | The glow looked brown, and 30 goals were slow to draw |
| 2027-01-02 | Undo became a button at the top of a board instead of a bar, and short notices were added | Undo stays in reach after several edits |
| 2027-01-02 | Glow moved beneath all prints, stages set further apart, shadows made in advance | Found in the 30-photo prototype |
| 2027-01-02 | First version, from the direction "Print table" | Chosen and approved by the owner |
