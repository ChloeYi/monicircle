set -u
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules >/dev/null
sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm; sleep 2; sudo chmod 666 /dev/kvm; ls -l /dev/kvm
IMG="system-images;android-34;google_apis;x86_64"
sdkmanager "platform-tools" "emulator" "$IMG" </dev/null 2>&1 | grep -v '=====\|^\[' | tail -5
echo no | avdmanager create avd -n t -k "$IMG" -d pixel_5 --force 2>&1 | tail -3; avdmanager list avd -c
nohup emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 3072 >/tmp/emu.log 2>&1 &
sleep 5; pgrep -f "avd t" >/dev/null || { cat /tmp/emu.log; exit 1; }
timeout 180 adb wait-for-device || { tail -30 /tmp/emu.log; exit 1; }
for i in $(seq 1 75); do [ "$(timeout 10 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 4; done
sleep 20
"$BT/apksigner" verify --print-certs /tmp/apkcache/app.apk 2>/dev/null | grep -m1 DN
timeout 200 adb install -r -g /tmp/apkcache/app.apk || { tail -20 /tmp/emu.log; exit 1; }
ok=1
for n in 1 2; do
  adb logcat -c; adb shell am force-stop $PKG
  adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  sleep 45
  pid=$(adb shell pidof $PKG | tr -d '\r')
  adb logcat -d -v brief > /tmp/log.txt
  echo "R8CHECK launch$n pid=${pid:-none} top=$(adb shell dumpsys activity activities | grep -m1 topResumedActivity | tr -d '\r')"
  if [ -z "$pid" ] || grep -q "FATAL EXCEPTION" /tmp/log.txt; then ok=0; fi
  grep -A25 "FATAL EXCEPTION\|Fatal signal" /tmp/log.txt | head -60
  if [ -n "$pid" ]; then
    grep "( *$pid)" /tmp/log.txt | grep -iE "NoSuchMethod|ClassNotFound|NoClassDef|NoSuchField|MissingPlugin|WorkDatabase|Unhandled|ReactNativeJS|^E/(flutter|Ads|AndroidRuntime)|^I/Ads" | cut -c1-300 | head -40
    timeout 40 adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml | grep -oE '(text|content-desc)="[^"]+"' | cut -c1-120 | head -25
  fi
done
[ $ok = 1 ] && echo "R8CHECK launch_result=ok" || { echo "R8CHECK launch_result=crash"; exit 1; }
