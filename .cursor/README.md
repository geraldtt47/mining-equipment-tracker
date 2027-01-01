# Cursor workspace notes

**AI token budget:** [docs/ai-rules-budget.md](../docs/ai-rules-budget.md)

**Plugins:** Disable the **Convex** plugin for this repo (Postgres/Prisma stack). Adjust in Cursor Settings → Plugins.

**Settings:** [settings.json](./settings.json) — workspace plugin toggles (e.g. Context7).

**Repo rules vs user-global:** Design, MCP, graphify, and device automation rules live in [rules/](./rules/). Disable the same-named **user-global** rules in Cursor Settings so only the repo copies apply — see [rules/README.md](./rules/README.md).

**MCP:** [mcp.json](./mcp.json) (workspace) and repo-root [`.mcp.json`](../.mcp.json) (Context7). Merge servers per [rules/mcp-json.mdc](./rules/mcp-json.mdc); set `CONTEXT7_API_KEY` per [`.env.example`](../.env.example).
