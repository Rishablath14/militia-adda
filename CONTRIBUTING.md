# Contributing

Follow the [setup guide](README.md) and the [code of conduct](CODE_OF_CONDUCT.md). After publication, fork the repository, create a short topic branch and open a focused pull request against main. Describe the player problem and include a failing example for fixes.

Keep assets local, preserve saved data and avoid new runtime dependencies. Add tests with fictional players. Keep captures, private aliases, exports and local configuration outside the checkout. Inspect the file list and diff before committing. Run npm test before review. Include mobile and desktop checks for UI changes.

When adding an offline file, update both scripts/assets.mjs and the worker core list. Keep the worker version placeholder intact. Include redistribution notices for new assets. Contributions are submitted under the project MIT license.
