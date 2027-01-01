# 00 — Getting Started

## What this is

A **preset-driven monorepo template** for shipping SaaS products fast (Startup tier) with optional Enterprise capabilities enabled later—same codebase, no rewrite.

**RozeBud** dogfoods this architecture today. Canonical docs live in `C:\MonorepoProjects\product-architecture` and sync into the monorepo via `bun run docs:publish`.

## Core concepts

| Concept             | Meaning                                                                         |
| ------------------- | ------------------------------------------------------------------------------- |
| **apps/**           | Deployment targets (skins only). No business logic.                             |
| **packages/**       | Platform + domain modules with `./headless` hooks                               |
| **Preset**          | Auth/product flags — see `@repo/auth` presets (`AUTH_PRESET`)                   |
| **Provider switch** | Env flag picks implementation (payments, storage, logs, DB)                     |
| **Tier 0/1/2**      | Core → Growth → Enterprise ([CAPABILITIES.md](../architecture/CAPABILITIES.md)) |

## Toolchain

- **Runtime**: Bun
- **Monorepo**: Turborepo
- **Web UI**: Shadcn (RozeBud: `apps/web/components/ui`; template target: `@repo/ui`) + `@repo/theme`
- **Mobile UI**: Expo (`apps/mobile`) + `@repo/ui-mobile` (RNR + Uniwind) — see [09-mobile-app-scaffold.md](./09-mobile-app-scaffold.md)
- **Auth**: Better Auth via `@repo/auth` presets + plugin registry
- **Billing (default)**: `@repo/payments` (Paystack / PayFast / Yoco)
- **Observability**: `@repo/logs` + `@repo/observability` (OTel optional)
- **Design**: Stitch → packages → Storybook → apps

## Manual index

| Chapter                                        | Topic                                               |
| ---------------------------------------------- | --------------------------------------------------- |
| [01](./01-new-project-workflow.md)             | Idea → launch workflow                              |
| [docs/product/README.md](../product/README.md) | **New project / `template:install` start index**    |
| [02](./02-template-repository.md)              | GitHub template + sync                              |
| [03](./03-scaffold-commands.md)                | CLI command reference                               |
| [13](./13-package-json-scripts.md)             | Root `package.json` scripts + ESLint/Husky layout   |
| [04](./04-auth-presets.md)                     | Better Auth + billing tracks                        |
| [05](./05-theme-and-brand.md)                  | Themes, BRAND.md, design assets                     |
| [06](./06-storybook-chromatic.md)              | Web/desktop Storybook + Chromatic                   |
| [07](./07-maestro-mobile-testing.md)           | Maestro mobile E2E                                  |
| [14](./14-mobile-credentials-and-signing.md)   | Android keystore + signing                          |
| [15](./15-mobile-release-builds.md)            | Signed AAB/APK for Play                             |
| [16](./16-mobile-cicd-roadmap.md)              | Mobile CI/CD roadmap (future)                       |
| [08](./08-stitch-workflow.md)                  | Stitch → code pipeline                              |
| [09](./09-observability-vps.md)                | SigNoz, Langfuse, Sentry on VPS                     |
| [10](./10-cross-platform-design.md)            | Web / mobile / desktop synergy                      |
| [11](./11-loading-and-feedback-states.md)      | Loading, skeletons, pending UX                      |
| [12](./12-internationalization.md)             | i18n keys, locales, deploy default                  |
| [18](./18-web-guided-tours.md)                 | Dashboard guided tours (React Joyride, web/desktop) |
| [19](./19-multi-step-forms.md)                 | Multi-step forms (Formity + RHF, web/desktop)       |

## How to use the new tools in RozeBud (today)

```bash
# Install
bun install

# Theme — compile active preset (lyra | nova | luma)
bun run theme:build
bun run theme:set -- nova

# Storybook (web + desktop catalog)
bun run --filter=@repo/storybook dev          # http://localhost:6006
bun run --filter=@repo/storybook build        # → apps/storybook/storybook-static (gitignored)

# Auth preset (default: rozebud)
# AUTH_PRESET=rozebud|trampit.sa|trampit.west
# Optional peers for auth-paystack / auth-stripe: install when switching presets

# Audit (console store by default)
# import { audit } from "@repo/audit"

# Observability (OTel off unless configured)
# OBSERVABILITY_TRACES=otel
# OTEL_EXPORTER_OTLP_ENDPOINT=https://signoz.example.com:4318
# import { initObservability } from "@repo/observability"

# Maestro mobile flows
bun run mobile:maestro
# or: maestro test apps/mobile/maestro/flows/smoke.yaml

# Republish architecture docs from product-architecture
bun run docs:publish
```

See [03-scaffold-commands.md](./03-scaffold-commands.md) for the full command matrix (implemented vs target CLI).

## First-time setup (template clone)

```bash
git clone https://github.com/YOUR_GITHUB_ORG/dda-startup-template.git myapp
cd myapp
bun install
cp .env.example .env.local
# Edit secrets (BETTER_AUTH_SECRET, DATABASE_URL, etc.)
bun run dev
```

For RozeBud specifically: use `apps/web/.env` (see `apps/web/.env.example`) and `bun run web:dev`.

## Where to author docs

- **Platform docs**: `C:\MonorepoProjects\product-architecture` (canonical)
- **Published copies**: `docs/architecture/`, `docs/manual/`, `template-kit/templates/` in RozeBud
- **Product docs**: `docs/product/` (scope, stack, flows, phases) + `docs/DESIGN.md` in each product repo — see [docs/product/README.md](../product/README.md) for `template:install`
