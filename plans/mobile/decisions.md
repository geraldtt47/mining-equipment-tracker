# Mobile — locked decisions

| # | Topic | Decision |
|---|--------|----------|
| 1 | API target | `EXPO_PUBLIC_API_URL` → product API (web monolith or `apps/api`) |
| 2 | Auth transport | **Bearer tokens** in SecureStore + `Origin: mobile://` — Better Auth `trustedOrigins` |
| 3 | Folder layout | Expo Router `app/` for routes; `lib/` at project root (no `src/`) |
| 4 | Styling | Uniwind + `@repo/theme` tokens (`global.css`); `@repo/ui-mobile` primitives |
| 5 | Local env | `apps/mobile/.env.local` for dev/staging overrides; never commit secrets — use `.env.example` as template |
| 6 | Android signing | Local keystore in `credentials/release.keystore` + config plugin; passwords in `.env.local` |
| 7 | Keystore alias | Generic `upload` alias in `credentials.example.json` — rename per product when forking |
| 8 | Keystore overwrite | `keystore:create` fails if exists; `--force` requires typing `mobile` |
| 9 | Release artifacts | Separate `build:aab` (Play) and `build:apk` (beta) |
| 10 | EAS handover | `eas.json` + manual upload of existing keystore via `eas credentials` — optional alternative to local Gradle |
| 11 | Config source | `app.config.js` (not `app.json`) — loads `.env.local` and registers signing plugin |
| 12 | Maestro testIDs | `login-brand`, `login-email`, `login-password`, `login-submit` — wire on auth screens in product forks |

## Rationale (auth)

The template documents Better Auth with Bearer tokens in SecureStore and `EXPO_PUBLIC_MOBILE_ORIGIN` for the `Origin` header. Native apps are not subject to browser CORS. See [mobile-native-builds.md](../../docs/deployment/mobile-native-builds.md).

Session-cookie mobile auth (Passport + `connect.sid`) is a valid pattern for split API forks — document separately if your product uses it; do not mix both transports in v1.
