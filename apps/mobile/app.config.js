const { existsSync, readFileSync } = require("node:fs");
const { join } = require("node:path");

const withAndroidReleaseSigning = require("./plugins/withAndroidReleaseSigning");

const mobileRoot = __dirname;

function loadEnvLocal() {
  const envPath = join(mobileRoot, ".env.local");
  if (!existsSync(envPath)) {
    return;
  }

  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }
    const key = trimmed.slice(0, separatorIndex).trim();
    let value = trimmed.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnvLocal();

const credentialsExample = JSON.parse(
  readFileSync(join(mobileRoot, "credentials.example.json"), "utf8"),
);

const androidReleaseSigningMode =
  process.env.ANDROID_RELEASE_SIGNING_MODE ?? "prod";
const keystoreRelativePath = "../credentials/release.keystore";
const keystoreAbsolutePath = join(mobileRoot, credentialsExample.android.keystoreFile);

if (
  androidReleaseSigningMode === "prod" &&
  !existsSync(keystoreAbsolutePath)
) {
  console.warn(
    `[app.config.js] Release keystore not found at ${credentialsExample.android.keystoreFile}. Run: bun run keystore:create`,
  );
}

/** @type {import('expo/config').ExpoConfig} */
module.exports = {
  expo: {
    name: "Asset Conmon Tracker",
    slug: "asset-conmon-tracker",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    scheme: "asset-conmon-tracker",
    userInterfaceStyle: "automatic",
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.assetconmon.tracker",
    },
    android: {
      package: "com.assetconmon.tracker",
      adaptiveIcon: {
        backgroundColor: "#ffffff",
        foregroundImage: "./assets/android-icon-foreground.png",
        monochromeImage: "./assets/android-icon-monochrome.png",
      },
    },
    web: {
      bundler: "metro",
      favicon: "./assets/favicon.png",
    },
    plugins: [
      "expo-router",
      "expo-dev-client",
      [
        withAndroidReleaseSigning,
        {
          signingMode: androidReleaseSigningMode,
          keystoreRelativePath,
          keyAlias:
            process.env.ANDROID_KEY_ALIAS ?? credentialsExample.android.keyAlias,
          storePassword: process.env.ANDROID_KEYSTORE_PASSWORD ?? "",
          keyPassword:
            process.env.ANDROID_KEY_PASSWORD ??
            process.env.ANDROID_KEYSTORE_PASSWORD ??
            "",
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
    },
  },
};
