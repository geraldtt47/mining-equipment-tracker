# Mobile release pipeline

Script catalog and phase checklist for `apps/mobile`.

**Manuals:** [14 — Credentials](../../docs/manual/14-mobile-credentials-and-signing.md) · [15 — Release builds](../../docs/manual/15-mobile-release-builds.md) · [16 — CI/CD roadmap](../../docs/manual/16-mobile-cicd-roadmap.md) · [07 — Maestro](../../docs/manual/07-maestro-mobile-testing.md)

**Decisions:** [decisions.md](./decisions.md)

---

## Phase 1 (implemented)

| Step | Command | Notes |
|------|---------|-------|
| Env template | `cp apps/mobile/.env.example apps/mobile/.env.local` | API + signing passwords |
| Create keystore (once) | `bun run mobile:keystore:create` | Fails if exists; `--force` + slug `mobile` |
| Signed AAB (Play) | `bun run mobile:build:aab` | Prebuild + Gradle |
| Signed APK (beta) | `bun run mobile:build:apk` | Same keystore |
| Verify cert | `bun run mobile:verify:signature` | After AAB build |
| Release on device (test signing) | `bun run mobile:android:release:test` | Prebuild + install release variant |
| Release on device (prod signing) | `bun run mobile:android:release:prod` | Requires keystore + `.env.local` |
| Regenerate icons | `bun run mobile:icons` | From `packages/theme/brand/` |
| Maestro E2E | `bun run mobile:maestro` | Requires app on device/emulator |
| EAS handover | `eas credentials` in `apps/mobile` | Upload local keystore |

---

## Script index

### Repo root

| Script | Maps to |
|--------|---------|
| `mobile:dev` | Expo start |
| `mobile:keystore:create` | One-time keystore |
| `mobile:build:aab` | Play bundle |
| `mobile:build:apk` | Sideload APK |
| `mobile:verify:signature` | keytool on AAB |
| `mobile:prebuild` / `mobile:prebuild:clean` | Native regen |
| `mobile:maestro` | All flows |
| `mobile:icons` | Brand → assets |
| `mobile:android` / `mobile:ios` / `mobile:lint` | Dev tooling |
| `mobile:android:release:test` / `prod` / `standalone` | Device release install (`run-android-device.mjs`) |

### `apps/mobile`

| Script | Purpose |
|--------|---------|
| `keystore:create` | `scripts/create-android-keystore.mjs` |
| `android:release:test` / `prod` / `standalone` | `scripts/run-android-device.mjs` |
| `build:aab` / `build:apk` | `scripts/run-android-release.mjs` |
| `verify:signature` | `scripts/verify-release-signature.mjs` |

---

## Persistent vs generated

| Persistent (safe) | Generated (prebuild) |
|-------------------|----------------------|
| `credentials/*.keystore` | `android/` |
| `.env.local` | `ios/` |
| `plugins/withAndroidReleaseSigning.js` | |
| `app.config.js` | |

---

## Phase 2 (documented only)

See [16 — CI/CD roadmap](../../docs/manual/16-mobile-cicd-roadmap.md):

- GitHub Actions PR + release workflows
- Fastlane supply / deliver
- OTA publish (self-hosted or EAS Update)
- Screenshot automation
- iOS TestFlight / App Store

---

## Portable pack (copy to new projects)

1. `docs/manual/07`, `14`, `15`, `16`
2. `plans/mobile/`
3. `apps/mobile/plugins/withAndroidReleaseSigning.js`
4. `apps/mobile/scripts/create-android-keystore.mjs`, `run-android-device.mjs`, `run-android-release.mjs`, `verify-release-signature.mjs`, `load-mobile-env.mjs`
5. `apps/mobile/credentials.example.json` + `.env.example` Android block
6. `apps/mobile/eas.json` template
7. `apps/mobile/maestro/` starter flows
8. Root `mobile:*` aliases + `scripts/generate-mobile-icons.mjs`
9. Rename keystore/alias/bundle ID per product; update `--force` slug in `create-android-keystore.mjs`
