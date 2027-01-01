# Mobile unit and component testing (Jest)

Expo apps use **[Jest + `jest-expo`](https://docs.expo.dev/develop/unit-testing/)** and [**React Native Testing Library**](https://callstack.github.io/react-native-testing-library/) — not Vitest/jsdom. Web component tests stay on Vitest in `apps/web`.

## Pyramid role

| Layer           | Tool       | Location                                                              |
| --------------- | ---------- | --------------------------------------------------------------------- |
| Shared logic    | `bun test` | `@repo/domain-*` + `@repo/shared`, `apps/api/test/`                   |
| Mobile UI       | Jest + RTL | `apps/mobile/**/*.test.tsx`, later `@repo/ui-mobile`                  |
| Mobile journeys | Maestro    | `apps/mobile/maestro/flows/` — local / pre-release, not default PR CI |

See [domain-driven-architecture/11-testing-pyramid.md](../domain-driven-architecture/11-testing-pyramid.md) and [07-maestro-mobile-testing.md](../manual/07-maestro-mobile-testing.md).

## Run tests

```bash
# From repo root (Turbo)
bun run test --filter=@repo/mobile

# From apps/mobile
cd apps/mobile && bun run test

# Watch locally
cd apps/mobile && bun run test:watch
```

CI: `.github/workflows/ci.yml` → `unit-tests` job includes `@repo/mobile`. Maestro is **not** gated on every PR.

## Configuration

- **Preset:** `jest-expo` in [apps/mobile/jest.config.js](../../apps/mobile/jest.config.js)
- **Bun monorepo:** `transformIgnorePatterns` includes `.bun` per Expo docs
- **Path aliases:** `@/`, `@repo/ui-mobile/*` mapped for tests
- **Setup:** [apps/mobile/jest.setup.ts](../../apps/mobile/jest.setup.ts) — mocks `expo-router` and font loading
- **Bun hoisting:** [apps/mobile/jest.config.js](../../apps/mobile/jest.config.js) maps `@babel/runtime`, transpiles `@rn-primitives`, and resolves root `node_modules`
- **RTL:** pin `@testing-library/react-native@13.x` until migrating to v14’s async `render` API

## What to test

- Screens and components with non-trivial logic (forms, loading/error, role gates)
- Stable `testID`s required for Maestro ([plans/mobile/decisions.md](../../plans/mobile/decisions.md))
- Prefer testing exported screen components under `apps/mobile/components/` when navigation is involved

## Mocking

- **Navigation:** `jest.mock("expo-router")` in setup or per file
- **Data:** mock `@tanstack/react-query` or pass a test `QueryClient` wrapper when adding `renderWithProviders`
- **Auth:** mock headless hooks from `@repo/domain-*/api (React Query) and @repo/shared/http` once mobile auth ships
- **API:** keep HTTP contract tests in `apps/api/test/` with `bun:test` — do not duplicate in Jest unless testing a thin client adapter

## Anti-patterns

- Do **not** use Vitest + jsdom for React Native screens
- Do **not** use Playwright for native mobile E2E (use Maestro)
- Do **not** require `test` scripts on Storybook catalog apps (`apps/storybook`, `apps/storybook-native`)

## Per-app coverage

Every **deployable** app under `apps/` should participate in the pyramid when introduced:

| App                                        | Unit/component              | E2E                   |
| ------------------------------------------ | --------------------------- | --------------------- |
| `web`                                      | Vitest                      | Playwright (`e2e/`)   |
| `api`                                      | `bun:test`                  | —                     |
| `mobile`                                   | Jest                        | Maestro               |
| Future `marketing`, `dashboard`, `desktop` | Vitest (DOM) or Jest (Expo) | Playwright or Maestro |

Write tests in the **same implementation task** as the feature ([project-implementation-plan.md](../product/project-implementation-plan.md)).
