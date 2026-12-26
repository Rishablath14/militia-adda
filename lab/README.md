# Puck listening room

The library is a local experiment. It reads fictional scripts only and writes to the ignored private/puck-library directory. It is excluded from the static build. Generated recordings are candidates for review, not automatically published clips.

Run npm run library on macOS to import a previous 16-line batch, rebuild the listening room and compress missing clips using afconvert. Open private/puck-library/index.html locally. The JSON manifest records clip boundaries and cue requirements. Original WAV batches are retained. Scripts use combinations of written phrases, so rotate both the family and wording during future playback. Review actual speech against each script. Silence detection cannot verify words or meaning.

## Scheduled generation

Only use an unbilled Gemini project. Save GEMINI_API_KEY in the ignored .env.lab file. The tool cannot determine the billing tier or see usage by other clients. Disable the scheduler before changing billing. The playground and generator share a local counter in this checkout. Other devices and apps can also use the project quota. The display is a local estimate.

- Run node lab/schedule.mjs start from the repository root to install a macOS user LaunchAgent. It starts requesting on the next Pacific date. Leave the Mac logged in and awake with internet access. Every ten minutes it checks for one missing batch. Generation can use up to eight of ten voice requests per Pacific day. Each attempt reserves a slot on disk before fetching, even on failure. Manual requests reduce available capacity. A separate text limit allows 500 attempts per Pacific day. The 61-second rolling limits are three voice requests and fifteen text requests. Conservative serialized payload byte budgets of 9,000 and 210,000 respectively help limit input size. They are not provider token counts. A 429 stops that model for the day. No requests are made during the last two minutes before Pacific midnight.
- Run node lab/library.mjs --pause to immediately disable future scheduled requests. Run node lab/schedule.mjs stop to unload and remove the agent.
- The agent stops requesting after 30 days, when every batch has a source, or if the key file or pinned generation files change. The installed timer remains until removed. A changed Node path or moved checkout also requires reinstalling. Check private/puck-library/status.json for the last successful check and schedule.log for errors.
- A batch provider failure blocks voice requests for the remaining Pacific day. Invalid credentials, permissions or model errors pause generation. Keep the usage and text-usage directories to preserve the daily cap. Never delete the source files to force regeneration. Review any flagged batches in the manifest against their original WAV files. Run npm run library to retry local processing without any API calls.
- npm run test:library runs the offline tests.

Run node lab/schedule.mjs refresh to reload a reviewed update without extending an existing schedule. Playback in either mode reads local recordings only and is independent of all quotas.
