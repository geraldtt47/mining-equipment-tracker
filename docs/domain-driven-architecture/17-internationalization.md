# 17 — Internationalization (`@repo/i18n`)

## Definition

**Internationalization (i18n)** keeps user-facing copy out of components and in scoped JSON message files, shared across web, mobile, mail, and (via the web bundle) desktop shells.

## Simple analogy

One phrasebook per language, split by chapter (web vs mobile vs email). Apps only look up phrases by key—they do not author sentences inline.

## Template default

| Piece             | Location                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------ |
| Message files     | `packages/i18n/messages/{locale}/{web,mail,shared,mobile}.json`                                                    |
| Locales list      | `packages/i18n/src/locales.ts`                                                                                     |
| Deploy default    | `DEFAULT_LOCALE` / `NEXT_PUBLIC_DEFAULT_LOCALE` / `EXPO_PUBLIC_DEFAULT_LOCALE`                                     |
| Web resolution    | Cookie `NEXT_LOCALE` or `locale` → else deploy default ([`apps/web/i18n/request.ts`](../apps/web/i18n/request.ts)) |
| Mobile resolution | Device language if supported → else deploy default ([`apps/mobile/lib/i18n.ts`](../apps/mobile/lib/i18n.ts))       |
| Feature ceilings  | `packages/i18n/src/feature-locales.ts` + optional admin settings                                                   |

**Start i18n on day one:** new UI strings → JSON keys in `en` (and `af` when product ships both). Missing `af` keys fall back to English via `getMessagesForLocale`, but the [i18n playbook](../i18n-playbook.md) requires **en + af in the same PR** for new user-facing keys.

### ConMon (this checkout)

**Template `@repo/i18n` is not in the ConMon MVP** — there is no `packages/i18n` workspace. UI copy is authored in `apps/web` (and future `apps/mobile`) until a locale package is introduced. When adding i18n here, mirror the template layout and update [ARCHITECTURE.md](../../ARCHITECTURE.md) if a new platform package is added.

### Afrikaans-first deploy (template)

For markets like South African hospitality (Afrikaans-primary sites with English available):

```env
DEFAULT_LOCALE=af
NEXT_PUBLIC_DEFAULT_LOCALE=af
EXPO_PUBLIC_DEFAULT_LOCALE=af
```

First-time visitors without a locale cookie see Afrikaans; a language switcher sets `NEXT_LOCALE` on web. Mobile uses the device language when it is `en` or `af`; otherwise the deploy default applies.

### Desktop (Tauri)

No separate `desktop` scope: desktop shells reuse the **web** app or `@repo/ui` with the same tokens. Load `getMessagesForLocale(locale, "web")` or embed the Next/web bundle so cookies and defaults match web.

```mermaid
flowchart LR
  subgraph pkg ["packages/i18n"]
    JSON["messages/en|af/*.json"]
    CFG["i18nConfig + env default"]
  end
  subgraph apps
    WEB["apps/web next-intl"]
    MOB["apps/mobile translateMessage"]
    MAIL["@repo/mail templates"]
  end
  JSON --> WEB
  JSON --> MOB
  JSON --> MAIL
  CFG --> WEB
  CFG --> MOB
```

## Optional reference product

RozeBud ships `en` + `af`, platform assistant locale gating, and admin overrides—see [i18n-playbook.md](../i18n-playbook.md).

## Checklist

- [ ] No hardcoded user-facing strings in `apps/*` (use keys + resolver)
- [ ] New keys in `messages/en/<scope>.json` and mirrored in `af` (same PR)
- [ ] `DEFAULT_LOCALE` set per environment for market positioning
- [ ] New feature with partial translation: add `featureLocales.<name>` ceiling
- [ ] DB-backed content (FAQs, KB): plan locale columns or rows (Phase 2+)

## Related links

- [i18n-playbook.md](../i18n-playbook.md) — operator playbook
- [docs/manual/12-internationalization.md](../manual/12-internationalization.md) — procedures
- [packages/i18n/README.md](../packages/i18n/README.md) — package API
- [09-design-system-stitch.md](./09-design-system-stitch.md) — copy length / layout per locale
