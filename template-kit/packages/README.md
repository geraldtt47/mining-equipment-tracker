# Domain package scaffolds (TE-1 … TE-5)

Portable **package skeletons** extracted from RozeBud. Use when bootstrapping a new DDA monorepo (or as reference during `scaffold:product`).

| Scaffold | Source package | Phases |
|----------|----------------|--------|
| [projections/](./projections/) | `@repo/projections` | TE-1, TE-2 |
| [knowledge-base/](./knowledge-base/) | `@repo/knowledge-base` | TE-3, TE-4 |
| [document-extraction/](./document-extraction/) | `@repo/document-extraction` | TE-3 companion (convert before chunk) |
| [payments/](./payments/) | `@repo/payments/headless` | TE-5 |
| [auth/presets/](./auth/presets/) | `@repo/auth` preset registry | Auth presets |

## Copy from RozeBud vs scaffolds

| Approach | When |
|----------|------|
| **Copy live package** | You want production-hardened code (workers, tests, Prisma adapter). After `bun run template:install`, copy `packages/{projections,knowledge-base,payments}` from RozeBud into your fork and add workspace entries in root `package.json`. |
| **Use scaffolds** | You need the portable shape (exports, README, `package.template.json`) before pulling full source. Rename `package.template.json` → `package.json`, then flesh out `src/` from RozeBud or incrementally. |

RozeBud **live** implementations live under `packages/` at the monorepo root. This folder documents the portable shape for template forks — it is **not** installed by `template:install` by default (see [MANIFEST.json](../MANIFEST.json)).

### After copying a domain package

1. Add the workspace to root `package.json` (`"packages/*"` usually covers it).
2. Wire app adapters (`web-kb-repository`, `web-kb-ingest-deps`, `webPaymentNetworkAdapter`, projection network adapter).
3. Set env flags documented in each package README.
4. Run `bun install` and package tests (`bun test packages/<name>/src/__tests__`).

See [template-extraction-plan.md](../../template-extraction-plan.md) and [docs/template-kit.md](../../docs/template-kit.md).
