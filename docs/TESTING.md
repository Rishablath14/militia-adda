# Tests

Use Node 24 and installed Chrome. Run npm ci once. npm test builds the site, checks the release and runs browser and logic tests against dist. Tests use fresh contexts and disposable storage. Some use a local HTTP server for service workers.

- npm run test:offline exercises caching, interrupted updates, recovery and score reads.
- npm run test:ocr and npm run test:commentary isolate the two live pipelines.
- npm run test:upgrade simulates a cache version change. For a real upgrade run `PREVIOUS_DIST=/absolute/path/to/extracted/site npm run test:upgrade`. Only use a trusted build. The test seeds synthetic records, checks storage after activation and verifies recovery.
- npm run test:native requires the local Neel voice and is separate from CI.

Before release, check mobile and desktop screens, keyboard interaction, backup and restore, an offline cold launch and both game modes with a mirrored device. Private recordings stay outside source control. Automated tests cannot guarantee recognition on every screen or natural speech on every OS.

## Feed benchmark

Run `npm run benchmark` to rebuild and execute the nine offline Chrome scenarios. The same benchmark is included in `npm test` and `npm run test:ocr`. It injects decoded text in the test page and drives the app's evidence, match memory, commentary and speech scheduling code. The benchmark and its synthetic names are excluded from the deployed site.

- Two-team CTF and TDM use 2v2, 3v3 and 4v4. TDM also uses three, four and five teams.
- Each layout includes four separate bursts. They exercise late and disputed weapon tags, spelling changes, trades, simultaneous kills, duplicate rows, stale observations and unknown names. CTF includes an overlapping flag capture. A separate rapid same-pair check verifies two credits with a cleared feed and different confirmed weapons.
- Each JSON line reports expected and observed kills, missing or duplicate credits, actor and weapon mismatches, captures, speech starts, repeated utterances and silent bursts. The expected weapon is the one supported when the kill first qualifies. Late weapon totals are checked separately in the recap.
- Median and p95 are per-layout simulated milliseconds from the first readable text in each burst to the first speech start in its window. The clock advances 180 ms between adjacent observations. A simulated local voice runs for 650 ms. Silent windows are counted separately. A grouped line can cover several kills.
- maxHandlerMs records the largest wall-clock time for handling a decoded frame, including log updates. It excludes image recognition, audio generation and rendering work outside that call. Compare on the same machine.

The scenarios exercise particular failure cases. They cannot establish accuracy on unseen game video, actual speaking latency or whether a line sounds natural. For pixel-level coverage run the lineup tests with the bundled worker. The damaged-feed test injects a readable HUD and verifies recognition of text in synthetic video. Follow with the native voice check and a local match when possible.

The match-context suite exercises exact scoreboard deltas, ambiguous names, round-local spelling corrections, multiple simultaneous changes, diagnostics and score reversals in both modes. The director suite checks expiry accounting with a simulated busy voice.
