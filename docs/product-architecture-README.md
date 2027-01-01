# Product Architecture

Canonical documentation for the **Domain-Driven Architecture (DDA)** startup template and enterprise extensions. Author here; publish into the template monorepo on release.

## Grill-me decisions (locked)

| # | Decision |
|---|----------|
| Q1 | Full DDA monorepo is the GitHub template; Shadcn lives in `packages/ui` |
| Q2 | Docs authored here; synced to template repo + `template-kit` on release |
| Q3 | Default billing: `@repo/payments` (`domain-payments`). Alternate: `auth-paystack` / `auth-stripe` per preset |
| Q4 | RozeBud dogfoods the template; public template = sanitized periodic export |

## Directory layout

```text
product-architecture/
├── README.md                 # This file
├── blueprints/
│   ├── DDA-STARTUP.md        # Default architecture (ship fast)
│   ├── DDA-ENTERPRISE.md      # Opt-in enterprise capabilities
│   └── CAPABILITIES.md       # Tier registry + preset flags
├── manual/                   # Operator manual (11 chapters)
├── templates/                # Per-project doc templates
├── stitch/                   # Stitch → implementation guidance
└── scripts/
    └── publish-to-template.ts
```

## Quick start

1. Read [manual/00-getting-started.md](./manual/00-getting-started.md) — includes **RozeBud today** commands
2. CLI matrix: [manual/03-scaffold-commands.md](./manual/03-scaffold-commands.md)
3. Auth & billing: [manual/04-auth-presets.md](./manual/04-auth-presets.md)
4. Theme / Storybook / Maestro / Observability: manuals 05–07, 09
5. Design: [manual/08-stitch-workflow.md](./manual/08-stitch-workflow.md) + [stitch/STITCH-TIPS.md](./stitch/STITCH-TIPS.md)
6. Status registry: [architecture/CAPABILITIES.md](./architecture/CAPABILITIES.md)

## Implemented in RozeBud (2026-07)

| Area | How to use |
|------|------------|
| Theme | `bun run theme:build` / `bun run theme:set -- nova` |
| Storybook | `bun run --filter=@repo/storybook dev` |
| Auth presets | `AUTH_PRESET=rozebud` + `createAuthFromPreset` |
| Audit | `import { audit } from "@repo/audit"` |
| Observability | `initObservability()` + `OBSERVABILITY_TRACES=otel` |
| Maestro | `maestro test apps/mobile/maestro/flows/` |
| Docs sync | From RozeBud: `bun run docs:publish` |

## Publish to template monorepo

From this directory:

```bash
bun run scripts/publish-to-template.ts --target ../rozebud-ai-coaching-agent-platform
```

From RozeBud root:

```bash
bun run docs:publish
```

Dry run:

```bash
bun run scripts/publish-to-template.ts --target ../rozebud-ai-coaching-agent-platform --dry-run
```

## Related repos

- **RozeBud** (reference product): dogfoods golden packages
- **GitHub template** (future): `dda-startup-template` — sanitized export from RozeBud
- **Prior art**: [nextjs-myproject-template](https://github.com/YOUR_GITHUB_ORG/nextjs-myproject-template)
