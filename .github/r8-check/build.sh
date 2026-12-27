set -euo pipefail
cd "$GITHUB_WORKSPACE/$APPDIR"
if [ "$KIND" = flutter ]; then
  git clone -q --depth 1 -b 3.47.9 https://github.com/flutter/flutter.git "$HOME/flutter"
  export PATH="$HOME/flutter/bin:$PATH"
  flutter --version
  if [ "$PKG" = com.chloe.survival_bag ] && [ ! -f android/app/google-services.json ]; then
    cat > android/app/google-services.json <<J
{"project_info":{"project_number":"1","project_id":"test-build-only"},"client":[{"client_info":{"mobilesdk_app_id":"1:1:android:1","android_client_info":{"package_name":"$PKG"}},"oauth_client":[],"api_key":[{"current_key":"test-build-only"}],"services":{"appinvite_service":{"other_platform_oauth_client":[]}}}],"configuration_version":"1"}
J
  fi
  flutter pub get 2>&1 | tail -5
  flutter build appbundle --release 2>&1 | tail -60
  flutter build apk --release --target-platform android-x64 2>&1 | tail -20
  cp build/app/outputs/bundle/release/app-release.aab /tmp/app.aab
  cp build/app/outputs/flutter-apk/app-release.apk /tmp/app.apk
  M=$(find build/app/outputs/mapping -name mapping.txt | head -1)
else
  npm ci --no-audit --no-fund 2>&1 | tail -5
  CI=1 EXPO_NO_GIT_STATUS=1 npx expo prebuild --platform android --no-install 2>&1 | tail -20
  grep -n "inify\|hrink" android/gradle.properties
  cd android
  NODE_ENV=production ./gradlew :app:bundleRelease :app:assembleRelease -PreactNativeArchitectures=x86_64 2>&1 | tail -80
  cp app/build/outputs/bundle/release/app-release.aab /tmp/app.aab
  cp app/build/outputs/apk/release/app-release.apk /tmp/app.apk
  M=$(find app/build/outputs/mapping -name mapping.txt | head -1)
fi
cp "$M" /tmp/mapping.txt
C="$(dirname "$M")/configuration.txt"; [ -f "$C" ] && cp "$C" /tmp/configuration.txt || true
pkill -f GradleDaemon || true
