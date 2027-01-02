# Huewake

An offline vision board for Android and iOS phones. Pictures start faded, and regain color, depth, and motion as you complete the steps toward each goal.

Boards, photos, and goals stay on the phone. There are no accounts, and the Android app has no internet permission.

**Status:** early setup. The app opens to a blank screen until the design is agreed.

## Develop

Needs Node.js 24 or later.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

`npm run build` bundles the app for Android but does not make an installable file. That arrives with the first prototype.

## Documents

- [DESIGN.md](DESIGN.md): the design system
- [docs/decisions](docs/decisions): choices that are costly to reverse
