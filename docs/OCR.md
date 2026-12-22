# Recognition

A user selects the mirrored game window. The browser processes frames locally with tv/ocr.js. In tv/tv.js, frameEvidence checks repeated observations. The actor resolver uses the confirmed lineup to correct likely spelling errors and reject uncertain matches. An exact match takes precedence. Similar names can still be ambiguous.

Run npm run test:ocr. Start with tests/recognition.cjs for spelling pairs and dropouts. Use tests/lineup-ocr.cjs for real worker reads from synthetic frames and tests/lineup-all.cjs for the full demo roster. Exercise both modes and check that a repeated frame cannot award a second kill. Avoid tuning against a single name.
