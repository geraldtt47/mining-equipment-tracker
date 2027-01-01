# 11 — Testing pyramid

## Definition

DDA testing stacks **unit** (Bun), **web component** (Vitest + Testing Library), **web E2E** (Playwright), **mobile component** (Jest + `jest-expo` + RTL), and **mobile flows** (Maestro). Database isolation for E2E uses a dedicated logical Postgres database.

## Pyramid

```mermaid
flowchart TB
  E2E[Playwright E2E\nfew critical journeys]
  Component[Vitest web component]
  MobileJest[Jest mobile component]
  Unit[Bun unit\npackages pure logic]
  Maestro[Maestro mobile\nsmoke flows]
  Unit --> Component
  Unit --> MobileJest
  Component --> E2E
  MobileJest --> Maestro
```

## Layers

| Layer              | Runner             | Scope                               | Rules                                        |
| ------------------ | ------------------ | ----------------------------------- | -------------------------------------------- |
| Unit               | `bun test`         | `packages/*`, `apps/api/test/`      | Fast, mock Prisma/auth                       |
| Component (web)    | Vitest             | React DOM (`apps/web`)              | Mock data ports, MSW                         |
| Component (mobile) | Jest + `jest-expo` | `apps/mobile`, `@repo/ui-mobile`    | Mock `expo-router`, QueryClient              |
| E2E (web)          | Playwright         | Auth, hierarchy, inspection, export | Isolated `conmon_test` DB                    |
| E2E (mobile)       | Maestro            | `apps/mobile/maestro/flows/`        | Device/emulator; `testID` from mobile DESIGN |

Cursor rules: `.cursor/rules/testing-unit.mdc`, `testing-component.mdc`, `testing-e2e.mdc`, `testing-mobile.mdc`.

### Every deployable `apps/*` workspace

| Workspace                                       | Required tests                           | Runner                              |
| ----------------------------------------------- | ---------------------------------------- | ----------------------------------- |
| `apps/web`                                      | Component + critical Playwright journeys | Vitest; `e2e/`                      |
| `apps/api`                                      | Route/handler coverage                   | `bun test`                          |
| `apps/mobile`                                   | Screen/component + Maestro smoke         | Jest; Maestro (local / pre-release) |
| `apps/storybook`, `apps/storybook-native`       | None (catalog)                           | Optional Storybook interactions     |
| Future `apps/marketing`, `dashboard`, `desktop` | Same as web when DOM; Jest if Expo       | Vitest or Jest + Playwright/Maestro |

Feature work: write tests in the **same task** as the feature ([project-implementation-plan.md](../product/project-implementation-plan.md)).

## E2E database isolation

E2E runs against `conmon_test` on the same pgvector Docker instance as dev — never `conmon_db`.

| Database      | Purpose               |
| ------------- | --------------------- |
| `conmon_db`   | Local dev (`bun dev`) |
| `conmon_test` | Playwright E2E        |

Default host port **5434** → container `5432`. Full runbook: [docs/testing/e2e-test-database.md](../testing/e2e-test-database.md). Multi-DB policy: [06-postgres-multi-database.md](./06-postgres-multi-database.md).

## ConMon topology (split)

Tier and package layout: [ARCHITECTURE.md](../../ARCHITECTURE.md) §5.

| Test type          | Tool               | Location                                              |
| ------------------ | ------------------ | ----------------------------------------------------- |
| Unit / API         | `bun:test`         | `packages/domains/*/src/__tests__/`, `apps/api/test/` |
| Component (web)    | Vitest + RTL + MSW | `apps/web/src/**/*.test.tsx`                          |
| Component (mobile) | Jest + RTL         | `apps/mobile/**/*.test.tsx`                           |
| E2E (web)          | Playwright         | `e2e/tests/` (from `template-kit/e2e/`)               |
| E2E (mobile)       | Maestro            | `apps/mobile/maestro/flows/`                          |

Web: Vite `:5173` + Express API `:3000`. Not Next.js App Router.

## Checklist

- [ ] E2E uses `apps/web/.env.test` with `conmon_test` `DATABASE_URL`
- [ ] Run `bun run e2e:db:setup` after schema migrations
- [ ] Critical journeys covered: login + role redirect, hierarchy CRUD, inspection submit, export
- [ ] Unit/component tests default-on per feature task
- [ ] Maestro flows use stable `testID`s documented in mobile DESIGN
- [ ] No E2E against production or shared dev DB (`conmon_db`)

## Related

- [docs/testing/e2e-test-database.md](../testing/e2e-test-database.md)
- [project-implementation-plan.md § Automated testing strategy](../product/project-implementation-plan.md)
- [docs/manual/07-maestro-mobile-testing.md](../manual/07-maestro-mobile-testing.md)
- [docs/testing/mobile-unit-testing.md](../testing/mobile-unit-testing.md)
- [template-kit/e2e/](../template-kit/e2e/)
