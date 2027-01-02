# 0003: Gray copies for the fade, and ready-made shadow pictures

- **Date:** 2027-01-02
- **Status:** accepted

## Context

A goal's picture fades from gray to color, lifts, and glows as steps are finished. This has to stay smooth with 30 photos on one board, on Android and iOS. React Native's built-in grayscale filter does not work on iOS.

A prototype tried three fades and three kinds of shadow with 30 photos, in a release build on an Android 17 emulator. Frames per second:

| Shadows, with gray copies | Dragging | All photos moving |
| --- | --- | --- |
| Blurred live | 17 | 10 |
| Ready-made picture | 32 to 57 | 30 to 47 |
| None | 42 | 45 |
| One photo, no shadow while dragging | 49 | 53 |

## Decision

- **Fade:** save a gray copy of each photo when it is added, and fade the color photo in over it.
- **Shadows and glow:** stretch a soft shape made once in advance. Never animate a live blur.
- **Glow:** draw it beneath every photo, so it lights the table and does not tint the neighbors.

## Alternatives

- **A gray layer with a saturation blend:** needs no second file, but depends on blending that was not tried on iOS, and needs Android 10.
- **Drawing the board with Skia:** about as fast here. Captions and screen reader support would need a second layer on top.

The three fades were too close to rank. Results changed more between runs than between methods.

## Consequences

- Each photo takes a little more storage, and about 0.1 seconds more to add on the emulator.
- The target of 60 frames per second is not proven. One photo alone did not reach it on the emulator, so it needs a real phone.
- Measure again on a phone before the first release. If it is too slow, try the other fades first.
