# {{PROJECT_NAME}} — project summary

> **Purpose:** One-page orientation for humans and agents. Architecture patterns live in [domain-driven-architecture/README.md](../../../docs/domain-driven-architecture/README.md); phased delivery in [project-implementation-plan.md](./project-implementation-plan.md).

## What this product is

{{PROJECT_DESCRIPTION}}

## Monorepo at a glance

| Field | Value |
|-------|--------|
| **Preset** | `{{PRESET_NAME}}` |
| **Topology** | `{{TOPOLOGY}}` |
| **Database** | `{{DATABASE_PROVIDER}}` |
| **Product package** | `@{{PRODUCT_PACKAGE}}` |

### Enabled apps

{{ENABLED_APPS_LIST}}

### Backend shape

{{BACKEND_SHAPE}}

## Where to read next

| Need | Document |
|------|----------|
| Agent commands & workspaces | [AGENTS.md](../../AGENTS.md) |
| Preset / env orientation | [CONTEXT.md](../../CONTEXT.md) |
| MVP boundaries | [project-scope.md](./project-scope.md) |
| Stack diagram | [project-tech-stack.md](./project-tech-stack.md) |
| Happy-path flows (web / mobile / desktop) | [project-user-flows.md](./project-user-flows.md) |
| Phased checklist | [project-implementation-plan.md](./project-implementation-plan.md) |
| Feature epics | [plans/README.md](../../plans/README.md) |
| DDA architecture | [domain-driven-architecture/README.md](../../../docs/domain-driven-architecture/README.md) |

## Surfaces

| Surface | Path | Notes |
|---------|------|--------|
| Web product | `apps/dashboard` or `apps/web` | Primary authenticated UI |
| API | `apps/api` | When `DATABASE_PROVIDER=postgres` and split topology |
| Mobile | `apps/mobile` | Expo; see `project-user-flows.md` § Mobile |
| Desktop | `apps/desktop` | Tauri; reuses web UI + `web` i18n scope |
| Marketing | `apps/marketing` | Optional Payload / public site |

Fill this table for your fork after first scaffold.
