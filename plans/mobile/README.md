# Mobile app (`apps/mobile`)

Template companion app — Expo SDK 57, Expo Router, Uniwind, TanStack Query, `@repo/ui-mobile`.

**Locked decisions:** [decisions.md](./decisions.md)

## Environment

| Variable | Purpose |
|----------|---------|
| `EXPO_PUBLIC_API_URL` | Base URL for all API calls |
| `EXPO_PUBLIC_MOBILE_ORIGIN` | Origin header for Better Auth (`mobile://`) |

Template: [apps/mobile/.env.example](../../apps/mobile/.env.example)  
Local overrides: copy to `apps/mobile/.env.local` (gitignored). Restart Expo after edits.

| Environment | `EXPO_PUBLIC_API_URL` |
|-------------|------------------------|
| Production | `https://app.example.com` |
| Local (simulator) | `http://localhost:3000` |
| Local (Android emulator, unset) | Defaults to `http://10.0.2.2:3000` in code when implemented |
| Local (physical device) | `http://<LAN-IP>:3000` or ngrok URL |

Release builds (EAS/APK/AAB) bake `EXPO_PUBLIC_API_URL` at build time — set it in CI for store builds.

## Architecture

```text
apps/mobile/
├── app/           # Expo Router screens
├── lib/           # api, query provider, env helpers
├── assets/        # icons, splash
└── maestro/       # E2E flows
```

- **HTTP:** axios + TanStack Query (extend with `@repo/api` when API package is added)
- **UI:** `@repo/ui-mobile` primitives + Uniwind
- **Theme:** `@repo/theme` → `tokens-mobile.json`

## Release and signing

**Pipeline index:** [release-pipeline.md](./release-pipeline.md)

| Step | Command |
|------|---------|
| Create keystore (once) | `bun run mobile:keystore:create` |
| Signed AAB (Play) | `bun run mobile:build:aab` |
| Signed APK (beta) | `bun run mobile:build:apk` |
| Verify signature | `bun run mobile:verify:signature` |
| Maestro E2E | `bun run mobile:maestro` |
| Regenerate icons | `bun run mobile:icons` |

Manuals: [14 — Credentials](../../docs/manual/14-mobile-credentials-and-signing.md) · [15 — Release builds](../../docs/manual/15-mobile-release-builds.md) · [16 — CI/CD roadmap](../../docs/manual/16-mobile-cicd-roadmap.md) · [07 — Maestro](../../docs/manual/07-maestro-mobile-testing.md)

Signing env in `.env.local`: `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Keystore: `credentials/` (gitignored).

## Dev commands

```bash
bun run mobile:dev
bun run mobile:android
bun run mobile:ios
bun run mobile:prebuild
cd apps/mobile && bun run lint
cd apps/mobile && bun run typecheck
```

## Related docs

- [docs/deployment/mobile-native-builds.md](../../docs/deployment/mobile-native-builds.md) — ngrok, dev devices
- [README.md](../../README.md) — mobile in Git workflow
- [docs/manual/09-mobile-app-scaffold.md](../../docs/manual/09-mobile-app-scaffold.md) — package wiring and scripts
