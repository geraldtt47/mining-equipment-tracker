# 07 — Maestro Mobile Testing

## What Maestro is

[Maestro](https://maestro.mobile.dev/) is a mobile UI testing framework using YAML flows. It runs on simulators, emulators, or real devices — ideal for **user journeys**, not component catalogs.

**Layering:** API contracts → `bun:test` (`apps/api/test/`). Mobile UI units → Jest + `jest-expo` ([mobile-unit-testing.md](../testing/mobile-unit-testing.md)). User journeys → Maestro (this doc). Web E2E → Playwright.

## Maestro vs Storybook Native

| Tool | Purpose |
|------|---------|
| **Storybook Native** | Component states, theme, isolated UI |
| **Maestro** | End-to-end flows (login → pay → feature) |

Use both. They complement Chromatic (web visual) and Playwright (web E2E).

## Installation

You have Maestro Desktop installed. CLI optional:

```bash
# macOS / Linux
curl -Ls "https://get.maestro.mobile.dev" | bash

# Verify
maestro --version
```

Windows: use Maestro Desktop or WSL for CLI.

## Project layout (RozeBud scaffold)

```text
apps/mobile/
├── maestro/
│   ├── config.yaml           # appId, default env
│   └── flows/
│       ├── smoke.yaml        # app launches
│       └── login.yaml        # auth screen smoke
└── app.config.js             # Expo app id for Maestro
```

Add product journeys as new YAML under `flows/` (signup, billing, core feature, …).

Wire `testID` props on auth screens for the starter flows: `login-brand`, `login-email`, `login-password`, `login-submit`. See [plans/mobile/decisions.md](../../plans/mobile/decisions.md).

## config.yaml example

```yaml
# apps/mobile/maestro/config.yaml
appId: com.yourcompany.myapp
env:
  AUTH_EMAIL: test@example.com
  AUTH_PASSWORD: TestPassword123!
```

Get `appId` from `app.config.js` → `expo.android.package` / `ios.bundleIdentifier`.

## Example flow: login

```yaml
# apps/mobile/maestro/flows/login.yaml
appId: com.yourcompany.myapp
---
- launchApp
- tapOn: "Sign in"
- tapOn:
    id: "email-input"
- inputText: "${AUTH_EMAIL}"
- tapOn:
    id: "password-input"
- inputText: "${AUTH_PASSWORD}"
- tapOn: "Continue"
- assertVisible: "Home"
```

### Best practices for testability

- Add `testID` props on interactive elements in `@repo/ui-mobile`
- Use stable text labels from i18n keys
- Seed test user in dev/staging DB

## Running flows

```bash
# Start Metro / Expo dev client
bun run mobile:dev

# Run all flows (repo root)
bun run mobile:maestro

# Run single flow
maestro test apps/mobile/maestro/flows/login.yaml

# With env file
maestro test -e AUTH_EMAIL=user@test.com apps/mobile/maestro/flows/login.yaml
```

Maestro Desktop: open flow file → select device → Run.

## CI integration (optional — not default PR gate)

PR CI runs **Jest** for `@repo/mobile` only (see `.github/workflows/ci.yml` → `unit-tests`). Maestro stays **local**, **pre-release**, or a **separate** workflow when emulator CI is available.

Reference snippet (non-default):

```yaml
# .github/workflows/mobile-e2e.yml (optional)
- name: Maestro tests
  run: |
    bun run build --filter=mobile
    maestro test apps/mobile/maestro/flows/smoke.yaml
```

Requires macOS runner for iOS simulator or Android emulator service.

## Recommended MVP flows

| Flow | Asserts |
|------|---------|
| `smoke.yaml` | App launches |
| `login.yaml` | Auth works |
| `signup.yaml` | Registration |
| `billing.yaml` | Paywall / plan screen visible |
| `<core-feature>.yaml` | One happy path for your product |

## Staging requirements

- Dedicated test accounts (never production)
- `EXPO_PUBLIC_API_URL` pointing to staging
- Mock payments in test mode (Paystack test keys)

## Debugging

```bash
maestro studio          # Interactive recorder
maestro test --debug flows/login.yaml
```

Screenshots on failure appear in Maestro output directory.

## When NOT to use Maestro

- Pixel-perfect component comparison → Storybook Native + snapshots
- Web/desktop → Playwright
- API-only tests → `bun:test`

## Related

- [Mobile unit testing (Jest)](../testing/mobile-unit-testing.md)
- [14 — Credentials & signing](./14-mobile-credentials-and-signing.md) — run Maestro on release candidates before Play upload
