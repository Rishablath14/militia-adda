# Live calls

Militia TV turns confirmed feed events into match context, then prioritises and groups calls before speech. CTF uses flags and the clock. Normal mode uses team points. Keep the opener, live play and final result distinct. Avoid inferring a weapon, player or winner from uncertain evidence.

Use npm run test:commentary for interruptions, score changes, bursts and repeated lines. The automated timing tests simulate speech callbacks. For real audio run npm run test:native on a Mac with local Hindi Neel exposed to Chrome. Check pronunciation and gaps by ear. Solo selection must survive voice list refreshes.
