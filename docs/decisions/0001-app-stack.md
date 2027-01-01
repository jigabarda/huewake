# 0001: Expo and SQLite, with everything on the phone

- **Date:** 2027-01-02
- **Status:** accepted

## Context

Huewake must work in airplane mode from its first launch, on Android and iOS phones, with up to 30 photos moving smoothly on one board. Development happens on Windows. The owner asked for React Native.

## Decision

- React Native with Expo SDK 58, TypeScript in strict mode, and Expo Router.
- Reanimated and Gesture Handler for motion and canvas gestures.
- One SQLite database for boards, goals, and steps. Photos are copied into app storage as resized files.
- Screens go through one data layer. Records have unique IDs and created and updated times, so sync could be added later.
- The release build has no internet permission on Android.

## Alternatives

- **Framer Motion:** does not support React Native.
- **React Native Skia for the whole canvas:** strong effects, but it replaces normal views, which makes screen reader support harder. The prototype decides whether it is needed for the fade to color.
- **Photos inside the database:** makes the database large, and backup and recovery slower.
- **Links to gallery photos:** they break when the original is moved or deleted.

## Consequences

- Nothing leaves the phone unless the owner of the board exports it. A lost phone without a backup file means lost boards.
- iOS builds need a cloud build service or a Mac. Installing on an iPhone needs the paid Apple Developer Program.
- Syncing between phones would need a new decision.
