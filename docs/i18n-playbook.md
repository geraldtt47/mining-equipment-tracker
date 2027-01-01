# i18n Playbook

Portable guide for scoped translations, deploy defaults, feature locale allowlists, and admin overrides (RozeBud reference).

**Hub module:** [domain-driven-architecture/17-internationalization.md](domain-driven-architecture/17-internationalization.md) · **Procedures:** [docs/manual/12-internationalization.md](./manual/12-internationalization.md)

## Why start on day one

Apps should not embed user-facing strings in components. Centralizing copy in `@repo/i18n` makes it cheap to ship **English + Afrikaans** (or more locales), align web/mobile/mail, and change **deploy default language** per market without refactors.

## Package layout

```
packages/i18n/
  messages/{en,af}/{web,mail,shared,mobile}.json
  src/locales.ts              — supportedLocales, Locale type
  src/resolve-default-locale.ts — env → defaultLocale
  src/config.ts               — i18nConfig (defaultLocale + locales)
  src/feature-locales.ts      — code-level locale ceilings per feature
  src/get-messages.ts         — getMessagesForLocale(locale, scope)
```

## Deploy default locale (env)

When the user has **no** locale preference (no web cookie; mobile device language not in `supportedLocales`), apps use `i18nConfig.defaultLocale`, resolved at build/load from:

| Env var                      | Typical use                      |
| ---------------------------- | -------------------------------- |
| `DEFAULT_LOCALE`             | Next.js server (`apps/web/.env`) |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | Next.js client                   |
| `EXPO_PUBLIC_DEFAULT_LOCALE` | Expo (`apps/mobile/.env`)        |

First matching **valid** locale wins; invalid values fall back to `en`.

**Afrikaans-first example** (ZA market, English still available via switcher):

```env
DEFAULT_LOCALE=af
NEXT_PUBLIC_DEFAULT_LOCALE=af
EXPO_PUBLIC_DEFAULT_LOCALE=af
```

**English-first template default:** leave `en` or omit vars (code defaults to `en`).

## Runtime resolution

| Surface        | Preference order                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Web**        | Cookie `NEXT_LOCALE` or `locale` → else `defaultLocale` ([`apps/web/i18n/request.ts`](../apps/web/i18n/request.ts))                  |
| **Web client** | Same cookies via [`web-locale-shared.ts`](../apps/web/lib/web-locale-shared.ts), `useWebMessages`                                    |
| **Mobile**     | `expo-localization` device language if in `locales` → else `defaultLocale` ([`apps/mobile/lib/i18n.ts`](../apps/mobile/lib/i18n.ts)) |
| **Desktop**    | Reuse **web** messages (`web` scope); no separate desktop JSON                                                                       |
| **Mail**       | Server picks locale when rendering `@repo/mail` templates (`mail` scope)                                                             |

`getMessagesForLocale` merges **shared** + scope and **falls back** to `defaultLocale` for missing keys in the target locale.

## Key namespaces

| Scope         | File                              | Example keys                               |
| ------------- | --------------------------------- | ------------------------------------------ |
| `web`         | `messages/en/web.json`            | `nav.billing`, `billing.pageTitle`         |
| `mobile`      | `messages/en/mobile.json`         | Tab titles, mobile-only screens            |
| `mail`        | `messages/en/mail.json`           | Email subjects and bodies                  |
| `shared`      | `messages/en/shared.json`         | Keys reused across scopes                  |
| Assistant nav | `assistant.navigation.*` in `web` | `assistant.navigation.billing.usage.title` |

### Adding copy (workflow)

1. Add keys to **`messages/en/<scope>.json`** (source of truth for structure).
2. Mirror keys in **`messages/af/<scope>.json`** in the **same PR** for user-facing UI.
3. Use key paths in code—never hardcode the English sentence in `apps/*`.

LLM system prompts and tool descriptions may stay English; see Platform Assistant table below.

## Feature locale allowlist (code ceiling)

Define maximum locales per feature in `packages/i18n/src/feature-locales.ts`:

```ts
export const featureLocales = {
  assistant: ["en"] as const, // add "af" when ready
}
```

Admin cannot enable locales outside this list.

## Admin override pattern

1. Store JSON array in `PlatformSetting` (e.g. `assistant.locales` → `["en"]`).
2. **Effective allowlist** = `intersectLocales(featureLocales.assistant, adminLocales)`.
3. **Resolution:** user cookie locale → if not in effective list → fallback `defaultLocale` (then `en` if needed).

**RozeBud:** `apps/web/lib/platform-assistant-locale.ts`, admin UI in `platform-assistant-settings-tab.tsx`, API `PUT /api/admin/platform/assistant-settings`.

Reusable for other features: add `featureLocales.<feature>`, setting key, resolver mirroring `resolvePlatformAssistantLocale`.

## Platform Assistant pattern

| Layer             | i18n?                   | Notes                                                            |
| ----------------- | ----------------------- | ---------------------------------------------------------------- |
| Navigation steps  | Yes (now)               | Registry `titleKey` / `stepKeys` → `resolveWebMessage`           |
| Tool descriptions | English                 | LLM instructions in agent file                                   |
| Curated FAQs      | English in DB (Phase 1) | **FAQ i18n Phase 2:** `PlatformFaqEntry.locale` or parallel rows |
| KB articles       | English in DB           | Translate in Phase 2+                                            |

Document destination ids in FAQ/KB seed text instead of raw route segments.

## New project checklist

1. Copy `packages/i18n` (or use full template kit).
2. Set deploy default in `.env` (`DEFAULT_LOCALE` / `NEXT_PUBLIC_DEFAULT_LOCALE` / `EXPO_PUBLIC_DEFAULT_LOCALE`).
3. Add locales in `src/locales.ts` and `messages/<locale>/` when expanding beyond `en` + `af`.
4. Wire `apps/web/i18n/request.ts` (or equivalent) to cookie + `getMessagesForLocale`.
5. Wire mobile `getMobileMessages` / `translateMessage`.
6. For each gated feature: add `featureLocales.<name>`, admin setting (optional), resolver helper.
7. Use `titleKey` on nav items; resolve in client with `useWebMessages` or next-intl when provider is mounted.
8. Ship **en + af** for every new user-facing key in the same PR.

## Related docs

- [platform-assistant-playbook.md](./platform-assistant-playbook.md) — navigation registry, tools, monitoring
- [plans/platform-assistant/phase-3-feedback.md](../plans/platform-assistant/phase-3-feedback.md) — feedback i18n considerations
