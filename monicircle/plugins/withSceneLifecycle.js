const {
  withDangerousMod,
  withInfoPlist,
  withAppDelegate,
  withXcodeProject,
} = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

// iOS 27 SDK 로 빌드한 앱이 UIScene 생명주기를 채택하지 않으면 UIKit 이 실행 시점에
// 앱을 죽인다(EXC_BREAKPOINT, __UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption).
// JS 가 돌기도 전에 죽기 때문에 로그에 아무 단서도 안 남는다. 이 검사는 기기의 iOS
// 버전이 아니라 빌드에 쓴 SDK 에 묶여 있어서, 구버전 Xcode 로 만든 빌드는 같은 iOS 27
// 기기에서 멀쩡히 돌아간다.
//
// Expo SDK 56 에는 scene delegate 가 없고(expo-build-properties 의 ios.enableSceneSupport
// 는 SDK 57+ 전용), 기본 AppDelegate 는 didFinishLaunching 에서 UIWindow 를 직접 만든다.
// 그래서 여기서 직접 채택한다:
//
//   1. SceneDelegate.swift 를 만들고 Xcode 타겟에 추가
//   2. AppDelegate 에서 창 생성/RN 시작을 걷어내고 SceneDelegate 로 옮김
//   3. Info.plist 에 UIApplicationSceneManifest 추가
//
// 주의: 매니페스트만 넣으면 크래시는 사라지지만 창을 아무도 안 만들어서 검은 화면이
// 된다. 세 가지가 전부 같이 들어가야 한다.
//
// 딥링크가 핵심 위험 지점이다. 매니페스트가 들어가는 순간 UIKit 은 AppDelegate 의
// application(_:open:options:) / application(_:continue:) 를 더 이상 호출하지 않고 scene
// 쪽 메서드를 호출한다. 구글·애플 로그인과 expo-auth-session 리디렉션이 전부 그 경로를
//쓰므로, SceneDelegate 에서 RCTLinkingManager 를 직접 부르지 않고 **AppDelegate 의
// 메서드로 되돌려 보낸다**. 그래야 Expo 모듈 구독자(구글 로그인 등)까지 같이 받는다.

const SCENE_DELEGATE_SWIFT = `import UIKit

// 이 파일은 plugins/withSceneLifecycle.js 가 생성한다. 직접 수정하지 말 것
// (prebuild 할 때마다 덮어쓰인다).
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene else { return }

    let window = UIWindow(windowScene: windowScene)
    self.window = window

    // React Native 와 expo-dev-client 는 scene 이전 시대 코드라 AppDelegate.window 가
    // 설정돼 있을 거라고 가정하는 곳이 있다. 같은 창을 양쪽에 물려 둔다.
    let appDelegate = UIApplication.shared.delegate as? AppDelegate
    appDelegate?.window = window
    appDelegate?.startReactNative(in: window)

    window.makeKeyAndVisible()

    // 앱이 꺼져 있는 상태에서 링크로 실행된 경우. scene 이 연결될 때 한 번에 들어온다.
    for context in connectionOptions.urlContexts {
      _ = appDelegate?.application(UIApplication.shared, open: context.url, options: [:])
    }
    for activity in connectionOptions.userActivities {
      _ = appDelegate?.application(
        UIApplication.shared,
        continue: activity,
        restorationHandler: { _ in }
      )
    }
  }

  // 앱이 떠 있는 상태에서 들어오는 링크(= OAuth 리디렉션이 돌아오는 경로).
  func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    let appDelegate = UIApplication.shared.delegate as? AppDelegate
    for context in URLContexts {
      _ = appDelegate?.application(UIApplication.shared, open: context.url, options: [:])
    }
  }

  // Universal Links.
  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    let appDelegate = UIApplication.shared.delegate as? AppDelegate
    _ = appDelegate?.application(
      UIApplication.shared,
      continue: userActivity,
      restorationHandler: { _ in }
    )
  }
}
`;

// AppDelegate 템플릿에서 걷어낼 블록 (Expo SDK 56 기준).
const WINDOW_BLOCK = `#if os(iOS) || os(tvOS)
    window = UIWindow(frame: UIScreen.main.bounds)
    factory.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: launchOptions)
#endif`;

const WINDOW_BLOCK_REPLACEMENT = `    // 창 생성과 React Native 시작은 SceneDelegate 로 옮겼다
    // (plugins/withSceneLifecycle.js 참고). launchOptions 는 거기서 쓰려고 들고 있는다.
    self.launchOptions = launchOptions`;

const FACTORY_PROPERTY = `  var reactNativeFactory: RCTReactNativeFactory?`;

const FACTORY_PROPERTY_REPLACEMENT = `  var reactNativeFactory: RCTReactNativeFactory?
  var launchOptions: [UIApplication.LaunchOptionsKey: Any]?

  // SceneDelegate 가 창을 만든 뒤 호출한다.
  func startReactNative(in window: UIWindow) {
    reactNativeFactory?.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: launchOptions)
  }`;

function withSceneDelegateFile(config) {
  return withDangerousMod(config, [
    'ios',
    (cfg) => {
      const filePath = path.join(
        cfg.modRequest.platformProjectRoot,
        cfg.modRequest.projectName,
        'SceneDelegate.swift'
      );
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, SCENE_DELEGATE_SWIFT);
      return cfg;
    },
  ]);
}

function withSceneDelegateInXcodeProject(config) {
  return withXcodeProject(config, (cfg) => {
    const project = cfg.modResults;
    const projectName = cfg.modRequest.projectName;
    const relativePath = `${projectName}/SceneDelegate.swift`;

    if (project.hasFile(relativePath)) {
      return cfg;
    }

    const groupKey = project.findPBXGroupKey({ name: projectName });
    if (!groupKey) {
      throw new Error(`withSceneLifecycle: Xcode 그룹 "${projectName}" 을 찾지 못했다`);
    }

    project.addSourceFile(
      relativePath,
      { target: project.getFirstTarget().uuid },
      groupKey
    );

    return cfg;
  });
}

function withSceneAppDelegate(config) {
  return withAppDelegate(config, (cfg) => {
    let contents = cfg.modResults.contents;

    if (contents.includes('func startReactNative(in window: UIWindow)')) {
      return cfg;
    }

    if (!contents.includes(WINDOW_BLOCK)) {
      throw new Error(
        'withSceneLifecycle: AppDelegate 의 창 생성 블록을 찾지 못했다 — Expo 템플릿이 ' +
          '바뀌었을 수 있다. 플러그인을 템플릿에 맞춰 고쳐야 한다.'
      );
    }
    if (!contents.includes(FACTORY_PROPERTY)) {
      throw new Error('withSceneLifecycle: AppDelegate 의 reactNativeFactory 선언을 찾지 못했다');
    }

    contents = contents.replace(WINDOW_BLOCK, WINDOW_BLOCK_REPLACEMENT);
    contents = contents.replace(FACTORY_PROPERTY, FACTORY_PROPERTY_REPLACEMENT);

    cfg.modResults.contents = contents;
    return cfg;
  });
}

function withSceneManifest(config) {
  return withInfoPlist(config, (cfg) => {
    cfg.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default Configuration',
            UISceneDelegateClassName: '$(PRODUCT_MODULE_NAME).SceneDelegate',
          },
        ],
      },
    };
    return cfg;
  });
}

module.exports = function withSceneLifecycle(config) {
  config = withSceneDelegateFile(config);
  config = withSceneDelegateInXcodeProject(config);
  config = withSceneAppDelegate(config);
  config = withSceneManifest(config);
  return config;
};
