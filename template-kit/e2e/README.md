# E2E workspace (template-kit)

Parameterized Playwright + Postgres test DB scaffolds installed by `template:install` when `--database postgres`.

| Template | Installed to |
|----------|--------------|
| `.env.example.template` | `e2e/.env.example` |
| `playwright.config.ts.template` | `e2e/playwright.config.ts` |
| `lib/*.template` | `e2e/lib/` |
| `scripts/*.template` | `e2e/scripts/` |
| `package.json.template` | `e2e/package.json` |

Placeholders: `{{POSTGRES_TEST_DB}}`, `{{ENV_TEST_REL}}`, `{{DEV_COMMAND}}`, `{{SEED_USERS_SCRIPT}}`, `{{DATABASE_PACKAGE_PATH}}`.

Reference implementation: RozeBud `e2e/` at repo root.
