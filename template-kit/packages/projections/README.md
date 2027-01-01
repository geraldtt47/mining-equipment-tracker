# @repo/projections (template scaffold)

Portable **SaaS admin projection** domain for credit-based P&L modeling.

**Recommended:** copy the live `packages/projections/` tree from RozeBud after `template:install` — this scaffold documents the portable shape.

## Exports

| Subpath | Role |
|---------|------|
| `.` | Pure math — subscriber P&L, growth timeline, insights, recommendations |
| `./headless` | Zustand store, `ProjectionNetworkAdapter`, `useProjectionModel` hook |

## Layout

```
packages/projections/
  package.json          # exports: ".", "./headless"
  src/
    index.ts            # pure domain re-exports
    subscriber-projection.ts
    growth-timeline.ts
    insights.ts
    marketing-economics.ts
    recommendations.ts
    live-snapshot.ts
    report-model.ts
    headless/
      projection-store.ts
      projection-network-adapter.ts
      use-projection-model.ts
    __tests__/
```

## Split

- **Pure** (`src/*.ts`): no React, no database, no `server-only`.
- **Headless** (`src/headless/`): client orchestration; apps provide network adapters and skin UI.

Depends on `@repo/payments` for margin analysis and top-up catalog types.

## Headless contract

```ts
export interface ProjectionNetworkAdapter {
  fetchMarginAnalysis: (cogsBasis) => Promise<...>;
  fetchLiveSnapshot: () => Promise<...>;
}
```

RozeBud skins admin tabs in `apps/web/components/app-components/admin/*`; server snapshot/PDF helpers stay in the app.

See [template-extraction-plan.md](../../template-extraction-plan.md) TE-1 / TE-2.
