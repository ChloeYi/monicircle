const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

// Upstream bug (expo/expo #50279, #50311, #54187 — fixed on the 57/58 lines, never
// backported to 56.x; 56.0.14 is the last 56 release and still ships it).
//
// The "[CP-User] Build ExpoModulesJSI xcframework" pod script phase runs a nested
// `xcodebuild -quiet` for the ExpoModulesJSI Swift package. Under Xcode 27, `-quiet`
// reports every SwiftCompile task that emitted only warnings as
//
//   error: the following command failed with exit code 0 but produced no further output
//
// The nested build still exits 0 and writes a valid xcframework, but the outer phase
// sees the word "error:" and fails the whole archive ("** ARCHIVE FAILED **",
// exit status 65). Dropping `-quiet` makes the nested build print normally and the
// false positive disappears. Nothing about the produced binary changes.
//
// Safe to leave in place: once expo-modules-jsi ships a version without `-quiet`,
// this no longer matches anything and quietly does nothing.
const QUIET_FLAG = /^[ \t]*-quiet[ \t]*\\\n/m;

module.exports = function withJsiXcframeworkQuietFix(config) {
  return withDangerousMod(config, [
    'ios',
    (cfg) => {
      const { projectRoot } = cfg.modRequest;

      let scriptPath;
      try {
        const packageJson = require.resolve('expo-modules-jsi/package.json', {
          paths: [projectRoot],
        });
        scriptPath = path.join(
          path.dirname(packageJson),
          'apple',
          'scripts',
          'build-xcframework.sh'
        );
      } catch {
        // expo-modules-jsi not installed — nothing to patch.
        return cfg;
      }

      if (!fs.existsSync(scriptPath)) {
        return cfg;
      }

      const contents = fs.readFileSync(scriptPath, 'utf8');
      const patched = contents.replace(QUIET_FLAG, '');

      if (patched !== contents) {
        fs.writeFileSync(scriptPath, patched);
        console.log(
          'withJsiXcframeworkQuietFix: dropped -quiet from expo-modules-jsi build-xcframework.sh'
        );
      }

      return cfg;
    },
  ]);
};
