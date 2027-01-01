# Platform Assistant Playbook

Portable guide for building and operating a cost-aware, tool-backed platform assistant (reference architecture from the upstream DDA template; **not shipped in ConMon MVP**).

## Cost ladder (resolution tiers)

Answer questions in ascending cost order. Log `resolutionTier` on every event.

| Tier | Mechanism | Tokens | When |
|------|-----------|--------|------|
| `faq` | Curated `PlatformFaqEntry` keyword match | 0 | Exact/keyword hit in `lookupPlatformFaq` |
| `rag-cache` | In-memory RAG response cache | 0 | Repeat platform KB question within TTL |
| `llm` | Mastra agent + tools (+ optional `platformKbSearch`) | Estimated | No FAQ/cache hit |
| `blocked` | Rate limit / quota / disabled | 0 | `assertPlatformAssistantLimits` failure |

**RozeBud files:** `apps/web/lib/platform-assistant-faq.ts`, `apps/web/lib/platform-assistant-run.ts`, `apps/web/lib/platform-assistant-usage.ts`

## Knowledge layers

1. **Curated FAQ** — DB (`PlatformFaqEntry`), English in DB for Phase 1; FAQ i18n is Phase 2 (see [i18n-playbook.md](./i18n-playbook.md)).
2. **Navigation registry** — Structured destinations with i18n steps + markdown deep links (`apps/web/lib/platform-navigation.ts`).
3. **Live tools** — Permissioned Mastra tools (`apps/web/mastra/tools/platform-assistant-tools.ts`).
4. **Platform KB RAG** — Separate vector index (`platform_kb_embeddings`), tool `platformKbSearch`.

## Navigation registry

- **Registry:** `apps/web/lib/platform-navigation.ts`
- **Billing scope (complete):** overview, usage, history, cancel, contact sales, payment method, top-up, auto-recharge.
- **Helpers:** `resolvePlatformNavigationDestination(id, locale, role)`, `searchPlatformNavigation(query, locale, role)`.
- **Tool:** `getPlatformNavigationGuide` — returns `{ steps, href, deepLinkMarkdown }`.
- **UI single source of truth:** Billing page header actions and user menu Billing link read from registry + `assistant.navigation.*` i18n keys.

Extend by adding a `PlatformNavigationDestination` entry, en/af keys under `assistant.navigation.*`, and optional seed/FAQ references by `destinationId`.

## Tools matrix (USER highlights)

| Tool | Use for |
|------|---------|
| `lookupPlatformFaq` | General platform how-to |
| `getMySubscriptionStatus` | Plan **name**, status, renewal (not credits) |
| `getMyCreditSummary` | Balance, allowance, usage (not subscription tier) |
| `getPlatformNavigationGuide` | “Where do I…” dashboard navigation |
| `getPublicPlanPricing` | Public plan prices |
| `getPlatformContactInfo` | Support/sales emails |

Role gating: `resolvePlatformAssistantToolNames` in `platform-assistant-tools.ts`.

## Locale in assistant context

- Cookie: `NEXT_LOCALE` / `locale` (same as `apps/web/i18n/request.ts`).
- Effective locale: `cookie ∩ featureLocales.assistant ∩ admin assistant.locales` → fallback `en`.
- **Files:** `apps/web/lib/platform-assistant-locale.ts`, `packages/i18n/src/feature-locales.ts`, `PlatformSetting` key `assistant.locales`.

Pass `locale` on `PlatformAssistantRequestContext` for server-side navigation step resolution.

## Monitoring loop

1. **Log every request** — `logPlatformAssistantUsage` with `resolutionTier`, `faqId`, `navDestinationId`.
2. **Admin FAQ candidates** — `GET /api/admin/platform/assistant-faq-candidates` (top `llm` tier questions by frequency/tokens).
3. **Promote to FAQ** — Admin FAQ CRUD; update seed fixtures with destination ids instead of route jargon.
4. **Tune limits** — Platform Assistant settings tab (hourly/daily/monthly + locale allowlist).

**Phase 3 (not implemented):** thumbs up/down feedback — see [plans/platform-assistant/phase-3-feedback.md](../plans/platform-assistant/phase-3-feedback.md).

## Mastra Studio vs in-app analytics

| Surface | Purpose |
|---------|---------|
| **Mastra Studio** (`bun run mastra` in `apps/web`) | Agent/tool debugging, prompt iteration |
| **In-app admin** | Production usage snapshots, FAQ candidates, limit simulator |
| **`PlatformAssistantUsageEvent`** | Audit trail, cost estimation, tier attribution |

## RozeBud file map

| Concern | Path |
|---------|------|
| Agent | `apps/web/mastra/agents/platform-assistant-agent.ts` |
| Tools | `apps/web/mastra/tools/platform-assistant-tools.ts` |
| API (mobile stream) | `apps/web/app/api/platform-assistant/route.ts` |
| CopilotKit | `apps/web/app/api/platform-assistant/copilotkit/route.ts` |
| Run orchestration | `apps/web/lib/platform-assistant-run.ts` |
| Navigation | `apps/web/lib/platform-navigation.ts` |
| Locale | `apps/web/lib/platform-assistant-locale.ts` |
| Usage / candidates | `apps/web/lib/platform-assistant-usage.ts` |
| Admin settings UI | `apps/web/components/app-components/settings/platform-assistant-settings-tab.tsx` |
| Seed FAQs/KB | `apps/web/scripts/seed/fixtures/platform-assistant.ts` |

## Manual test checklist

1. Run migration: `bun run --cwd packages/database db:migrate` (or project equivalent).
2. Ask assistant: “How do I cancel?” → navigation tool or FAQ; reply includes markdown link.
3. Ask: “What’s my credit balance?” → `getMyCreditSummary`, not subscription tool.
4. Ask: “What plan am I on?” → `planName` in response.
5. Admin → Platform settings → Assistant: toggle locales, view FAQ candidates after LLM usage accumulates.
