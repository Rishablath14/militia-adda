# Militia Adda

Draft balanced squads, run a local CTF or team deathmatch night and hear live Hinglish commentary from a shared spectator screen. Militia Adda is an independent companion for Mini Militia Classic. It has no game server integration or account system.

![Team divider with the fictional demo lineup](docs/play.png)

## Run locally

Use Node.js 24, npm and Google Chrome. From the extracted source directory run

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:4173 and restart the command after edits. The build uses Node built-ins. Playwright Core is only for testing. The planned GitHub home is `Rishablath14/militia-adda`.

## Play a round

1. Edit the sample roster, select active players and choose the map and mode. Use in-game spellings for better recognition.
2. Divide teams and confirm the match. Open Militia TV, preview a locally installed voice and share the spectator window. For an iPhone mirrored on a Mac, share the QuickTime preview.
3. Keep the clock, scores and kill feed readable. Check the detected highlights and review saved rounds in the Hall of Fame.

The app reads visible text locally. Fast events, ambiguous names and obscured scores can lead to missed or incorrect calls. Try the demo before a live match.

## Offline use and privacy

Load once over HTTPS or localhost with a working connection and wait for offline readiness. Reload offline before leaving Wi-Fi. Speech needs a local voice exposed by your browser. Your game still needs its own multiplayer connection. Browser storage is device, profile and origin specific. Export a private backup before changing hosts or clearing site data.

## Development

- `npm run build` creates the static site in `dist/`. Only deploy that directory.
- `npm run audit:release` checks the built site.
- `npm test` builds, audits and runs the automated regression suites.

Read [Contributing](CONTRIBUTING.md), [Testing](docs/TESTING.md), [Architecture](docs/ARCHITECTURE.md), [OCR](docs/OCR.md), [Commentary](docs/COMMENTARY.md), [Storage](docs/STORAGE.md), [Deployment](docs/DEPLOYMENT.md) and the [Roadmap](docs/ROADMAP.md).

[MIT](LICENSE) © 2026 Rishab Lath. Bundled components retain their [own licenses](THIRD_PARTY_NOTICES.md). Game names belong to their respective owners.

## Local Kokoro Hindi commentary (optional)

On macOS with Python 3.11 and Node installed, run these setup commands once from the project root. The [Kokoro ONNX conversion](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) and voice bank stay outside the public build.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r voice/requirements.txt
mkdir -p .voices
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
curl -fL "$base/kokoro-v1.0.onnx" -o .voices/kokoro-v1.0.onnx
curl -fL "$base/voices-v1.0.bin" -o .voices/voices-v1.0.bin
shasum -a 256 -c voice/checksums.txt
```

Start with `npm run voice`. Keep the terminal running. Visit http://127.0.0.1:4174/lab to audition, adjust speed and download individual WAVs. The match button alternates Omega/Psi or Alpha/Beta. In http://127.0.0.1:4174/tv.html open **Voice & speed**, select a Kokoro voice, optionally enable Duo, then try the demo. The same selection works in the embedded match. With the voice server running, the app on port 4173 also supports Kokoro. Stay on your usual address to keep your existing browser storage. Use the app backup and restore controls to bring across an existing roster.

The local server needs no internet after setup. Only commentary text, voice and speed go to the loopback endpoint. The last 96 renders are cached in memory until eviction or shutdown. Failed calls leave the written commentary available. For clearer pronunciation, try Hindi script for player names. The public static site keeps its system voice options.

With the server running and npm dependencies installed, run `node voice/check.cjs` for the Chrome audio smoke test. Run `.venv/bin/python -B voice/pack.py` to render the 20 examples to `.voices/hindi-sampler.zip` for listening outside the app.
