const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

// react-native 0.85 / Expo SDK 56 min supported iOS version.
const DEPLOYMENT_TARGET = '15.1';
const MARKER = '# @generated monicircle withPodDeploymentTarget';

// Xcode 27+ refuses to build ANY target whose IPHONEOS_DEPLOYMENT_TARGET is below 15.0
// ("the range of supported deployment target versions is 15.0 to 27.x"). Several pods still
// declare 9.0 ~ 13.4 in their podspec, and CocoaPods copies that onto the auto-generated
// resource bundle targets (PromisesSwift-Promises_Privacy, RNSVG-RNSVGFilters,
// RNCAsyncStorage-RNCAsyncStorage_resources, Google-Mobile-Ads-SDK-GoogleMobileAdsResources,
// ...). react_native_post_install only bumps the real pod targets, not those resource
// bundles, so the build fails locally on a modern Xcode even though EAS cloud (older Xcode)
// treats them as warnings. Bump every Pods target here.
const BLOCK = `
  ${MARKER} begin
  installer.pods_project.targets.each do |pod_target|
    pod_target.build_configurations.each do |pod_config|
      current = pod_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
      if current.to_s.match?(/\\A\\d+(\\.\\d+)*\\z/) && current.to_f < ${DEPLOYMENT_TARGET}
        pod_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '${DEPLOYMENT_TARGET}'
      end
    end
  end
  ${MARKER} end
`;

module.exports = function withPodDeploymentTarget(config) {
  return withDangerousMod(config, [
    'ios',
    (cfg) => {
      const podfilePath = path.join(cfg.modRequest.platformProjectRoot, 'Podfile');
      let contents = fs.readFileSync(podfilePath, 'utf8');

      if (contents.includes(MARKER)) {
        return cfg;
      }

      const anchor = 'post_install do |installer|';
      const index = contents.indexOf(anchor);
      if (index === -1) {
        throw new Error(
          `withPodDeploymentTarget: could not find "${anchor}" in ${podfilePath}`
        );
      }

      const insertAt = index + anchor.length;
      contents = contents.slice(0, insertAt) + '\n' + BLOCK + contents.slice(insertAt);
      fs.writeFileSync(podfilePath, contents);

      return cfg;
    },
  ]);
};
