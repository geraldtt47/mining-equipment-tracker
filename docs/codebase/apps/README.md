# Applications — codebase inventory index

Deployable and catalog **apps** under `apps/`. Tier rules: [ARCHITECTURE.md](../../../ARCHITECTURE.md). Product app map: [system-architecture.md](../../product/system-architecture.md).

| App | Workspace package | Role | Inventory |
| --- | ----------------- | ---- | --------- |
| **Web PWA** | `web` | Primary MVP — Vite, React Router, PowerSync | [web/CODEBASE_INVENTORY.md](./web/CODEBASE_INVENTORY.md) |
| **API** | `api` | Express REST, Better Auth, pg-boss, Mastra, MinIO | [api/CODEBASE_INVENTORY.md](./api/CODEBASE_INVENTORY.md) |
| **Mobile** | `@repo/mobile` | Expo / Expo Router (Phase 7+ scaffold) | [mobile/CODEBASE_INVENTORY.md](./mobile/CODEBASE_INVENTORY.md) |
| **Marketing** | `@repo/marketing` | Next.js landing (split deploy) | [marketing/CODEBASE_INVENTORY.md](./marketing/CODEBASE_INVENTORY.md) |
| **Storybook** | `@repo/storybook` | Web component catalog for `@repo/ui` | [storybook/CODEBASE_INVENTORY.md](./storybook/CODEBASE_INVENTORY.md) |
| **Storybook Native** | `@repo/storybook-native` | Native catalog for `@repo/ui-mobile` | [storybook-native/CODEBASE_INVENTORY.md](./storybook-native/CODEBASE_INVENTORY.md) |

**ConMon rule:** Only `apps/api` may use Prisma/`@repo/database`, pg-boss, and server-side object storage. Client apps use `@repo/domain-*/api` and `@repo/shared/http`.

_last verified: 2026-12-22_