# 15 — Maintaining this documentation

## Definition

The **modular hub** (`docs/domain-driven-architecture/`) is the maintenance surface for architecture updates. The monolith (`docs/architecture/domain-driven-architecture-full.md`) remains the full printable archive until sections are fully extracted.

## Update workflow

When architecture changes:

0. **ConMon tier / domain boundaries** — update [ARCHITECTURE.md](../../ARCHITECTURE.md) first, then [20-conmon-reference-layout.md](./20-conmon-reference-layout.md)
1. **Edit the modular file first** — e.g. pgvector policy → [06-postgres-multi-database.md](./06-postgres-multi-database.md)
2. **Sync the monolith section** — same facts, avoid drift; add "see hub" link if the hub is canonical
3. **Update CAPABILITIES** — if tier, status, or preset flags change → [docs/architecture/CAPABILITIES.md](../architecture/CAPABILITIES.md)
4. **Update operator manual** — if procedure changed → [docs/manual/](../manual/)
5. **Update deployment lessons** — if Docker/Dokploy/CI procedure changed → [docs/deployment/](../deployment/)
6. **Update feature plans** — if rollout phases change → [plans/](../../plans/)
7. **Update Cursor rule** — [`.cursor/rules/dda-architecture.mdc`](../../.cursor/rules/dda-architecture.mdc) hub link + golden rules
8. **Run `bun run sync:ai-docs`** — after `AGENTS.md` edits
9. **Optional `bun run docs:publish`** — sync to external product-architecture repo

## Division of labor

| Content type                          | Canonical location                                                                                        |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| ConMon dependency tiers & domains     | [ARCHITECTURE.md](../../ARCHITECTURE.md)                                                                  |
| What / why / glossary                 | `docs/domain-driven-architecture/*`                                                                       |
| How-to procedures                     | `docs/manual/*`                                                                                           |
| DevOps / deploy curriculum            | `docs/deployment/*`                                                                                       |
| Design contracts                      | `docs/DESIGN.md`, `stitch/*`, `docs/stitch/*`                                                             |
| i18n copy & locales                   | [17-internationalization.md](./17-internationalization.md), [i18n-playbook.md](../i18n-playbook.md)       |
| Quality gate (Husky)                  | [07-development-quality-gate.md](./07-development-quality-gate.md) + `.cursor/rules/eslint-precommit.mdc` |
| Phased implementation                 | `plans/*`                                                                                                 |
| Capability registry                   | `docs/architecture/CAPABILITIES.md`                                                                       |
| Long-form anatomy (not yet extracted) | `docs/architecture/domain-driven-architecture-full.md`                                                    |

## Pedagogical template

New modules should follow:

**Definition** → **Simple analogy** → **Template default** → **Optional reference product** → **Diagram** → **Checklist** → **Related links**

## Verification grep

Before merging doc PRs:

```bash
# No stale marketing pgvector denial without superseded note
rg "marketing DB does not need pgvector" --glob "*.md"

# Storybook documented in hub topology
rg "storybook" domain-driven-architecture/

# No packages/drizzle
rg "packages/drizzle" --glob "*.md"

# Quality gate documented in hub
rg "husky|lint-staged" domain-driven-architecture/

# Deployment curriculum linked (after P6)
rg "docs/deployment" domain-driven-architecture/

# Stitch paths resolve
rg "stitch/" --glob "*.md" docs/manual/

# i18n hub + env default documented
rg "DEFAULT_LOCALE|17-internationalization" domain-driven-architecture/ docs/i18n-playbook.md

# Hub links resolve from docs/domain-driven-architecture/ (no ../docs/ prefix)
rg '\.\./docs/' docs/domain-driven-architecture
```

## Related

- [README.md](./README.md)
- [template-kit/README.md](../template-kit/README.md)
