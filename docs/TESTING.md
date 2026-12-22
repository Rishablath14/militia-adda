# Tests

Use Node 24 and installed Chrome. Run npm ci once. npm test builds the site, checks the release and runs browser and logic tests against dist. Tests use fresh contexts and disposable storage. Some use a local HTTP server for service workers.

- npm run test:offline exercises caching, interrupted updates, recovery and score reads.
- npm run test:ocr and npm run test:commentary isolate the two live pipelines.
- npm run test:upgrade simulates a cache version change. For a real upgrade run `PREVIOUS_DIST=/absolute/path/to/extracted/site npm run test:upgrade`. Only use a trusted build. The test seeds synthetic records, checks storage after activation and verifies recovery.
- npm run test:native requires the local Neel voice and is separate from CI.

Before release, check mobile and desktop screens, keyboard interaction, backup and restore, an offline cold launch and both game modes with a mirrored device. Private recordings stay outside source control. Automated tests cannot guarantee recognition on every screen or natural speech on every OS.
