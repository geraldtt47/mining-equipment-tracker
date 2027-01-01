# 14 — Mobile credentials and signing

Android release signing for `apps/mobile`. Keystore files live **outside** generated `android/` so `expo prebuild --clean` does not destroy them.

**Related:** [15 — Release builds](./15-mobile-release-builds.md) · [plans/mobile/release-pipeline.md](../../plans/mobile/release-pipeline.md)

---

## Layout

```text
apps/mobile/
├── credentials/                          # gitignored
│   └── release.keystore                  # created once
├── credentials.example.json              # committed — paths + alias only
├── .env.local                            # passwords (gitignored)
├── plugins/withAndroidReleaseSigning.js  # re-injects Gradle signing on prebuild
└── app.config.js                         # loads .env.local + registers plugin
```

---

## One-time setup

### 1. Copy env template

```bash
cp apps/mobile/.env.example apps/mobile/.env.local
```

Fill API URLs and signing passwords:

```bash
EXPO_PUBLIC_API_URL=https://app.example.com
EXPO_PUBLIC_MOBILE_ORIGIN=mobile://
ANDROID_KEYSTORE_PASSWORD=your-store-password
ANDROID_KEY_ALIAS=upload
ANDROID_KEY_PASSWORD=your-key-password
```

### 2. Create the keystore (once)

From repo root:

```bash
bun run mobile:keystore:create
```

Or from `apps/mobile`:

```bash
bun run keystore:create
```

`keytool` prompts for store and key passwords — use the same values you put in `.env.local`.

**If the keystore already exists:** the script exits with an error. To overwrite (breaks Play updates for the same signing key):

```bash
bun run keystore:create -- --force
```

You must type `mobile` to confirm.

### 3. Back up off-repo

Store a copy of:

- `credentials/release.keystore`
- Store password, key password, alias

Losing the keystore means you **cannot** publish updates to the same Play Store listing.

---

## Device release testing

Install the Android **release** buildType on a connected device (distinct from `mobile:build:aab` / `mobile:build:apk`, which produce store artifacts):

| Command (repo root) | Signing | Production credentials |
|---------------------|---------|------------------------|
| `bun run mobile:android:release:test` | Debug keystore | Not required |
| `bun run mobile:android:release:prod` | Upload keystore | Required in `.env.local` |
| `bun run mobile:android:standalone` | Same as prod | Same as prod |

Implemented by [`scripts/run-android-device.mjs`](../../apps/mobile/scripts/run-android-device.mjs) with `ANDROID_RELEASE_SIGNING_MODE`. The config plugin applies **test** (debug signing on release) or **prod** (upload keystore) during prebuild. Uninstall the app before switching between test and prod release installs when signatures differ.

---

## How signing survives prebuild

[`plugins/withAndroidReleaseSigning.js`](../../apps/mobile/plugins/withAndroidReleaseSigning.js) runs during `expo prebuild` and selects signing from `ANDROID_RELEASE_SIGNING_MODE` (`test` | `prod`, default `prod`):

- **prod:** writes `MYAPP_UPLOAD_*` to `android/gradle.properties`, injects `signingConfigs.release`, release buildType uses upload keystore
- **test:** omits upload properties; release buildType uses debug signing (device QA only)

Store artifact scripts (`run-android-release.mjs`) always force **prod** mode.

Keystore path is relative to `android/app/`: `../credentials/release.keystore`.

---

## EAS credentials (client handover alternative)

Local Gradle builds are the default. Clients can use **EAS Build** with the same keystore without regenerating it.

### Prerequisites

- [EAS CLI](https://docs.expo.dev/build/setup/): `npm i -g eas-cli`
- Expo account with access to the project
- Local keystore already created (above)

### Upload existing keystore to EAS

```bash
cd apps/mobile
eas login
eas credentials
```

Choose **Android** → **production** (or the profile in [`eas.json`](../../apps/mobile/eas.json)) → **Set up a new keystore** → **Upload an existing keystore**.

Provide:

| Field | Value |
|-------|--------|
| Keystore file | `credentials/release.keystore` |
| Keystore password | from `.env.local` |
| Key alias | `upload` |
| Key password | from `.env.local` |

EAS stores credentials encrypted. Future `eas build --platform android --profile production` uses them — no local Gradle required.

### Build profiles ([`eas.json`](../../apps/mobile/eas.json))

| Profile | Use |
|---------|-----|
| `development` | Dev client, internal |
| `preview` | Internal APK |
| `production` | Play Store AAB |

Set `EXPO_PUBLIC_API_URL` per profile in the [EAS environment](https://docs.expo.dev/eas/environment-variables/) dashboard or in `eas.json` `env` blocks.

### When to use which path

| Scenario | Path |
|----------|------|
| Local / CI on your machine | `bun run mobile:build:aab` |
| Client continues on EAS | Upload keystore once → `eas build` |
| Handover package | Keystore backup + `.env.local` template + this doc |

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `Release keystore missing` | Run `bun run mobile:keystore:create` |
| `ANDROID_KEYSTORE_PASSWORD is not set` | Fill `apps/mobile/.env.local` |
| Release build unsigned | Re-run prebuild; check plugin warning at config load |
| Wrong cert on Play upload | Run `bun run mobile:verify:signature` and compare SHA-1 in Play Console |

---

## Portable checklist (other projects)

1. Copy `credentials.example.json`, `plugins/withAndroidReleaseSigning.js`, scripts under `apps/mobile/scripts/`
2. Convert `app.json` → `app.config.js` with plugin + `.env.local` loader
3. Gitignore `credentials/` and `*.jks`
4. Document slug used for `--force` confirmation in `create-android-keystore.mjs`
