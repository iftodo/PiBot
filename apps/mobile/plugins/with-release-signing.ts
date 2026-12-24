import { type ConfigPlugin, withAppBuildGradle } from "expo/config-plugins";

/**
 * Release builds must not be signed with the repository's debug key: it is public, so anyone
 * could publish an "update" that Android accepts for our applicationId. The keystore and its
 * passwords live outside the repo (deploy/android/), read at build time from
 * `xinfu-release.properties` or from GRADLE properties / environment.
 *
 * `expo prebuild` regenerates android/, so this is a config plugin rather than a hand edit.
 * Without the keystore the release build stays on the debug key and prints a warning — that keeps
 * `assembleDebug` and CI smoke builds working, but such an APK is never a release.
 */
const SIGNING_GRADLE = `
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
        release {
            // 口令来源优先级：gradle -P / GRADLE_USER_HOME/gradle.properties / 环境变量。
            // 见 deploy/android/gen-keystore.sh 生成的 xinfu-release.properties。
            def signProps = new Properties()
            def signFile = rootProject.file('xinfu-release.properties')
            if (signFile.exists()) signProps.load(new FileInputStream(signFile))
            def ksPath = project.findProperty('XINFU_STORE_FILE') ?: signProps.getProperty('storeFile') ?: System.getenv('XINFU_STORE_FILE')
            if (ksPath) {
                storeFile file(ksPath)
                storePassword(project.findProperty('XINFU_STORE_PASSWORD') ?: signProps.getProperty('storePassword') ?: System.getenv('XINFU_STORE_PASSWORD'))
                keyAlias(project.findProperty('XINFU_KEY_ALIAS') ?: signProps.getProperty('keyAlias') ?: System.getenv('XINFU_KEY_ALIAS') ?: 'xinfu')
                keyPassword(project.findProperty('XINFU_KEY_PASSWORD') ?: signProps.getProperty('keyPassword') ?: System.getenv('XINFU_KEY_PASSWORD'))
            }
        }
    }
`;

const USE_RELEASE_SIGNING = `
        release {
            def hasReleaseKey = signingConfigs.release.storeFile != null
            if (!hasReleaseKey) {
                logger.warn("心腹: 没有找到 xinfu-release.properties，release 仍用 debug 签名，这个 APK 不能当正式包发布")
            }
            signingConfig hasReleaseKey ? signingConfigs.release : signingConfigs.debug
`;

export const withReleaseSigning: ConfigPlugin = (config) =>
  withAppBuildGradle(config, (next) => {
    let gradle = next.modResults.contents;
    if (!gradle.includes("xinfu-release.properties")) {
      // 替换 prebuild 生成的 signingConfigs 块（只含 debug）。
      const signingBlock = /    signingConfigs \{\n        debug \{[\s\S]*?\n        \}\n    \}\n/;
      if (!signingBlock.test(gradle))
        throw new Error("with-release-signing: 找不到 signingConfigs 块，Expo 模板可能已变");
      gradle = gradle.replace(signingBlock, SIGNING_GRADLE);
    }
    // release buildType 原来无条件用 debug 签名。
    const releaseSigning =
      /        release \{\n            \/\/ Caution! In production[\s\S]*?signingConfig signingConfigs\.debug\n/;
    if (releaseSigning.test(gradle)) gradle = gradle.replace(releaseSigning, USE_RELEASE_SIGNING);
    else if (!gradle.includes("hasReleaseKey"))
      throw new Error(
        "with-release-signing: 找不到 release buildType 的 signingConfig，Expo 模板可能已变",
      );
    next.modResults.contents = gradle;
    return next;
  });
