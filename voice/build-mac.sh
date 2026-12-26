#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
app="private/Militia Voice.app"
mkdir -p "$app/Contents/MacOS"
cat > "$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>app.netlify.mini-team-divider.voice</string>
<key>CFBundleName</key><string>Militia Voice</string>
<key>CFBundleExecutable</key><string>MilitiaVoice</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleVersion</key><string>1</string>
<key>LSUIElement</key><true/>
<key>LSMinimumSystemVersion</key><string>13.0</string>
</dict></plist>
PLIST
swiftc -swift-version 5 -target "$(uname -m)-apple-macosx13.0" -module-cache-path private/swiftcache voice/Launcher.swift -o "$app/Contents/MacOS/MilitiaVoice"
codesign --force --sign - "$app"
