#!/bin/bash
# Installs the debug app on a running emulator, starts it and looks for the title screen. Used by .github/workflows/apps.yml.
ID=io.github.anthonyjansenportfolio.rivalisles
adb install -r android/app/build/outputs/apk/debug/app-debug.apk || exit 1
adb logcat -c
adb shell am start -W -n $ID/.MainActivity || exit 1
found=0
for i in $(seq 1 20); do
  sleep 4
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
  if adb shell cat /sdcard/ui.xml | grep -q "New game"; then found=1; break; fi
done
adb exec-out screencap -p > android-start.png
adb logcat -d | grep -E "Capacitor/Console|FATAL EXCEPTION|AndroidRuntime" | tail -30
if adb logcat -d | grep -qE "FATAL EXCEPTION|E Capacitor/Console"; then echo "::error::The app reported an error"; exit 1; fi
if [ $found = 1 ]; then echo "::notice::Android: the title screen is showing"; else echo "::error::Android: no title screen"; exit 1; fi
