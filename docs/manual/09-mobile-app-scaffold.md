# 09 — Mobile app scaffold

## When to use

- **Template default:** minimal [`apps/mobile`](../../apps/mobile) (`@repo/mobile`) proves Expo Router + Uniwind + `@repo/ui-mobile`.
- **Full product:** `bun run template:install -- --apps dashboard,api,mobile` copies rules and docs; extend the minimal shell or replace it.

## Prerequisites

```bash
bun install
bun run theme:build
```

## Package wiring

| Package | Role |
|---------|------|
| `@repo/theme` | `dist/vars.css` (web), `dist/tokens-mobile.json`, `dist/theme-mobile.css` (Uniwind) |
| `@repo/ui-mobile` | Primitives + Stitch export target |
| `@repo/mobile` | Expo Router app (thin screens) |

## Create / extend `apps/mobile`

1. **Expo Router** — `app/_layout.tsx` imports `./global.css`, mounts `SafeAreaProvider` and `QueryClientProvider` (`lib/query-provider.tsx`).
2. **Safe area** — wrap each screen in `SafeAreaView` (except native splash and intentional full-bleed backgrounds). Root layout provides `SafeAreaProvider`; screens own safe-area insets.
3. **Bottom sheets** — when the app uses sheets, mount **`BottomSheetModalProvider`** from `@gorhom/bottom-sheet` inside the existing **`GestureHandlerRootView`** in `_layout.tsx`. Apps consume **`@repo/ui-mobile`** Sheet wrappers only (not raw `@gorhom/bottom-sheet` in `apps/mobile`). See `.cursor/rules/mobile-ui.mdc`.
4. **Metro** — `watchFolders` = monorepo root; `withUniwindConfig` outermost ([Uniwind monorepos](https://docs.uniwind.dev/monorepos)).
5. **Dependencies** — `@repo/ui-mobile` + TanStack Query / RHF / Zod; product headless hooks when added; never `@repo/ui` (DOM).
6. **Env** — `EXPO_PUBLIC_*` for API/auth URLs per product preset.

## Client UI rules

Scoped Cursor rules: `mobile-ui.mdc`, `mobile-forms.mdc`, `mobile-data-fetching.mdc`, `mobile-reacticx.mdc`. See also [11-loading-and-feedback-states.md](./11-loading-and-feedback-states.md).

## Scripts (`apps/mobile/package.json`)

How to run them:

```bash
bun run mobile:dev                          # root → Turbo → `dev` in apps/mobile
cd apps/mobile && bun run <script>          # any script below
bun run storybook-native:dev                # separate Expo app for @repo/ui-mobile
```

Two layers matter:

1. **JS / Metro** — TypeScript and React Native bundle. `start` / `dev` / `web` / `lint` / `typecheck` live here. Fast iteration; no native compile.
2. **Native projects** — `android/` and `ios/` folders produced by **prebuild**, then compiled by Gradle or Xcode. `android` / `ios` / `build:aab` / `build:apk` need this layer. Slower; required for custom native modules, release AABs, and physical-device installs that are not Expo Go.

```mermaid
flowchart LR
  appConfig["app.config.js + config plugins"]
  prebuild["expo prebuild"]
  native["android/ + ios/"]
  metro["expo start / Metro"]
  device["expo run:* --device"]
  aab["gradlew bundleRelease → AAB"]

  appConfig --> prebuild --> native
  metro -->|"JS hot reload"| device
  native -->|"compile + install"| device
  native --> aab
```

### Daily development

**`start` / `dev` — `expo start --dev-client`**

Starts Metro for the **development client** (not Expo Go). Does **not** compile native code. From the monorepo root, prefer `bun run mobile:dev` (Turbo filter on `@repo/mobile`). Restart after changing `EXPO_PUBLIC_*` env vars. If the bundle looks stale (old layout, missing routes), use `bun run mobile:dev:clear` to start Metro with cache cleared (`-c`).

**`web` — `expo start --web`**

Same Metro pipeline, but opens the Expo web target. Useful for quick layout checks; not a substitute for device/native testing (safe area, gestures, native modules differ).

**`android` — `expo run:android --device`**

Compiles the Android native project (running prebuild first if `android/` is missing), installs the debug app on a **USB-connected or networked physical device**, and starts Metro so JS still hot-reloads. This is **not** `expo start --android` (emulator / Expo Go launcher). Use when you need a real device, native modules, or a custom native binary. Requires Android SDK, a device with USB debugging (or wireless debugging), and usually a prior or implicit prebuild.

### Device release testing (Android)

Build and install the Android **release** variant on a connected device (not a Gradle AAB/APK artifact). From repo root:

| Command | Signing | Production credentials |
|---------|---------|------------------------|
| `bun run mobile:android:release:test` | Debug keystore on release buildType | Not required |
| `bun run mobile:android:release:prod` | Upload/release keystore | Required in `apps/mobile/.env.local` |
| `bun run mobile:android:standalone` | Alias for `mobile:android:release:prod` | Same as prod |

Each command runs Android prebuild with `ANDROID_RELEASE_SIGNING_MODE` (`test` or `prod`), then `expo run:android --device --variant release --no-bundler`. Use **test** to reproduce release-only behavior without store signing; use **prod** to match Play upload signing on device.

Same application ID for both modes — Android rejects over-the-air installs when certificates differ. **Uninstall** the existing app before switching between test and prod release installs (uninstall clears local app data).

From `apps/mobile`: `android:release:test`, `android:release:prod`, `android:standalone` (same behavior).

**`ios` — `expo run:ios --device`**

Same pattern for iOS: compile, install on a connected device, attach Metro. Requires macOS, Xcode, signing/team setup, and CocoaPods as needed. Simulators work with Expo CLI without `--device`; this script specifically targets a physical device.

**`lint` — `expo lint`**

Runs Expo’s ESLint integration for the mobile app (Expo Router / RN-aware defaults). Separate from root `bun run lint` / Turbo lint across the monorepo.

**`typecheck` — `tsc --noEmit`**

TypeScript check for `@repo/mobile` only. Root `bun run type-check` runs Turbo across workspaces.

### Generating native projects (prebuild)

Expo’s **Continuous Native** flow: `app.config.js` (and config plugins from dependencies) are the source of truth; `expo prebuild` materializes Gradle/Xcode projects. Commit or gitignore `android/` / `ios/` per team policy; either way, prebuild must stay in sync when you change app IDs, permissions, icons, or plugins. Broader context: [08-mobile-native-builds](../deployment/mobile-native-builds.md).

**`prebuild` — `expo prebuild`**

Generates (or updates) both `android/` and `ios/` from config. Idempotent for normal changes; does not wipe local native edits unless you use `--clean`.

**`prebuild:android` / `prebuild:ios`**

Same as above, one platform. Use when you only need Gradle or only need Xcode (faster, avoids needing the other toolchain).

**`prebuild:clean` — `expo prebuild --clean`**

Deletes existing native folders and regenerates from scratch. Use when native projects drift (manual edits, failed upgrades, plugin mismatches). **You lose local native-only changes** not reflected in config plugins.

### Local Android release (signed)

**Prerequisites:** [14 — Credentials and signing](./14-mobile-credentials-and-signing.md)

**`keystore:create` — one-time**

Creates `credentials/release.keystore` via `keytool`. Fails if keystore exists; use `--force` (type `mobile` to confirm) to overwrite.

**`build:aab` — Play Store bundle**

```text
validate keystore + .env.local passwords
→ expo prebuild --platform android
→ gradlew bundleRelease
→ AAB at android/app/build/outputs/bundle/release/app-release.aab
```

From repo root: `bun run mobile:build:aab`

**`build:apk` — sideload / internal QA**

Same as `build:aab` but runs `assembleRelease` → `android/app/build/outputs/apk/release/app-release.apk`.

From repo root: `bun run mobile:build:apk`

Signing is injected by [`plugins/withAndroidReleaseSigning.js`](../../apps/mobile/plugins/withAndroidReleaseSigning.js) during prebuild — survives `prebuild:clean`. Keystore passwords live in `apps/mobile/.env.local` (`ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`).

Bake `EXPO_PUBLIC_*` for the target environment before release builds. Upload path: [15 — Release builds](./15-mobile-release-builds.md) · [09-mobile-store-distribution](../manual/16-mobile-cicd-roadmap.md).

**`verify:signature`**

```text
keytool -printcert -jarfile android/app/build/outputs/bundle/release/app-release.aab
```

Use after `build:aab` to confirm which key signed the bundle. From repo root: `bun run mobile:verify:signature`.

### Optional reset

**`reset-project` — `node ./scripts/reset-project.js`**

Expo template helper (only if `scripts/reset-project.js` is present). Moves demo routes/assets aside and leaves a blank Router starter. **Destructive** — not part of normal product workflows; do not run against a productized app without a backup or clean git state.

## Storybook Native

[`apps/storybook-native`](../../apps/storybook-native) (`@repo/storybook-native`) loads stories from `packages/ui-mobile/src/**/*.stories.tsx`.

## Maestro

Starter flows in `apps/mobile/maestro/`. Add `testID` on primitives in `@repo/ui-mobile` — see [07-maestro-mobile-testing.md](./07-maestro-mobile-testing.md).

## Release pipeline

Full script index and phase checklist: [plans/mobile/release-pipeline.md](../../plans/mobile/release-pipeline.md).

## Cursor rules

Copy [`template-kit/cursor/rules/expo-mobile.mdc.template`](../../template-kit/cursor/rules/expo-mobile.mdc.template) → `.cursor/rules/expo-mobile.mdc` after `template:install`.
