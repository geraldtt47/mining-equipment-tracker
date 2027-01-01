# Mobile native builds and development

> **Canonical release path:** [Manual 14 — Credentials & signing](../manual/14-mobile-credentials-and-signing.md) · [Manual 15 — Release builds](../manual/15-mobile-release-builds.md) · [plans/mobile/release-pipeline.md](../../plans/mobile/release-pipeline.md)

## Goal

Develop the **ConMon mobile app** (`apps/mobile`) on a physical device, test against local/staging/production APIs, and understand native build outputs — with **ngrok**, LAN IP, and CI bake-in.

## Native build outputs

| Format | Platform | Use case |
|--------|----------|----------|
| Debug APK | Android | Dev testing |
| Release APK | Android | Sideload / internal |
| AAB | Android | Google Play (required) |
| IPA | iOS | TestFlight / App Store |

## Mobile dev with ngrok

### Definition — ngrok

Tunnel exposing `localhost:3000` as public HTTPS — physical phone reaches your laptop API from any network.

### When to use

| Setup | API target |
|-------|------------|
| iOS Simulator | `http://localhost:3000` (automatic) |
| Android Emulator | `http://10.0.2.2:3000` (automatic) |
| Physical device, same Wi‑Fi | LAN IP in `.env.local` |
| Physical device, any network | **ngrok** or staging URL |

### Step-by-step (physical device + ngrok)

1. Start API: `bun run api:dev`
2. Start tunnel: `ngrok http 3000`
3. Copy HTTPS URL (e.g. `https://abc123.ngrok-free.app`)
4. `apps/mobile/.env.local`:
   ```env
   EXPO_PUBLIC_API_URL=https://abc123.ngrok-free.app
   EXPO_PUBLIC_MOBILE_ORIGIN=mobile://
   ```
5. Restart Expo: `bun run mobile:dev`
6. Optional if auth oddities: set `BETTER_AUTH_URL` in `apps/api/.env` to same ngrok URL while tunnel active

### ngrok support in code

[`apps/mobile/lib/api.ts`](../apps/mobile/lib/api.ts) sends `ngrok-skip-browser-warning: true` to skip ngrok's interstitial page.

### ngrok gotcha

Free URLs change on restart — update `.env.local` each time. Paid static domain avoids this.

## API URL resolution

From [`apps/mobile/lib/env.ts`](../apps/mobile/lib/env.ts):

1. `EXPO_PUBLIC_API_URL` from `.env.local`
2. `extra.apiUrl` in `app.json` (EAS override)
3. Android emulator → `http://10.0.2.2:3000`
4. iOS simulator → `http://localhost:3000`

## Mobile auth

**Bearer tokens** in SecureStore — not browser cookies.

Every request sets:

```typescript
headers: { Origin: MOBILE_ORIGIN }  // default "mobile://"
```

Must match `trustedOrigins` in [`apps/api/src/lib/auth.ts`](../apps/api/src/lib/auth.ts).

**Important:** `EXPO_PUBLIC_API_URL` is where requests **go**; `Origin` is what Better Auth **checks**. The ngrok URL is not the Origin.

```mermaid
flowchart TB
  subgraph devChoices [Physical device API target]
    NgrokOpt["ngrok HTTPS"]
    LANOpt["LAN IP :3000"]
    StagingOpt["staging-app.mydomain.com"]
  end
  NgrokOpt --> EnvLocal["EXPO_PUBLIC_API_URL in .env.local"]
  LANOpt --> EnvLocal
  StagingOpt --> EnvLocal
  EnvLocal --> Expo[Expo Metro restart]
  Expo --> APIRequests["axios baseURL + Origin mobile://"]
```

## Local → staging → production

| Phase | API URL | How |
|-------|---------|-----|
| **Local dev** | ngrok / LAN / simulator defaults | `.env.local` + restart Expo |
| **Staging integration** | `https://staging-app.mydomain.com` | `.env.local` OR staging CI build |
| **Production users** | `https://app.mydomain.com` | Release APK/IPA from CI on `main` |

### Branches vs `.env.local`

| Controls | Does not control |
|----------|------------------|
| Server deploy when you merge to `staging`/`main` | Your phone's `.env.local` until you edit it |
| CI bake-in when building release binary | Expo dev server without rebuild |

## Build-time env (CI / release)

| Variable | Staging build | Production build |
|----------|---------------|------------------|
| `EXPO_PUBLIC_API_URL` | `https://staging-app.mydomain.com` | `https://app.mydomain.com` |
| `EXPO_PUBLIC_MOBILE_ORIGIN` | `mobile://` | `mobile://` |

**Why bake at build time?** Native binary defaults; changing API domain later needs new build (or OTA for JS-only — see [mobile CI roadmap](../manual/16-mobile-cicd-roadmap.md)).

## GitHub Actions Android (future)

```yaml
env:
  EXPO_PUBLIC_API_URL: https://staging-app.mydomain.com
  EXPO_PUBLIC_MOBILE_ORIGIN: mobile://
```

## Local scripts (`apps/mobile`)

| Script | Purpose |
|--------|---------|
| `prebuild` / `prebuild:android` / `prebuild:ios` | Generate native projects |
| `prebuild:clean` | Wipe and regenerate native projects |
| `android` / `ios` | `expo run:* --device` on a connected device |
| `keystore:create` | One-time release keystore |
| `build:aab` / `build:apk` | Signed Play bundle / sideload APK |
| `verify:signature` | `keytool -printcert` on the release AAB |

Root aliases: `mobile:keystore:create`, `mobile:build:aab`, `mobile:build:apk`, `mobile:verify:signature`. Catalog: [09-mobile-app-scaffold.md](../manual/09-mobile-app-scaffold.md) · [manual 15](../manual/15-mobile-release-builds.md).

## EAS on standby

[`apps/mobile/eas.json`](../../apps/mobile/eas.json) defines build profiles. Upload an existing local keystore via `eas credentials` — see [manual 14](../manual/14-mobile-credentials-and-signing.md#eas-credentials-client-handover-alternative). Local Gradle (`bun run mobile:build:aab`) remains the default for this template.

## iOS cost note

`macos-latest` ~10× Linux minutes — use `workflow_dispatch` for iOS initially.

## Hands-on

1. Dev on physical device with ngrok — sign in, list tickets.
2. Switch `.env.local` to staging URL — restart Expo — same app, different API.
3. Document your LAN IP for home Wi‑Fi testing without ngrok.

## What to do next

- [Branch promotion and hosts](../product/deployment.md)
- [Mobile CI roadmap](../manual/16-mobile-cicd-roadmap.md)
- [Release builds](../manual/15-mobile-release-builds.md)

## Checklist

- [ ] I can use ngrok on a physical device.
- [ ] I know Origin is `mobile://`, not the ngrok host.
- [ ] I can point dev app at staging without a new binary.
- [ ] I know production URL is baked in release builds.
