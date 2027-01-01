# AI instructions dual-tree sync

This repository maintains **two parallel trees** of AI guidance:

| Tool               | Entry points                                                | Scoped rules                                | Specialists                                                    | Prompts                       |
| ------------------ | ----------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------- | ----------------------------- |
| **Cursor**         | `AGENTS.md` (slim), `.cursor/rules/00-project-overview.mdc` | `.cursor/rules/*.mdc`                       | `.cursor/agents/*.md` (subagents), `.cursor/skills/*/SKILL.md` | `.cursor/commands/*.md`       |
| **GitHub Copilot** | `.github/copilot-instructions.md`                           | `.github/instructions/**/*.instructions.md` | `.github/agents/*.agent.md`                                    | `.github/prompts/*.prompt.md` |

**Cursor subagents vs skills:** Subagents (`.cursor/agents/`) are for delegation with a separate context window (`/security-reviewer`, parallel reviews). Skills are for attaching the same playbook in the parent chat. Copilot has no subagent equivalent — use `.github/agents/*.agent.md` only.

Vendor skills (Mastra, shadcn, Better Auth) live only in [`.agents/skills/`](../.agents/skills/) via [skills-lock.json](../skills-lock.json).

**Token budget:** keep [AGENTS.md](../AGENTS.md) slim; extended map in [docs/agents-reference.md](./agents-reference.md). See [docs/ai-rules-budget.md](./ai-rules-budget.md).

## Portable template kit (new product repos)

When spinning a **non-RozeBud** fork (Trampit, Jengr, client work), use [`template-kit/`](../template-kit/) instead of copying this repo’s `AGENTS.md` verbatim:

```bash
bun run template:install -- --target ../your-product --name "Your Product" --slug your-product --copy-blueprint
```

See [docs/template-kit.md](../docs/template-kit.md) for the full checklist (skills, agents, devops mirrors).

## File mapping

