#!/usr/bin/env bash
# CI only: installs the APK on a fresh emulator, opens it and checks the home screen appears.
set -euo pipefail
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
