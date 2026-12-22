# Storage and privacy

The browser keeps data in localStorage for each origin and profile. miniRoster holds players and draft history. militiaTV.rounds.v1 holds recaps and militiaCareer.v1 holds career data. The militia-1 export also covers militiaVoice, tvDuo and tvCrop. See career.js for the exact key list. Temporary recovery snapshots and other preferences may be outside an export.

Before a release use Hall of Fame → Backup & recovery and keep the export private. Test restore in a disposable profile. Check players, ratings, history and settings before replacing any data. A new domain, preview URL, different browser or private window has independent storage. Browser cleanup can erase local records. There is no cloud copy.

Do not change key names, defaults for existing records or backup validation without testing upgrades, failed writes and restore. Never add real exports to test fixtures.
