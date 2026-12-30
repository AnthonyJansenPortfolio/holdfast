#!/bin/bash
# Installs the app on an iPhone simulator, starts it and reads the title screen from a picture. Used by .github/workflows/apps.yml.
ID=io.github.anthonyjansenportfolio.rivalisles
SIM=$(xcrun simctl list devices available | grep -E "iPhone [0-9]+ Pro \(" | tail -1 | grep -oE "[0-9A-F-]{36}")
xcrun simctl boot "$SIM"; xcrun simctl bootstatus "$SIM" -b || exit 1
xcrun simctl install "$SIM" build/Build/Products/Debug-iphonesimulator/App.app || exit 1
xcrun simctl launch "$SIM" $ID || exit 1
cat > /tmp/read.swift <<'S'
import Vision
import AppKit
let image = NSImage(contentsOfFile: CommandLine.arguments[1])!.cgImage(forProposedRect: nil, context: nil, hints: nil)!
// A simulator picture may be stored sideways, so read it every way up.
for way in [CGImagePropertyOrientation.up, .left, .right] {
  let ask = VNRecognizeTextRequest(); try! VNImageRequestHandler(cgImage: image, orientation: way).perform([ask])
  print((ask.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: " | "))
}
S
for i in $(seq 1 12); do
  sleep 8
  xcrun simctl io "$SIM" screenshot ios-start.png >/dev/null 2>&1
  TEXT=$(swift /tmp/read.swift ios-start.png); echo "$TEXT"
  if echo "$TEXT" | grep -qi "New game"; then echo "::notice::iOS: the title screen is showing"; exit 0; fi
done
echo "::error::iOS: no title screen"; exit 1
