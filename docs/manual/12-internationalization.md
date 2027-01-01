# 12 — Internationalization

Procedures for adding copy, locales, and deploy defaults using `@repo/i18n`.

Hub context: [17-internationalization.md](../domain-driven-architecture/17-internationalization.md) · Playbook: [i18n-playbook.md](../i18n-playbook.md)

## Prerequisites

- `packages/i18n` present in the monorepo (template kit includes it)
- Web: `next-intl` wired via `apps/web/i18n/request.ts`
- Mobile: `apps/mobile/lib/i18n.ts`

## Set deploy default locale

| Variable | Where | Purpose |
|----------|--------|---------|
| `DEFAULT_LOCALE` | `apps/web/.env` (server) | SSR / API default |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | `apps/web/.env` | Client hooks when no cookie |
| `EXPO_PUBLIC_DEFAULT_LOCALE` | `apps/mobile/.env` | Mobile when device language unsupported |

Valid values must exist in `packages/i18n/src/locales.ts` (template: `en`, `af`). Example Afrikaans-first:

```env
DEFAULT_LOCALE=af
NEXT_PUBLIC_DEFAULT_LOCALE=af
EXPO_PUBLIC_DEFAULT_LOCALE=af
```

Restart dev servers after changing env vars.

## Add a new UI string

1. Choose scope: `web`, `mobile`, `mail`, or rely on `shared` for cross-surface keys.
2. Add the key to `packages/i18n/messages/en/<scope>.json` (dot paths in code, nested objects in JSON).
3. Add the same key structure to `packages/i18n/messages/af/<scope>.json` with Afrikaans copy (or English temporarily only if you accept fallback until translation lands—prefer same PR).
4. Resolve in UI:
   - **Web (next-intl):** `useTranslations()` where the provider is mounted.
   - **Web (partial surfaces):** `useWebMessages()` / `useWebMessage("nav.billing")`.
   - **Mobile:** `translateMessage(getMobileMessages(), "tabs.home.title")`.

## User override (web)

Set cookie `NEXT_LOCALE` or `locale` to `en` or `af`. Language switcher components should write this cookie and refresh or invalidate client message state.

## Roll out a locale per feature

1. Add locale to `featureLocales.<feature>` in `packages/i18n/src/feature-locales.ts`.
2. Optional: store admin allowlist in `PlatformSetting` and intersect with `intersectLocales()` (see playbook).
3. Resolve effective locale in a small helper (pattern: `apps/web/lib/platform-assistant-locale-resolve.ts`).

## Add a new language (e.g. `zu`)

1. Extend `supportedLocales` in `packages/i18n/src/locales.ts`.
2. Create `packages/i18n/messages/zu/{web,mail,shared,mobile}.json`.
3. Import files in `packages/i18n/src/get-messages.ts` and register in `messagesByLocale`.
4. Update language switcher labels and QA checklist.

## Verify

```bash
bun run type-check
# Grep for new keys used in code
rg "your.new.key" packages/i18n apps/web apps/mobile
```

## Related

- [11-loading-and-feedback-states.md](./11-loading-and-feedback-states.md) — pending/loading copy should use i18n keys
- [10-cross-platform-design.md](./10-cross-platform-design.md) — layout for longer translations
