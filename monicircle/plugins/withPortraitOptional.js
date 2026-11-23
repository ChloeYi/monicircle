const { withAndroidManifest } = require('expo/config-plugins');

// Expo adds <uses-feature android:name="android.hardware.screen.portrait" required="true">
// when orientation is "portrait". Play Console then marks the app as unavailable on
// tablets / desktop / XR. The app is portrait-only by design, but the feature should be
// optional so those devices can still install it.
const FEATURE = 'android.hardware.screen.portrait';

module.exports = function withPortraitOptional(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    manifest['uses-feature'] = manifest['uses-feature'] || [];
    const existing = manifest['uses-feature'].find(
      (f) => f.$ && f.$['android:name'] === FEATURE
    );
    if (existing) {
      existing.$['android:required'] = 'false';
    } else {
      manifest['uses-feature'].push({
        $: { 'android:name': FEATURE, 'android:required': 'false' },
      });
    }
    return cfg;
  });
};
