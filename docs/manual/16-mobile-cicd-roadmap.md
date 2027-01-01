# 16 — Mobile CI/CD roadmap (future)

Phase 2 documentation — **not implemented in Phase 1**. Use this when automating store releases, OTA, and asset pipelines.

**Current manual path:** [14 — Signing](./14-mobile-credentials-and-signing.md) · [15 — Release builds](./15-mobile-release-builds.md)

---

## Target pipeline

```mermaid
flowchart LR
  subgraph ci [GitHub Actions]
    lint[Lint + typecheck]
    maestro[Maestro E2E]
    build[Build AAB/IPA]
    submit[Store submit]
  end

  subgraph delivery [Delivery]
    play[Google Play]
    appstore[App Store]
    ota[OTA server]
  end

  lint --> maestro --> build --> submit
  submit --> play
  submit --> appstore
  ota --> play
```

---

## Recommended stack

| Layer | Tool | Role |
|-------|------|------|
| CI orchestration | GitHub Actions | PR checks, release workflows |
| Native builds | Local Gradle + EAS Build (alt) | AAB / IPA |
| Store upload | Fastlane `supply` / `deliver` or EAS Submit | Play + App Store |
| OTA (JS-only) | Self-hosted [expo-open-ota](../manual/16-mobile-cicd-roadmap.md) or EAS Update | Skip store for JS changes |
| E2E | Maestro | [07 — Maestro](./07-maestro-mobile-testing.md) |
| Screenshots | Fastlane `screengrab` or Maestro + frame templates | Store listings |

---

## GitHub Actions (sketch)

### PR workflow

```yaml
# .github/workflows/mobile-pr.yml (future)
jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
      - run: bun install
      - run: bun run mobile:lint
      - run: cd apps/mobile && bun run typecheck
```

### Release workflow (manual dispatch)

```yaml
# .github/workflows/mobile-release-android.yml (future)
on:
  workflow_dispatch:
    inputs:
      profile:
        description: eas profile or local
        default: production
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - run: bun run mobile:build:aab
      # OR: eas build --platform android --profile production --non-interactive
  upload:
    needs: build
    steps:
      # fastlane supply --aab path/to/app-release.aab
      # OR: eas submit --platform android
```

Store signing secrets in GitHub Actions secrets — never in the repo:

- `ANDROID_KEYSTORE_BASE64` (optional CI pattern)
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_PASSWORD`
- Apple: `APP_STORE_CONNECT_API_KEY`, certificates via Match or EAS

---

## Fastlane (optional)

`apps/mobile/fastlane/` (future):

| Lane | Purpose |
|------|---------|
| `android beta` | Build APK + upload to internal track |
| `android release` | Upload AAB to production |
| `ios beta` | TestFlight |
| `screenshots` | Capture + frame for store listing |

Fastlane complements local scripts — reuse the same keystore path from `credentials/`.

---

## OTA updates

When a change is **JS-only** (no native module / SDK bump):

1. Publish bundle to self-hosted OTA (future — see roadmap above) or EAS Update
2. Apps check manifest on launch
3. Users restart to apply

When a change touches native code or `runtimeVersion`:

- New AAB/IPA through [15 — Release builds](./15-mobile-release-builds.md)

---

## Screenshot automation (future)

| Approach | Pros |
|----------|------|
| Fastlane `screengrab` | Mature, store-sized outputs |
| Maestro flows + device frames | Reuse E2E flows, consistent UI state |
| Manual + Figma templates | Full creative control |

Suggested flows to capture: login, dashboard, primary feature, settings.

---

## iOS (not in Phase 1)

Phase 1 implemented Android signing only. iOS roadmap:

1. Apple Developer account + bundle ID `com.startup.template.mobile` (or your product ID)
2. EAS credentials for distribution cert + provisioning profile
3. `eas build --platform ios --profile production`
4. Fastlane `deliver` or EAS Submit to App Store Connect

---

## Implementation phases

| Phase | Scope | Status |
|-------|--------|--------|
| 1 | Local keystore, Gradle AAB/APK, Maestro scaffold, EAS config | Done — see [release-pipeline.md](../../plans/mobile/release-pipeline.md) |
| 2 | GitHub Actions PR lint + Maestro on emulator | Planned |
| 3 | Automated Play upload (Fastlane or EAS Submit) | Planned |
| 4 | OTA publish workflow | Planned |
| 5 | iOS TestFlight + App Store | Planned |
| 6 | Screenshot generation in CI | Planned |

---

## Portable doc pack

Copy manuals 07, 14–16 + `plans/mobile/` when bootstrapping a new Expo app in the monorepo template.
