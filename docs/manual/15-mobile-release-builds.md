# 15 — Mobile release builds (Android)

Signed **AAB** (Google Play) and **APK** (beta / sideload) for `@repo/mobile`.

**Prerequisites:** [14 — Credentials and signing](./14-mobile-credentials-and-signing.md)

---

## Commands

From repo root:

| Command | Output |
|---------|--------|
| `bun run mobile:build:aab` | Play Store bundle |
| `bun run mobile:build:apk` | Installable APK |
| `bun run mobile:verify:signature` | Print release cert from AAB |

From `apps/mobile`:

| Command | Same as |
|---------|---------|
| `bun run build:aab` | `mobile:build:aab` |
| `bun run build:apk` | `mobile:build:apk` |
| `bun run verify:signature` | `mobile:verify:signature` |

Each build script:

1. Validates keystore + `.env.local` passwords
2. Runs `expo prebuild --platform android`
3. Runs Gradle `bundleRelease` or `assembleRelease`

---

## Output paths

| Artifact | Path |
|----------|------|
| AAB | `apps/mobile/android/app/build/outputs/bundle/release/app-release.aab` |
| APK | `apps/mobile/android/app/build/outputs/apk/release/app-release.apk` |

Upload the **AAB** to [Google Play Console](https://play.google.com/console) → Production or Internal testing.

Use the **APK** for testers outside Play (enable “Install unknown apps”) or internal QA.

---

## Verify signature

After `build:aab`:

```bash
bun run mobile:verify:signature
```

Compare the certificate SHA-1 with Play Console → Setup → App signing (if using Play App Signing, upload key cert must match your upload keystore).

---

## Version bumps before release

Edit [`apps/mobile/app.config.js`](../../apps/mobile/app.config.js):

- `expo.version` — user-visible version (`versionName`)
- Add `expo.android.versionCode` (integer, must increase every Play upload)

Example:

```javascript
android: {
  package: "com.startup.template.mobile",
  versionCode: 2,
  // ...
},
```

---

## Regenerate app icons

From brand tokens:

```bash
bun run mobile:icons
```

Sources: [`scripts/generate-mobile-icons.mjs`](../../scripts/generate-mobile-icons.mjs) · [05 — Theme and brand](./05-theme-and-brand.md)

---

## Clean native folder

If native project is corrupted:

```bash
bun run mobile:prebuild:clean
```

Signing is re-applied on the next `build:aab` / `build:apk` because the config plugin runs on prebuild. The keystore in `credentials/` is untouched.

---

## Google Play upload checklist

- [ ] Keystore backed up
- [ ] `versionCode` incremented
- [ ] `EXPO_PUBLIC_API_URL` points to production in `.env.local` (baked at build time)
- [ ] `bun run mobile:build:aab` succeeds
- [ ] `bun run mobile:verify:signature` looks correct
- [ ] Upload AAB to Play Console
- [ ] Run Maestro smoke on release candidate ([07 — Maestro](./07-maestro-mobile-testing.md))

---

## EAS alternative

See [14 — EAS credentials](./14-mobile-credentials-and-signing.md#eas-credentials-client-handover-alternative):

```bash
cd apps/mobile
eas build --platform android --profile production
```

No local Gradle or Android SDK required on the build machine.
