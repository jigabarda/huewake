# 0002: A local error log instead of online monitoring

- **Date:** 2027-01-02
- **Status:** accepted. The owner granted an exception to Article 16 of the constitution, for Huewake only.

## Context

Article 16 requires error tracking, an uptime check, and alerts that reach the owner. All three need a network, and Huewake makes no network requests. It also has no server whose uptime could be checked.

## Decision

- Keep a small, size-limited error log on the phone. It never contains goal text, photos, or file names.
- People can read the log and share it from Settings. Nothing is sent automatically.
- At each start, check for a damaged database or missing photos, and say what was found.

## Alternatives

- **An online error service:** breaks the promise that the app makes no network requests.
- **The startup check alone:** problems on other people's phones would be hard to diagnose.

## Consequences

- The owner hears about a problem only when someone shares the log.
- Crashes that close the app instantly may not be recorded.
- Adding any online feature later means revisiting this decision.
