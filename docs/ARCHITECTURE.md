# Architecture

The three entry points share static files and browser storage. The browser needs no Node server in production.

| Entry | Responsibilities |
| --- | --- |
| index.html | app.js and draft.js handle the roster and divisions. arena.js manages match presentation. |
| tv.html | tv/tv.js processes spectator frames, interprets events and directs calls. speech.js manages local voices. |
| hall.html | hall.js presents saved results. career.js handles local records and recovery. |

install.js registers sw.js. The build fingerprints site assets and the worker together. Installation downloads the core set before activation. The active worker serves cached responses including extensionless routes. Close all old tabs for the next worker to take over.

The source contains a prebuilt OCR bundle. Treat changes to it as dependency upgrades and verify licensing, size and real offline worker operation.
