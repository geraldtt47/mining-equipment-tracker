# AI rules token budget

How Cursor builds context for Agent chat, what costs ~tens of thousands of tokens, and what this repo changed to stay lean.

## What counts toward the “rules” budget

Each Agent turn typically includes **all** of the following (approximate; varies by Cursor version):

| Layer                                        | Controlled by                     | RozeBud notes                                                                       |
| -------------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------- |
| **User rules**                               | Cursor Settings → Rules (global)  | Commit/PR/git blocks, communication prefs — trim in Settings if >5k tokens          |
| **Workspace `AGENTS.md`**                    | Repo root                         | **Slimmed** — extended content in [agents-reference.md](./agents-reference.md)      |
| **`.cursor/rules` with `alwaysApply: true`** | Repo                              | **6 files, compressed** — see [.cursor/rules/README.md](../.cursor/rules/README.md) |
| **Glob-scoped rules**                        | Repo                              | Applied when you edit matching paths (`nextjs-client-ui`, etc.)                     |
| **Cursor plugins**                           | Settings → Plugins (often global) | **Largest hidden cost** — see below                                                 |
| **Skills / MCP**                             | Tool list + attached skills       | Loaded on demand; skill _catalog_ may still add overhead                            |

Rough guide: **~4 characters ≈ 1 token** for English prose.

## Biggest win: disable irrelevant plugins

This monorepo uses **PostgreSQL + Prisma + Better Auth**, not Convex. The **Convex** Cursor plugin still injects many long “always apply” guides (auth patterns, pagination essays, ESLint plugin docs, etc.) — often **15k–25k+ tokens** combined.

**Recommended for this workspace**

1. Open **Cursor Settings → Plugins** (or **Rules** → plugin rules).
2. **Disable** the Convex plugin for this project (or globally if you only work on RozeBud-style stacks).
3. Review other always-on plugins you do not use here:
   - **Svelte** — only if you are not editing `.svelte` in this repo
   - **Convex** — off for RozeBud
   - **Prisma** — keep if you use Prisma MCP/skills; rules may still be lighter than Convex
4. Keep **Context7** / docs MCP if you rely on them ([`.cursor/settings.json`](../.cursor/settings.json) enables `context7-plugin`).

There is no repo file that fully disables third-party plugin rules; workspace [`.cursor/settings.json`](../.cursor/settings.json) only configures plugins Cursor exposes there. Manual disable in UI is required today.

## What we optimized in-repo (2026-07)

| Change                                                              | Before                     | After                                  |
| ------------------------------------------------------------------- | -------------------------- | -------------------------------------- |
| [AGENTS.md](../AGENTS.md)                                           | ~7k+ bytes (full tables)   | ~2k bytes (~35 lines + links)          |
| [docs/agents-reference.md](./agents-reference.md)                   | —                          | Full former AGENTS content (on demand) |
| [00-project-overview.mdc](../.cursor/rules/00-project-overview.mdc) | Duplicated workspace table | ~15 lines                              |
| [dda-architecture.mdc](../.cursor/rules/dda-architecture.mdc)       | Long hub link list         | Golden rules only                      |
| [graphify.mdc](../.cursor/rules/graphify.mdc)                       | ~21 lines                  | ~6 lines (same behavior)               |
| [code-standards.mdc](../.cursor/rules/code-standards.mdc)           | Long examples              | Bullet essentials                      |
| [agent-communication.mdc](../.cursor/rules/agent-communication.mdc) | Examples                   | Short policy                           |

**Not slimmed** (intentionally): glob-scoped `nextjs-*`, `mobile-*`, `testing-*`, and ported user-global rules (`stitch-workflow`, `product-design-pipeline`, `opendesign-monorepo-prototype`, `lucide-icons`, `stock-images-and-storyset`, `agent-device`, `mcp-json`, `context7`) — they apply only when relevant paths are in context or via `@rule-name`.

**User-global dedupe:** Disable duplicate rules in Cursor Settings when this repo’s [`.cursor/rules/README.md`](../.cursor/rules/README.md) lists repo-owned copies (avoids ~2× injection).

**Always-on repo slice (measured):** ~6k bytes (~1.5k tokens) for `AGENTS.md` + six `alwaysApply` rules. Extended map: [agents-reference.md](./agents-reference.md) (~12k bytes, attach on demand).

## Measuring repo-controlled size

From repo root:

```powershell
# Always-on rules + AGENTS (bytes ≈ proxy for tokens)
$paths = @("AGENTS.md", ".cursor/rules/graphify.mdc", ".cursor/rules/00-project-overview.mdc",
  ".cursor/rules/dda-architecture.mdc", ".cursor/rules/code-standards.mdc",
  ".cursor/rules/agent-communication.mdc", ".cursor/rules/eslint-precommit.mdc")
$paths | ForEach-Object { $b = (Get-Item $_).Length; "$b`t$_" }
$sum = ($paths | ForEach-Object { (Get-Item $_).Length } | Measure-Object -Sum).Sum
Write-Host "Total bytes (always-on repo slice): $sum (~$([math]::Round($sum/4)) tokens prose-estimate)"
```

Or: `bun run ai-rules:measure` (see [scripts/measure-ai-rules.ts](../scripts/measure-ai-rules.ts)).

## When to attach more context

| Task                        | Attach                                        |
| --------------------------- | --------------------------------------------- |
| Unfamiliar area of monorepo | `@docs/agents-reference.md`                   |
| API / Mastra work           | `@.cursor/skills/api-mastra` or `/api-mastra` |
| DDA boundary question       | `@docs/domain-driven-architecture/README.md`  |
| New fork / install          | `@docs/product/README.md`                     |

## Forks (`template:install`)

Template installs a **slim** [template-kit/ai/AGENTS.template.md](../template-kit/ai/AGENTS.template.md) and scoped `.cursor/rules` — do not copy RozeBud’s full [agents-reference.md](./agents-reference.md) into new products unless you want the coaching-specific detail.

## Maintaining the budget

1. Keep **AGENTS.md** as a router; put growth content in `docs/` or hub modules.
2. Avoid new `alwaysApply: true` rules — prefer `globs` + `description`.
3. After adding a rule, run `bun run ai-rules:measure`.
4. Re-run plugin audit when you install new Cursor plugins.
5. Edit AI docs → `bun run sync:ai-docs` (Copilot mirror).

## Related

- [ai-instructions-sync.md](./ai-instructions-sync.md) — Cursor ↔ Copilot file map
- [domain-driven-architecture/15-maintaining-this-docs.md](domain-driven-architecture/15-maintaining-this-docs.md) — hub doc workflow
