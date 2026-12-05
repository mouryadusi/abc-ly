#!/usr/bin/env bash
# ABC LY: build the iOS app on a Mac, from a clean checkout. NOTHING IN THIS SCRIPT HAS BEEN RUN: it was written on Linux, where
# macOS, Xcode and the Capacitor packages are unavailable. Read docs/MAC_XCODE_EXECUTION_PACKAGE.md first. Every step prints what it
# does and the real tool output is saved under native-reports/, so the result can be checked rather than believed.
#
#   scripts/mac/ios-build.sh prepare     tests, web build, add Capacitor (first time), generate ios/, configure, sync, file checks
#   scripts/mac/ios-build.sh simulator   build for the iOS Simulator (no signing) and boot-install-launch on a simulator
#   scripts/mac/ios-build.sh archive     signed archive + export for App Store Connect (needs TEAM_ID and an Apple Developer account)
#
# Environment: APP_ID (default: the appId in capacitor.config.json), TEAM_ID (Apple team, archive only), SIM_NAME (default: the first available iPhone simulator).
set -euo pipefail
cd "$(dirname "$0")/../.."
STAGE="${1:-}"; REPORT=native-reports; mkdir -p "$REPORT"
say() { printf '\n== %s\n' "$*"; }
die() { printf 'STOP: %s\n' "$*" >&2; exit 1; }

[ "$(uname -s)" = "Darwin" ] || die "this needs macOS (found $(uname -s)). On Linux you can only run: npm test, npm run build, npm run ios:check (against a project generated elsewhere)."
command -v node >/dev/null || die "Node.js is not installed (use Node 20 or newer)."
command -v xcodebuild >/dev/null || die "Xcode is not installed or its command line tools are not selected (xcode-select --install; sudo xcode-select -s /Applications/Xcode.app)."
xcodebuild -version | tee "$REPORT/xcode-version.txt"; node --version | tee "$REPORT/node-version.txt"

APP_ID="${APP_ID:-$(node -p "require('./capacitor.config.json').appId")}"
case "$APP_ID" in app.abcly.learn) echo "NOTE: using the placeholder bundle id $APP_ID. Choose one you own before any real release (docs/IOS_SETUP.md).";; esac

prepare() {
  say "1/6 unit tests (no install needed; the project has no runtime dependencies)"; npm test 2>&1 | tee "$REPORT/unit.log" | tail -5
  say "2/6 Capacitor packages (installed once, then committed with the lockfile)"
  if ! node -e "const p=require('./package.json');process.exit((p.devDependencies||{})['@capacitor/ios']?0:1)"; then
    npm install --save-dev --save-exact @capacitor/core @capacitor/cli @capacitor/ios 2>&1 | tee "$REPORT/npm-install.log" | tail -3
    echo "Commit package.json and package-lock.json now: the build is reproducible only with the lockfile."
  fi
  say "3/6 production web build"; npm run native:prepare 2>&1 | tee "$REPORT/web-build.log" | tail -3
  say "4/6 generate the Xcode project (first time only)"; [ -d ios ] || npx cap add ios 2>&1 | tee "$REPORT/cap-add.log" | tail -3
  say "5/6 apply ABC LY settings and copy the web build in"; npm run native:configure && npx cap sync ios 2>&1 | tee "$REPORT/cap-sync.log" | tail -3
  say "6/6 file checks (they read files only; they do not prove the app builds)"; npm run ios:check 2>&1 | tee "$REPORT/ios-check.log" | tail -30
}
simulator() {
  [ -d ios/App ] || die "ios/ not found. Run: scripts/mac/ios-build.sh prepare"
  SIM_NAME="${SIM_NAME:-$(xcrun simctl list devices available | grep -m1 -oE "iPhone [^(]+" | sed "s/ *$//")}"; [ -n "$SIM_NAME" ] || die "no iPhone simulator is installed (Xcode > Settings > Components)."
  say "build for the Simulator (unsigned)"
  xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator -destination "platform=iOS Simulator,name=$SIM_NAME" \
    -derivedDataPath "$REPORT/derived" CODE_SIGNING_ALLOWED=NO build 2>&1 | tee "$REPORT/xcodebuild-simulator.log" | tail -15
  APP_PATH="$(find "$REPORT/derived" -name 'App.app' -path '*Debug-iphonesimulator*' | head -1)"; [ -n "$APP_PATH" ] || die "build did not produce App.app; read $REPORT/xcodebuild-simulator.log"
  say "install and launch on '$SIM_NAME'"
  xcrun simctl boot "$SIM_NAME" 2>/dev/null || true; xcrun simctl install "$SIM_NAME" "$APP_PATH"; xcrun simctl launch "$SIM_NAME" "$APP_ID" | tee "$REPORT/simctl-launch.txt"
  xcrun simctl io "$SIM_NAME" screenshot "$REPORT/simulator-first-screen.png"
  echo "Built, installed and launched. Now do the manual checks in docs/REAL_DEVICE_QA_CHECKLIST.md (Simulator column)."
}
archive() {
  [ -d ios/App ] || die "ios/ not found. Run: scripts/mac/ios-build.sh prepare"
  [ -n "${TEAM_ID:-}" ] || die "set TEAM_ID to your Apple Developer team id (10 characters, from developer.apple.com > Membership). This step cannot run without an Apple Developer account."
  say "archive (signed with automatic signing for team $TEAM_ID)"
  xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' -archivePath "$REPORT/ABCLY.xcarchive" \
    DEVELOPMENT_TEAM="$TEAM_ID" CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates archive 2>&1 | tee "$REPORT/xcodebuild-archive.log" | tail -15
  [ -d "$REPORT/ABCLY.xcarchive" ] || die "no archive was produced; read $REPORT/xcodebuild-archive.log"
  cat > "$REPORT/ExportOptions.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>method</key><string>app-store-connect</string><key>teamID</key><string>$TEAM_ID</string><key>signingStyle</key><string>automatic</string><key>uploadSymbols</key><true/></dict></plist>
PLIST
  xcodebuild -exportArchive -archivePath "$REPORT/ABCLY.xcarchive" -exportPath "$REPORT/export" -exportOptionsPlist "$REPORT/ExportOptions.plist" -allowProvisioningUpdates 2>&1 | tee "$REPORT/xcodebuild-export.log" | tail -8
  echo "Archive exported to $REPORT/export. Validate and upload with Xcode Organizer or the Transporter app (see docs/MAC_XCODE_EXECUTION_PACKAGE.md). This script does NOT upload."
}
case "$STAGE" in prepare) prepare;; simulator) simulator;; archive) archive;; *) die "usage: scripts/mac/ios-build.sh prepare|simulator|archive";; esac
say "finished stage '$STAGE'. Reports are in $REPORT/. A finished script is not a passed QA: see docs/REAL_DEVICE_QA_CHECKLIST.md."
