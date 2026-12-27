#!/usr/bin/env bash
# CI only: installs the APK on a fresh emulator, checks the home screen appears, then taps the Google sign-in button.
set -euo pipefail
trap 'echo "::error title=Test script stopped::line $LINENO: $BASH_COMMAND"' ERR
apk=$1
app=com.hridyamhospital.app
image="system-images;android-35;google_apis;x86_64"
out=emulator
mkdir -p "$out"

export ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"
PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"

# Let this user use hardware acceleration on GitHub's Linux machines.
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules >/dev/null
sudo udevadm control --reload-rules
sudo udevadm trigger --name-match=kvm

(yes || true) | sdkmanager --install platform-tools emulator "$image" >/dev/null
echo no | avdmanager create avd --force --name test --package "$image" --device pixel_6
emulator -avd test -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect >"$out/emulator.log" 2>&1 &
emulator_pid=$!
trap 'kill $emulator_pid 2>/dev/null || true' EXIT

timeout 300 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != "1" ]; do sleep 2; done'
adb shell input keyevent 82 || true
adb install -r "$apk"
adb logcat -c
adb shell am start -W -n "$app/.MainActivity"

found=
for _ in $(seq 1 30); do
  sleep 4
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || continue
  adb pull /sdcard/ui.xml "$out/ui.xml" >/dev/null 2>&1 || continue
  if grep -q "Book a visit" "$out/ui.xml"; then found=1; break; fi
done
sleep 3
adb exec-out screencap -p >"$out/home.png" || true
adb logcat -d >"$out/logcat.txt" || true

crash=$(grep -A12 -E "FATAL EXCEPTION|ReactNativeJS.*(Error|Invariant)" "$out/logcat.txt" | head -25 | cut -c1-240 | sed 's/%/%25/g' | awk '{printf "%s%%0A", $0}' || true)
if ! adb shell pidof "$app" >/dev/null; then
  echo "::error title=App crashed on launch::$crash"
  exit 1
fi
if [ -z "$found" ]; then
  seen=$(grep -oE '(text|content-desc)="[^"]+"' "$out/ui.xml" 2>/dev/null | head -25 | tr '\n' ' ' || true)
  echo "::error title=Home screen did not appear::On screen: $seen%0A$crash"
  exit 1
fi
seen=$(grep -oE '(text|content-desc)="[^"]+"' "$out/ui.xml" | sort -u | head -25 | tr '\n' ' ')
echo "::notice title=App opens on Android 15::$seen"
[ -z "$crash" ] || echo "::warning title=Errors in the log::$crash"

# Sign-in: the button must open Google's screen (or show a message) without crashing the app.
# The emulator has no Google account, so this can't complete a sign-in.
dump() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb pull /sdcard/ui.xml "$1" >/dev/null 2>&1; }
# Prints "x y" for the middle of the enabled element with this label; nothing if it isn't on screen.
middle_of() {
  python3 - "$1" "$2" <<'PY' || true
import re, sys
import xml.etree.ElementTree as ET
for n in ET.parse(sys.argv[1]).iter("node"):
    if n.get("content-desc") == sys.argv[2] and n.get("enabled") == "true":
        x1, y1, x2, y2 = map(int, re.findall(r"\d+", n.get("bounds")))
        print((x1 + x2) // 2, (y1 + y2) // 2)
        break
PY
}
adb logcat -c || true
signin=$(middle_of "$out/ui.xml" "Sign in")
if [ -z "$signin" ]; then echo "::error title=No Sign in button on the home screen::Looked for an enabled element labelled Sign in in ui.xml"; exit 1; fi
adb shell input tap $signin
tap=
for _ in $(seq 1 15); do
  sleep 3
  if dump "$out/login.xml"; then tap=$(middle_of "$out/login.xml" "Continue with Google"); fi
  if [ -n "$tap" ]; then break; fi
done
adb exec-out screencap -p >"$out/login.png" || true
if [ -z "$tap" ]; then
  echo "::error title=Google button missing or disabled::screen dump: $( [ -f "$out/login.xml" ] && grep -oE '(text|content-desc)="[^"]+"' "$out/login.xml" | head -25 | tr '\n' ' ' || echo 'uiautomator could not read the sign-in screen')"
  exit 1
fi
adb shell input tap $tap
sleep 15
dump "$out/google.xml" || true
adb exec-out screencap -p >"$out/google.png" || true
adb logcat -d >"$out/logcat-google.txt" || true
front=$(adb shell dumpsys activity activities | grep -m1 -E "ResumedActivity" | tr -d '\r' | xargs || true)
if grep -q "FATAL EXCEPTION" "$out/logcat-google.txt" && grep -A3 "FATAL EXCEPTION" "$out/logcat-google.txt" | grep -q "$app"; then
  echo "::error title=App crashed on Google sign-in::$(grep -A12 'FATAL EXCEPTION' "$out/logcat-google.txt" | head -20 | cut -c1-240 | awk '{printf "%s%%0A", $0}')"
  exit 1
fi
adb shell pidof "$app" >/dev/null || { echo "::error title=App closed on Google sign-in::front activity: ${front:-unknown}"; exit 1; }
echo "::notice title=Google button tapped, no crash::front: $front | on screen: $(grep -oE '(text|content-desc)="[^"]+"' "$out/google.xml" 2>/dev/null | sort -u | head -20 | tr '\n' ' ')"
