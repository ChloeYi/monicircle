const {
  withAppBuildGradle,
  withDangerousMod,
  withGradleProperties,
} = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

// Google Play requires at least 25% optimization, shrinking and obfuscation (R8) for
// uploads from February 2027. The Expo template leaves R8 off, and its default ProGuard
// file (proguard-android.txt) contains -dontoptimize, so both have to change.
const PROPERTIES = {
  'android.enableMinifyInReleaseBuilds': 'true',
  'android.enableShrinkResourcesInReleaseBuilds': 'true',
};

const MARKER = '# @generated monicircle withAndroidR8';

// Libraries that look a class up by name and call its no-argument constructor. Keep these
// narrow: package-wide keeps lower the obfuscation percentage that Play measures.
const RULES = `
${MARKER} begin
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class * extends androidx.work.InputMerger { <init>(); }
-keep class * implements com.google.firebase.components.ComponentRegistrar { <init>(); }
${MARKER} end
`;

module.exports = function withAndroidR8(config) {
  config = withGradleProperties(config, (cfg) => {
    for (const [key, value] of Object.entries(PROPERTIES)) {
      cfg.modResults = cfg.modResults.filter(
        (item) => !(item.type === 'property' && item.key === key)
      );
      cfg.modResults.push({ type: 'property', key, value });
    }
    return cfg;
  });

  config = withAppBuildGradle(config, (cfg) => {
    cfg.modResults.contents = cfg.modResults.contents.replace(
      /getDefaultProguardFile\((['"])proguard-android\.txt\1\)/g,
      'getDefaultProguardFile("proguard-android-optimize.txt")'
    );
    if (!cfg.modResults.contents.includes('proguard-android-optimize.txt')) {
      throw new Error('withAndroidR8: could not find the ProGuard file line in app/build.gradle');
    }
    return cfg;
  });

  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const file = path.join(cfg.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      if (!current.includes(MARKER)) {
        fs.writeFileSync(file, current + RULES);
      }
      return cfg;
    },
  ]);
};