| Cursor                                                     | GitHub Copilot                                                                                                                  |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`                                                | `.github/copilot-instructions.md`                                                                                               |
| [docs/agents-reference.md](./agents-reference.md)          | (Cursor on-demand; not mirrored)                                                                                                |
| `.cursor/rules/00-project-overview.mdc`                    | (overview sections in `copilot-instructions.md` / `AGENTS.md`)                                                                  |
| `.cursor/rules/code-standards.mdc`                         | `.github/instructions/code-standards.instructions.md`                                                                           |
| `.cursor/rules/agent-communication.mdc`                    | `.github/instructions/agent-communication.instructions.md`                                                                      |
| `.cursor/rules/vite-client-ui.mdc`                         | `.github/instructions/vite/client/ui.instructions.md` (when Copilot tree exists)                                                |
| `.cursor/rules/shadcn-radix-ui.mdc`                        | (Cursor scoped; see `docs/agents-reference.md` → Adding components)                                                             |
| `.cursor/rules/vite-client-forms.mdc`                      | `.github/instructions/vite/client/forms.instructions.md`                                                                        |
| `.cursor/rules/vite-client-data-fetching.mdc`              | `.github/instructions/vite/client/data-fetching.instructions.md`                                                                |
| `.cursor/rules/vite-client-guided-tours.mdc`               | `.github/instructions/vite/client/guided-tours.instructions.md`                                                                 |
| `.cursor/rules/nextjs-client-ui.mdc`                       | `.github/instructions/nextjs/client/ui.instructions.md`                                                                         |
| `.cursor/rules/nextjs-client-charts.mdc`                   | `.github/instructions/nextjs/client/charts.instructions.md`                                                                     |
| `.cursor/rules/nextjs-client-forms.mdc`                    | `.github/instructions/nextjs/client/forms.instructions.md`                                                                      |
| `.cursor/rules/nextjs-client-data-fetching.mdc`            | `.github/instructions/nextjs/client/data-fetching.instructions.md`                                                              |
| `.cursor/rules/nextjs-server-api.mdc`                      | `.github/instructions/nextjs/server/api.instructions.md`                                                                        |
| `.cursor/rules/nextjs-server-auth.mdc`                     | `.github/instructions/nextjs/server/auth.instructions.md`                                                                       |
| `.cursor/rules/nextjs-server-database.mdc`                 | `.github/instructions/nextjs/server/database.instructions.md`                                                                   |
| `.cursor/rules/nextjs-marketing.mdc`                       | `.github/instructions/nextjs/marketing.instructions.md`                                                                         |
| `.cursor/rules/mobile-ui.mdc`                              | `.github/instructions/mobile/ui.instructions.md`                                                                                |
| `.cursor/rules/mobile-forms.mdc`                           | `.github/instructions/mobile/forms.instructions.md`                                                                             |
| `.cursor/rules/mobile-data-fetching.mdc`                   | `.github/instructions/mobile/data-fetching.instructions.md`                                                                     |
| `.cursor/rules/mobile-native-capabilities.mdc`             | _(Cursor-only; no Copilot mirror yet — add `.github/instructions/mobile/native-capabilities.instructions.md` if parity needed)_ |
| `.cursor/rules/testing-unit.mdc`                           | `.github/instructions/testing/unit-tests.instructions.md`                                                                       |
| `.cursor/rules/testing-component.mdc`                      | `.github/instructions/testing/component-tests.instructions.md`                                                                  |
| `.cursor/rules/testing-e2e.mdc`                            | `.github/instructions/testing/e2e-tests.instructions.md`                                                                        |
| `.cursor/skills/api-mastra/SKILL.md`                       | `.github/agents/API+Mastra.agent.md`                                                                                            |
| `.cursor/skills/instructions-compliance-reviewer/SKILL.md` | `.github/agents/instructions-compliance-reviewer.agent.md`                                                                      |
| `.cursor/skills/playwright-e2e-test-engineer/SKILL.md`     | `.github/agents/playwright-e2e-test-engineer.agent.md`                                                                          |
| `.cursor/skills/security-reviewer/SKILL.md`                | `.github/agents/security-reviewer.agent.md`                                                                                     |
| `.cursor/agents/api-mastra.md`                             | (Cursor only; paired skill above)                                                                                               |
| `.cursor/agents/instructions-compliance-reviewer.md`       | (Cursor only)                                                                                                                   |
| `.cursor/agents/playwright-e2e-test-engineer.md`           | (Cursor only)                                                                                                                   |
| `.cursor/agents/security-reviewer.md`                      | (Cursor only)                                                                                                                   |
| `.cursor/commands/new-api-route.md`                        | `.github/prompts/new-api-route.prompt.md`                                                                                       |
| `.cursor/commands/new-form.md`                             | `.github/prompts/new-form.prompt.md`                                                                                            |
| `.cursor/commands/new-mastra-tool.md`                      | `.github/prompts/new-mastra-tool.prompt.md`                                                                                     |
| `.cursor/commands/chat-session-endpoint.md`                | `.github/prompts/chat-session-endpoint.prompt.md`                                                                               |

## When you change something

1. Edit the **markdown body** in both paired files (or run the sync script below).
2. Keep **frontmatter** format-specific:
   - Cursor rules: `description`, `globs`, `alwaysApply`
   - Copilot instructions: `name`, `description`, `applyTo`
   - Cursor skills: `name`, `description`, optional `disable-model-invocation`
   - Cursor subagents: `name`, `description`, `model`, `readonly`, `is_background` (keep in sync with skill intent; bodies may be shorter)
   - Copilot agents: `name`, `description`, `tools`, `argument-hint`, etc.
3. Copilot prompts may use `${input:label:placeholder}`; Cursor commands use plain markdown placeholders instead.
4. Run `bun run sync:ai-docs` before opening a PR.

## Sync commands

```bash
# Fail if rule/skill bodies drift between .cursor and .github
bun run sync:ai-docs

# Push slim rule bodies from .cursor → .github + AGENTS.md → copilot-instructions.md
bun run sync:ai-docs -- --fix

# Legacy only: overwrite .cursor from .github (avoid unless importing old Copilot copies)
bun run sync:ai-docs -- --migrate
```

The checker compares **body content only** (frontmatter stripped). Commands are not body-synced automatically because Copilot uses `${input:...}` syntax.

## PR checklist

- [ ] Updated both trees when changing shared guidance
- [ ] Ran `bun run sync:ai-docs` (or confirmed bodies match manually)
- [ ] Updated `AGENTS.md` and `.github/copilot-instructions.md` if the index changed
