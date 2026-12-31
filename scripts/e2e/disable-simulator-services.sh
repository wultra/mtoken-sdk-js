#!/bin/bash

# Turns off simulator services that the tests do not use. Call it before the simulator boots.
# A new iOS 27 simulator starts hundreds of processes, which a hosted runner cannot handle.
# Usage: disable-simulator-services.sh <simulator UDID>

set -euo pipefail

# System services the tests do not use
UNUSED_SIMULATOR_SERVICES=(
  # wallpapers and widgets
  com.apple.PosterBoard com.apple.chronod
  # push and background app services
  com.apple.apsd com.apple.amsengagementd com.apple.email.maild com.apple.newsd
  com.apple.calaccessd com.apple.remindd com.apple.homed
  # Siri, suggestions and Spotlight
  com.apple.assistantd com.apple.siriactionsd com.apple.linkd com.apple.suggestd
  com.apple.intelligenceplatformd com.apple.intelligenceflowd com.apple.searchd
  # Health and Fitness
  com.apple.healthd com.apple.healthappd com.apple.fitcore com.apple.nanotimekitcompaniond
  # Photos
  com.apple.assetsd com.apple.photoanalysisd com.apple.mediaanalysisd
)

# The simulator reads the disabled services from this undocumented file when it boots.
STORE="/private/var/tmp/com.apple.CoreSimulator.SimDevice.$1/disabled.plist"
mkdir -p "$(dirname "$STORE")"
[ -f "$STORE" ] || plutil -create xml1 "$STORE"
for service in "${UNUSED_SIMULATOR_SERVICES[@]}"; do
  /usr/libexec/PlistBuddy -c "Delete :$service" "$STORE" >/dev/null 2>&1 || true
  /usr/libexec/PlistBuddy -c "Add :$service bool true" "$STORE"
done
