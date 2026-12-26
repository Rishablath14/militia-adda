# Live calls

Militia TV turns confirmed feed events into match context, then prioritises and groups calls before speech. CTF uses flags and the clock. Normal mode uses team points. Keep the opener, live play and final result distinct. Avoid inferring a weapon, player or winner from uncertain evidence.

Use npm run test:commentary for interruptions, score changes, bursts and repeated lines. The automated timing tests simulate speech callbacks. For real audio run npm run test:native on a Mac with local Hindi Neel exposed to Chrome. Check pronunciation and gaps by ear. Solo selection must survive voice list refreshes.

## Score continuity

Militia TV tracks each team's previous lead, largest recent deficit and ties at the top. Gully can refer back to an equaliser when the trailing team goes ahead, or acknowledge a side taking back the lead. These lines replace the usual score reaction during open play. Busy passages and the last 30 seconds retain the shorter objective and clock calls. A fresh quiet passage can mention observed lead changes. No extra timer fills silence.

## Match diagnostics

Expand **Match diagnostics** after scanning starts to review the current local session. A new round clears the counters. They are excluded from backups and saved match records.

- Board-assisted kills used a scoreboard change or a spelling confirmed earlier in this round.
- Unresolved and repeat reads count scanner observations. Multiple frames can show the same event.
- Final row differences compare observed kills and deaths before recap correction. An unavailable final board leaves this check unknown.
- Queue delay measures the time between submission to the director's speech queue and the browser's speech start callback. It excludes capture and OCR latency.
- Expired items reached the queue's age limit. Deliberately grouped calls and superseded scores are separate from expiry. Voice issues include missing voices, reported playback errors and stalls.

These counters help explain gaps. They cannot count events that were never visible or measure real recognition accuracy.

## Local Puck playback

In Militia TV or a confirmed match, open Voice & speed, choose Use local Puck library and select the private/puck-library directory built by the [voice lab](../lab/README.md). Test voice plays a sample. Use a trusted, reviewed library. Reload the folder after generating more batches. The selection lasts for this TV session. Switch to device voice restores the existing settings. No audio, file paths or directory permissions are saved by the app.

The director reads the manifest and decodes individual clips on demand. Results supersede queued plays, followed by objectives, warnings and combat. Only one clip plays at a time. Repeated scripts are withheld for 90 seconds, related openings for 35 seconds and matching endings for 24 seconds. Uncovered events remain in the detailed caption feed. Names and exact scores are available there even when a recording is generic. Unconfirmed pickups and returns cannot be inferred from captures.

Run npm run test:commentary for deterministic coverage. With a locally built library, run npm run build followed by node lab/puck-flow.mjs to exercise actual offline Chrome decoding.

## Optional personalised Puck calls

On the same Mac run `npm run lab` with an unbilled Gemini key in the ignored .env.lab file. Keep this key on the Mac. In Chrome, open the HTTPS version of Militia TV or the local app served by `npm run dev`. Select the local Puck folder in Voice & speed, then Connect live Puck. Confirm the exact game site shown in the lab popup and leave it open. Use only with permission to share the spoken player names. Free-tier processing may be used for product improvement. The relay sends only the chosen line and delivery instructions to Google. It does not send footage or the roster.

One confirmed highlight and one known result can use live speech per Pacific day across all matches on this installation. The first qualifying call gets each slot. Failed attempts count. Manual tests or external project usage can reduce availability. The director uses local match facts, with no separate cloud writing request. It holds back the last available request for the result when choosing between live calls. Demos and unconfirmed lineups remain local.

The relay buffers one short streamed line until Gemini confirms completion. If speech cannot start in time it tries a matching local clip, otherwise the caption remains. Each complete line plays from a single local buffer, so a connection drop during playback cannot interrupt it. Disconnect to stay local. Reconnect after the daily reset to refresh the session budget.

## Offline Kokoro on a Mac

The optional local host runs the same built app on http://127.0.0.1:4174.
It uses the [Kokoro model](https://huggingface.co/hexgrad/Kokoro-82M) and
[voice bank](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0).
For a fresh install, use Python 3.11 and install the project dependencies first.
Run these once online from the project root.

```sh
python3.11 -m venv private/kokoro/env
private/kokoro/env/bin/python -m pip install -r voice/requirements.txt
private/kokoro/env/bin/python voice/setup.py
```

Run `npm run voice` before playing and keep it running. Choose Omega or
Beta under Militia TV → Voice & speed. Preview the voice before sharing.
Run `node voice/check.cjs` in another terminal to test with Chrome.
Stop with Ctrl+C. The host keeps up to 96 recent calls in RAM. Model files
and Python stay in the ignored private directory. No internet is needed
after setup. Static deployments keep their existing speech options.

Browser storage belongs to each origin. Your deployed roster stays on the
deployed site. To copy it, export a backup there and restore it on the local
origin after reviewing the restore prompt. Changes do not sync automatically.

## Netlify voice bridge and menu bar launcher

On macOS 13 or later with Swift command line tools, complete the local setup above.
Build the website and launcher from the project directory.

```sh
npm run build
sh voice/build-mac.sh
open "private/Militia Voice.app"
```

Keep the launcher in the private folder next to the kokoro directory. Start
either the launcher or the command-line server. Both use the same port.
The MM Voice menu shows readiness and provides Start, Stop, Restart, Open
Militia TV, optional Start at Login, and Quit. Login is disabled by default.

After deploying the web build, open https://mini-team-divider.netlify.app/tv.html
on the same Mac in the browser profile holding your roster. Under Voice & speed,
choose Connect Mac voice and allow local network access when prompted.
The browser contacts http://127.0.0.1:4174/voice/status after opt-in.
Only the exact production origin and same-origin local app may request speech.
Requests send commentary text (which can contain names), delivery stage,
voice and rate. No audio is uploaded. Kokoro preferences are kept separately
from device voices. Use device voices disables the bridge and stops polling.
If the server disappears, device options return until it reconnects.

Wait for Offline ready while online before switching networks. A cached site
still needs the running local server for Kokoro. A phone's loopback address
cannot reach the Mac. No Netlify functions, secrets or public tunnel are needed.
Run `node voice/bridge.cjs` with the launcher running for an isolated Chrome
check using local files under the production origin and pre-granted permission.
