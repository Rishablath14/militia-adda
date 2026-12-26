# Recognition

A user selects the mirrored game window. The browser processes frames locally with tv/ocr.js. In tv/tv.js, frameEvidence checks repeated observations. The actor resolver uses the confirmed lineup to correct likely spelling errors and reject uncertain matches. An exact match takes precedence. Similar names can still be ambiguous.

Run npm run test:ocr. Start with tests/recognition.cjs for spelling pairs and dropouts. Use tests/lineup-ocr.cjs for real worker reads from synthetic frames and tests/lineup-all.cjs for the full demo roster. Exercise both modes and check that a repeated frame cannot award a second kill. Avoid tuning against a single name.

## When a kill counts

Both readers require a repeat observation of the event type and resolved players within 1.1 seconds. Combat messages can survive one dropped scan. Scores and winners must repeat on consecutive scans. The readers keep separate histories so reading one image twice with different engines cannot confirm a kill.

Weapon and headshot labels need their own repeat observation. A missing or disputed label leaves the first call neutral. If the weapon later stabilises on the same entry, the recap can gain a weapon credit without another kill or voice call. A continuously visible line keeps its first confirmed weapon. Two indistinguishable kills with no visible break can still look like a single event.

In full-window mode, a confirmed lineup and evidence of damaged kill text can trigger a local OCR pass on the upper feed while the fast reader tracks visible badges and rows. The crop accepts kills only. It cannot award a flag or declare a winner. This reuses the existing worker with one request in flight. No additional model, upload or stored correction profile is involved.

## Scoreboard evidence

A confirmed match can use two complete scoreboard snapshots to help interpret an unresolved kill message. Each snapshot must repeat, include every lineup name exactly once and have consistent kills, deaths and net points. The change must be one player's kill and another player's death. Multiple simultaneous changes, counter resets and partial scoreboards provide no new identity evidence.

For 1.8 seconds after the change, one exact name in the message can anchor a plausible reading of the other name. Existing player matches take precedence. A scoreboard delta cannot generate a kill call. The message still needs confirmation. Team colours describe scores and do not identify individual players.

Only a unique spelling with a known glyph substitution can be reused after a confirmed event. Ambiguous spellings expire with the scoreboard evidence. The session keeps at most 32 such spellings in memory and resets them with the round or a new confirmed lineup.

## Spectator modes

Squad is the default for the TV tab and for commentary started from a match.
Open Spectator uses a separate page state at `tv.html?spectator=open`.
Stop sharing to switch modes. Names come from accepted join and combat
messages and repeated scoreboard rows. The scoreboard reader samples a
small area left of each name for a colour marker. Repeated markers must
agree with a known team. Conflicts leave the player unassigned. Feed
text colours describe events and do not identify a player's team.

Open Spectator tracks Blue and Orange flag scores in CTF and repeated
team score badges in TDM. It skips team comparisons when badges are
missing. Results stay in the current page until the next round or navigation.
There is no automatic career save, interrupted-match recovery or historical
rivalry lookup in Open Spectator. Squad data and recovery remain separate.
