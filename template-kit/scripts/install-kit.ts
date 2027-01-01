#!/usr/bin/env bun
/**
 * Install template-kit AI context, Cursor rules, and devops templates into a target repo.
 *
 * Usage:
 *   bun template-kit/scripts/install-kit.ts --target ../trampit-monorepo --name Trampit --slug trampit
 *   bun run template:install -- --target ../trampit-monorepo --name Trampit --slug trampit --copy-blueprint
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_ROOT = dirname(fileURLToPath(import.meta.url));
const KIT_ROOT = join(SCRIPT_ROOT, "..");
const SOURCE_ROOT = join(KIT_ROOT, "..");

type Topology = "split" | "budget-monolith";
type DatabaseProvider = "convex" | "postgres";

type InstallOptions = {
  targetDir: string;
  projectName: string;
  projectSlug: string;
  projectDescription: string;
  presetName: string;
  topology: Topology;
  databaseProvider: DatabaseProvider;
  enabledApps: string[];
  postgresDb: string;
  ciBranches: string[];
  copyBlueprint: boolean;
  skipAi: boolean;
  skipDevops: boolean;
  force: boolean;
  dryRun: boolean;
};

const APP_CATALOG: Record<
  string,
  { path: string; package: string; role: string }
> = {
  dashboard: {
    path: "apps/dashboard",
    package: "@repo/dashboard",
    role: "Vite authenticated product shell",
  },
  marketing: {
    path: "apps/marketing",
    package: "@repo/marketing",
    role: "Next.js SEO, blog (Strapi), public site",
  },
  mobile: {
    path: "apps/mobile",
    package: "@repo/mobile",
    role: "Expo / React Native",
  },
  api: {
    path: "apps/api",
    package: "@repo/api-server",
    role: "Hono on Bun (postgres/mongodb)",
  },
  desktop: {
    path: "apps/desktop",
    package: "@repo/desktop",
    role: "Tauri + Vite desktop client",
  },
  cli: {
    path: "apps/cli",
    package: "@repo/cli",
    role: "Commander.js ops CLI",
  },
  mcp: {
    path: "apps/mcp",
    package: "@repo/mcp",
    role: "MCP server (packages/ai / Mastra)",
  },
  feedback: {
    path: "apps/feedback",
    package: "@repo/feedback-app",
    role: "Feature board shell (@repo/feedback)",
  },
  web: {
    path: "apps/web",
    package: "@repo/web",
    role: "Next.js full-stack (RozeBud legacy / budget exception)",
  },
};

const RULE_BY_APP: Record<string, string> = {
  dashboard: "vite-dashboard.mdc",
  api: "hono-api.mdc",
  marketing: "nextjs-marketing.mdc",
  mobile: "expo-mobile.mdc",
};

function parseArgs(argv: string[]): InstallOptions {
  const options: InstallOptions = {
    targetDir: "",
    projectName: "My SaaS",
    projectSlug: "my-saas",
    projectDescription: "A DDA monorepo product built from the startup template.",
    presetName: "default",
    topology: "split",
    databaseProvider: "convex",
    enabledApps: [],
    postgresDb: "",
    ciBranches: ["main", "staging", "development"],
    copyBlueprint: false,
    skipAi: false,
    skipDevops: false,
    force: false,
    dryRun: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const nextValue = argv[index + 1];

    switch (argument) {
      case "--target":
        options.targetDir = nextValue ?? "";
        index += 1;
        break;
      case "--name":
        options.projectName = nextValue ?? options.projectName;
        index += 1;
        break;
      case "--slug":
        options.projectSlug = nextValue ?? options.projectSlug;
        index += 1;
        break;
      case "--description":
        options.projectDescription = nextValue ?? options.projectDescription;
        index += 1;
        break;
      case "--preset":
        options.presetName = nextValue ?? options.presetName;
        index += 1;
        break;
      case "--topology":
        options.topology = (nextValue as Topology) ?? options.topology;
        index += 1;
        break;
      case "--database":
        options.databaseProvider = (nextValue as DatabaseProvider) ?? options.databaseProvider;
        index += 1;
        break;
      case "--apps":
        options.enabledApps = (nextValue ?? "")
          .split(",")
          .map((app) => app.trim())
          .filter(Boolean);
        index += 1;
        break;
      case "--postgres-db":
        options.postgresDb = nextValue ?? "";
        index += 1;
        break;
      case "--ci-branches":
        options.ciBranches = (nextValue ?? "main,develop")
          .split(",")
          .map((branch) => branch.trim())
          .filter(Boolean);
        index += 1;
        break;
      case "--copy-blueprint":
        options.copyBlueprint = true;
        break;
      case "--skip-ai":
        options.skipAi = true;
        break;
      case "--skip-devops":
        options.skipDevops = true;
        break;
      case "--force":
        options.force = true;
        break;
      case "--dry-run":
        options.dryRun = true;
        break;
      default:
        break;
    }
  }

  if (!options.postgresDb) {
    options.postgresDb = `${options.projectSlug.replace(/-/g, "_")}_db`;
  }

  if (options.enabledApps.length === 0) {
    options.enabledApps =
      options.topology === "budget-monolith"
        ? ["marketing", "web"]
        : ["dashboard", "marketing", "mobile"];
  }

  if (options.databaseProvider === "postgres" && !options.enabledApps.includes("api")) {
    options.enabledApps.push("api");
  }

  return options;
}

function traefikRouterSlug(projectSlug: string): string {
  return projectSlug.replace(/[^a-zA-Z0-9-]/g, "-");
}

function shouldInstallDokployStack(options: InstallOptions): boolean {
  return (
    options.databaseProvider === "postgres" &&
    options.enabledApps.includes("api") &&
    options.enabledApps.includes("dashboard")
  );
}

function defaultAppsForTopology(topology: Topology): string[] {
  return topology === "budget-monolith"
    ? ["marketing", "web"]
    : ["dashboard", "marketing", "mobile"];
}

function resolvePrimaryApp(options: InstallOptions): string {
  if (options.enabledApps.includes("web")) {
    return "web";
  }
  if (options.enabledApps.includes("dashboard")) {
    return "dashboard";
  }
  if (options.topology === "budget-monolith" && options.enabledApps.includes("marketing")) {
    return "marketing";
  }
  return options.enabledApps[0] ?? "dashboard";
}

function buildPostgresTestDb(postgresDb: string): string {
  if (postgresDb.endsWith("_db")) {
    return postgresDb.replace(/_db$/, "_test");
  }
  return `${postgresDb}_test`;
}

function buildDevCommand(primaryApp: string): string {
  const catalog = APP_CATALOG[primaryApp];
  if (primaryApp === "web") {
    return "bun run web:dev";
  }
  if (catalog?.package) {
    return `turbo run dev --filter=${catalog.package}`;
  }
  return "bun dev";
}

function buildE2eCommands(options: InstallOptions): string {
  if (options.databaseProvider !== "postgres") {
    return "";
  }

  const testDatabaseName = buildPostgresTestDb(options.postgresDb);

  return [
    `- \`bun run e2e:db:setup\` — provision \`${testDatabaseName}\` (migrate + seed)`,
    "- `bun run e2e:db:reset` — drop and reprovision test database",
    "- `bun run --cwd e2e test` — Playwright E2E (see `docs/testing/e2e-test-database.md`)",
  ].join("\n");
}

function buildE2eRuleRow(options: InstallOptions): string {
  if (options.databaseProvider !== "postgres") {
    return "";
  }
  return " |\n| E2E (Postgres) | `testing-e2e` |";
}

function buildE2eCiJob(options: InstallOptions, variables: Record<string, string>): string {
  if (options.databaseProvider !== "postgres") {
    return "";
  }

  return `
  e2e:
    name: E2E (Playwright)
    runs-on: ubuntu-latest
    needs: build
    # Enable after {{SEED_USERS_SCRIPT}} exists and BETTER_AUTH_SECRET is in CI secrets
    if: \${{ vars.E2E_ENABLED == 'true' }}

    services:
      postgres:
        image: pgvector/pgvector:pg17
        env:
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
        ports:
          - 5433:5432
        options: >-
          --health-cmd "pg_isready -U postgres"
          --health-interval 5s
          --health-timeout 5s
          --health-retries 5

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Bun
        uses: oven-sh/setup-bun@v2
        with:
          bun-version: "${variables.BUN_VERSION}"

      - name: Install dependencies
        run: bun install --frozen-lockfile

      - name: Install Playwright browsers
        run: bunx playwright install --with-deps chromium
        working-directory: e2e

      - name: Provision E2E test database
        run: bun run e2e:db:setup
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5433/${variables.POSTGRES_TEST_DB}
          BETTER_AUTH_SECRET: \${{ secrets.BETTER_AUTH_SECRET }}

      - name: Run Playwright E2E
        run: bun run --cwd e2e test
        env:
          CI: "1"
          DATABASE_URL: postgresql://postgres:postgres@localhost:5433/${variables.POSTGRES_TEST_DB}
          BETTER_AUTH_SECRET: \${{ secrets.BETTER_AUTH_SECRET }}
          PLAYWRIGHT_TEST_BASE_URL: ${variables.PLAYWRIGHT_BASE_URL}
`;
}

function buildWorkspaceTable(enabledApps: string[]): string {
  const platformRows = [
    "| `packages/auth` | `@repo/auth` | Better Auth presets + headless |",
    "| `packages/database` | `@repo/database` | Ports, adapter switch, `./headless` |",
    "| `packages/prisma` | `@repo/prisma` | Postgres schema (when provider=postgres) |",
    "| `packages/payments` | `@repo/payments` | Billing + credits |",
    "| `packages/theme` | `@repo/theme` | Design tokens |",
    "| `packages/ui` | `@repo/ui` | Web/desktop UI |",
    "| `packages/example-core` or product | `@<product>/core` | Product domain (scaffold) |",
  ];

  const appRows = enabledApps
    .filter((app) => APP_CATALOG[app])
    .map((app) => {
      const catalog = APP_CATALOG[app];
      return `| \`${catalog.path}\` | \`${catalog.package}\` | ${catalog.role} |`;
    });

  return [
    "| Path | Package | Role |",
    "|------|---------|------|",
    ...appRows,
    "",
    "**Platform packages (always):**",
    "",
    "| Path | Package | Role |",
    "|------|---------|------|",
    ...platformRows,
  ].join("\n");
}

function buildEnabledAppsList(enabledApps: string[]): string {
  return enabledApps
    .map((app) => {
      const catalog = APP_CATALOG[app];
      if (!catalog) {
        return `- \`${app}\` (custom app — add to AGENTS.md)`;
      }
      return `- **${app}** — \`${catalog.path}\` (${catalog.role})`;
    })
    .join("\n");
}

function buildBackendShape(options: InstallOptions): string {
  if (options.databaseProvider === "convex") {
    return [
      "- **Convex MVP**: backend in `convex/` (queries, mutations, crons). **No `apps/api`.**",
      "- Auth mount: `convex/http.ts` + Better Auth Convex adapter.",
      "- Workers: Convex scheduled functions / actions.",
    ].join("\n");
  }

  if (options.topology === "budget-monolith") {
    return [
      "- **Budget monolith**: API routes in `apps/marketing/app/api/v1/*` and `api/v2/*`.",
      "- Auth mount: `apps/marketing` at `/api/auth/*`.",
      "- Postgres via `@repo/prisma`; `docker compose up -d` for local DB.",
    ].join("\n");
  }

  return [
    "- **Postgres split**: `apps/api` (Hono on Bun) + `@repo/prisma`.",
    "- Auth mount: `apps/api` at `/auth/*`.",
    "- Dashboard/marketing/mobile consume `@repo/api` inside headless hooks only.",
    "- `docker compose up -d` for local Postgres.",
  ].join("\n");
}

function buildDatabaseCommands(options: InstallOptions): string {
  if (options.databaseProvider === "convex") {
    return "- Convex: `bunx convex dev` (from repo root with `convex/` folder)";
  }

  return [
    "- `bun run db:studio` — Prisma Studio (when `@repo/prisma` is wired)",
    "- `docker compose up -d` — local Postgres on port 5433",
  ].join("\n");
}

function buildLocalDevExtra(options: InstallOptions): string {
  if (options.databaseProvider === "convex") {
    return "bunx convex dev   # separate terminal";
  }
  return "docker compose up -d";
}

function buildEnabledRulesList(enabledApps: string[]): string {
  const lines = enabledApps
    .filter((app) => RULE_BY_APP[app])
    .map((app) => `- \`${RULE_BY_APP[app].replace(".mdc", "")}\` — ${app}`);

  return lines.length > 0 ? lines.join("\n") : "- *(enable apps to add scoped rules)*";
}

function buildIntegrationSteps(enabledApps: string[]): string {
  const steps: string[] = [];

  if (enabledApps.includes("dashboard")) {
    steps.push(`      - name: Verify dashboard builds
        run: bun --cwd apps/dashboard run build`);
  }
  if (enabledApps.includes("marketing")) {
    steps.push(`      - name: Verify marketing builds
        run: bun --cwd apps/marketing run build`);
  }
  if (enabledApps.includes("web")) {
    steps.push(`      - name: Verify web app builds
        run: bun --cwd apps/web run build`);
  }
  if (enabledApps.includes("api")) {
    steps.push(`      - name: Verify API builds
        run: bun --cwd apps/api run build`);
  }

  if (steps.length === 0) {
    steps.push(`      - name: Smoke — turbo build
        run: bun run build`);
  }

  return steps.join("\n\n");
}

function renderTemplate(content: string, variables: Record<string, string>): string {
  let rendered = content;
  for (const [key, value] of Object.entries(variables)) {
    rendered = rendered.replaceAll(`{{${key}}}`, value);
  }
  return rendered;
}

function writeFile(options: InstallOptions, relativePath: string, content: string): void {
  const absolutePath = join(options.targetDir, relativePath);
  const label = relativePath;

  if (existsSync(absolutePath) && !options.force) {
    console.log(`skip (exists): ${label}`);
    return;
  }

  if (options.dryRun) {
    console.log(`[dry-run] write: ${label}`);
    return;
  }

  mkdirSync(dirname(absolutePath), { recursive: true });
  writeFileSync(absolutePath, content, "utf8");
  console.log(`write: ${label}`);
}

function copyRootFile(
  options: InstallOptions,
  sourceRelative: string,
  targetRelative: string
): void {
  const sourcePath = join(SOURCE_ROOT, sourceRelative);
  const targetPath = join(options.targetDir, targetRelative);

  if (!existsSync(sourcePath)) {
    console.warn(`missing source: ${sourceRelative}`);
    return;
  }

  if (existsSync(targetPath) && !options.force) {
    console.log(`skip (exists): ${targetRelative}`);
    return;
  }

  if (options.dryRun) {
    console.log(`[dry-run] copy: ${sourceRelative} → ${targetRelative}`);
    return;
  }

  mkdirSync(dirname(targetPath), { recursive: true });
  copyFileSync(sourcePath, targetPath);
  console.log(`copy: ${targetRelative}`);
}

function buildVariables(options: InstallOptions): Record<string, string> {
  const productPackage = `${options.projectSlug.replace(/-/g, "")}/core`;
  const primaryApp = resolvePrimaryApp(options);
  const primaryAppPath = `apps/${primaryApp}`;
  const postgresTestDb = buildPostgresTestDb(options.postgresDb);

  const variables: Record<string, string> = {
    PROJECT_NAME: options.projectName,
    PROJECT_SLUG: options.projectSlug,
    PROJECT_DESCRIPTION: options.projectDescription,
    PRESET_NAME: options.presetName,
    TOPOLOGY: options.topology,
    DATABASE_PROVIDER: options.databaseProvider,
    PRODUCT_PACKAGE: productPackage,
    POSTGRES_DB: options.postgresDb,
    POSTGRES_TEST_DB: postgresTestDb,
    PRIMARY_APP: primaryApp,
    PRIMARY_APP_PATH: primaryAppPath,
    ENV_TEST_REL: `${primaryAppPath}/.env.test`,
    ENV_LOCAL_REL: `${primaryAppPath}/.env.local`,
    DEV_COMMAND: buildDevCommand(primaryApp),
    DATABASE_PACKAGE_PATH: "packages/prisma",
    SEED_USERS_SCRIPT: `${primaryAppPath}/scripts/seed-users.ts`,
    PLAYWRIGHT_BASE_URL: "http://localhost:3000",
    WORKSPACE_TABLE: buildWorkspaceTable(options.enabledApps),
    ENABLED_APPS_LIST: buildEnabledAppsList(options.enabledApps),
    BACKEND_SHAPE: buildBackendShape(options),
    DATABASE_COMMANDS: buildDatabaseCommands(options),
    E2E_COMMANDS: buildE2eCommands(options),
    E2E_RULE_ROW: buildE2eRuleRow(options),
    LOCAL_DEV_EXTRA: buildLocalDevExtra(options),
    ENABLED_RULES_LIST: buildEnabledRulesList(options.enabledApps),
    CI_BRANCHES_YAML: options.ciBranches.map((branch) => `"${branch}"`).join(", "),
    BUN_VERSION: "1.2.0",
    INTEGRATION_STEPS: buildIntegrationSteps(options.enabledApps),
    E2E_CI_JOB: "",
    STAGING_APP_HOST: "staging-app.example.com",
    PROD_APP_HOST: "app.example.com",
    TRAEFIK_ROUTER_STAGING: `${traefikRouterSlug(options.projectSlug)}-staging`,
    TRAEFIK_ROUTER_PRODUCTION: `${traefikRouterSlug(options.projectSlug)}-production`,
  };

  variables.E2E_CI_JOB = buildE2eCiJob(options, variables);

  return variables;
}

function installAiContext(options: InstallOptions, variables: Record<string, string>): void {
  const aiTemplates: Array<{ source: string; target: string }> = [
    { source: "ai/AGENTS.template.md", target: "AGENTS.md" },
    { source: "ai/copilot-instructions.template.md", target: ".github/copilot-instructions.md" },
    { source: "ai/CONTEXT.template.md", target: "CONTEXT.md" },
  ];

  for (const { source, target } of aiTemplates) {
    const raw = readFileSync(join(KIT_ROOT, source), "utf8");
    writeFile(options, target, renderTemplate(raw, variables));
  }

  copyRootFile(options, "docs/template-kit.md", "docs/template-kit.md");
  copyRootFile(options, "docs/ai-instructions-sync.md", "docs/ai-instructions-sync.md");
  copyRootFile(options, "scripts/sync-ai-instructions.ts", "scripts/sync-ai-instructions.ts");
  copyRootFile(options, "template-kit/presets/README.md", "presets/README.md");

  if (options.databaseProvider === "postgres") {
    const e2eDocTemplate = readFileSync(
      join(KIT_ROOT, "docs/testing/e2e-test-database.template.md"),
      "utf8"
    );
    writeFile(
      options,
      "docs/testing/e2e-test-database.md",
      renderTemplate(e2eDocTemplate, variables)
    );

    const testingE2eRule = readFileSync(
      join(KIT_ROOT, "cursor/rules/testing-e2e.mdc"),
      "utf8"
    );
    writeFile(options, ".cursor/rules/testing-e2e.mdc", renderTemplate(testingE2eRule, variables));
  }

  const staticRules = [
    "cursor/rules/code-standards.mdc",
    "cursor/rules/agent-communication.mdc",
    "cursor/rules/dda-architecture.mdc",
    "cursor/rules/eslint-precommit.mdc",
    "cursor/rules/codebase-inventory.mdc",
  ];

  for (const rule of staticRules) {
    const raw = readFileSync(join(KIT_ROOT, rule), "utf8");
    const fileName = rule.split("/").pop() ?? rule;
    writeFile(options, `.cursor/rules/${fileName}`, raw);
  }

  const overviewTemplate = readFileSync(
    join(KIT_ROOT, "cursor/rules/00-project-overview.mdc.template"),
    "utf8"
  );
  writeFile(
    options,
    ".cursor/rules/00-project-overview.mdc",
    renderTemplate(overviewTemplate, variables)
  );

  for (const app of options.enabledApps) {
    const ruleFile = RULE_BY_APP[app];
    if (!ruleFile) {
      continue;
    }

    const templatePath = join(KIT_ROOT, `cursor/rules/${ruleFile}.template`);
    if (!existsSync(templatePath)) {
      continue;
    }

    const raw = readFileSync(templatePath, "utf8");
    writeFile(options, `.cursor/rules/${ruleFile}`, renderTemplate(raw, variables));
  }

  if (options.copyBlueprint) {
    const blueprintSource = "docs/architecture/domain-driven-architecture-full.md";
    copyRootFile(options, blueprintSource, "docs/architecture/dda-blueprint.md");
  }

  installProductDocumentation(options, variables);
}

function installProductDocumentation(
  options: InstallOptions,
  variables: Record<string, string>
): void {
  const productTemplates: Array<{ source: string; target: string }> = [
    {
      source: "docs/product/project-summary.template.md",
      target: "docs/product/project-summary.md",
    },
    {
      source: "docs/product/project-scope.template.md",
      target: "docs/product/project-scope.md",
    },
    {
      source: "docs/product/project-tech-stack.template.md",
      target: "docs/product/project-tech-stack.md",
    },
    {
      source: "docs/product/project-user-flows.template.md",
      target: "docs/product/project-user-flows.md",
    },
    {
      source: "docs/product/project-implementation-plan.template.md",
      target: "docs/product/project-implementation-plan.md",
    },
  ];

  for (const { source, target } of productTemplates) {
    const raw = readFileSync(join(KIT_ROOT, source), "utf8");
    writeFile(options, target, renderTemplate(raw, variables));
  }

  const plansReadme = readFileSync(join(KIT_ROOT, "plans/README.template.md"), "utf8");
  writeFile(options, "plans/README.md", renderTemplate(plansReadme, variables));

  const featureTemplateFiles = [
    "README.md",
    "decisions.md",
    "architecture.md",
    "implementation-phases.md",
  ];

  for (const fileName of featureTemplateFiles) {
    const raw = readFileSync(join(KIT_ROOT, "plans/feature-template", fileName), "utf8");
    writeFile(
      options,
      `plans/_feature-template/${fileName}`,
      renderTemplate(raw, variables)
    );
  }

  installCodebaseInventory(options, variables);
}

function installCodebaseInventory(
  options: InstallOptions,
  variables: Record<string, string>
): void {
  const installDate = new Date().toISOString().slice(0, 10);
  const codebaseVariables = {
    ...variables,
    INSTALL_DATE: installDate,
    APP_NAME: options.enabledApps[0] ?? "web",
  };

  const codebaseReadme = readFileSync(
    join(KIT_ROOT, "docs/codebase/README.template.md"),
    "utf8"
  );
  writeFile(
    options,
    "docs/codebase/README.md",
    renderTemplate(codebaseReadme, codebaseVariables)
  );

  const appInventoryTemplate = readFileSync(
    join(KIT_ROOT, "docs/codebase/apps/CODEBASE_INVENTORY.template.md"),
    "utf8"
  );
  const primaryApp = options.enabledApps[0] ?? "web";
  writeFile(
    options,
    `docs/codebase/apps/${primaryApp}/CODEBASE_INVENTORY.md`,
    renderTemplate(appInventoryTemplate, codebaseVariables)
  );

  const rootStub = `# Codebase inventory (stub)

Start here: [docs/codebase/README.md](docs/codebase/README.md)

_last verified: ${installDate}_
`;
  writeFile(options, "CODEBASE_INVENTORY.md", rootStub);
}

function installDevops(options: InstallOptions, variables: Record<string, string>): void {
  const devopsTemplates: Array<{ source: string; target: string }> = [
    {
      source: "devops/docker/docker-compose.template.yml",
      target: "docker-compose.yml",
    },
    {
      source: "devops/github-workflows/ci-cd.template.yml",
      target: ".github/workflows/ci-cd.yml",
    },
  ];

  for (const { source, target } of devopsTemplates) {
    const raw = readFileSync(join(KIT_ROOT, source), "utf8");
    writeFile(options, target, renderTemplate(raw, variables));
  }

  const qualityGateOutputs: Record<string, string> = {
    "devops/eslint/eslint.shared.template.mjs": "eslint.shared.mjs",
    "devops/eslint/eslint.config.template.mjs": "eslint.config.mjs",
    "devops/lintstagedrc.template.cjs": ".lintstagedrc.cjs",
    "devops/husky/pre-commit.template": ".husky/pre-commit",
  };

  for (const [source, target] of Object.entries(qualityGateOutputs)) {
    const raw = readFileSync(join(KIT_ROOT, source), "utf8");
    writeFile(options, target, raw);
  }

  const huskyMigrationSource = join(SOURCE_ROOT, "HUSKY_MIGRATION.md");
  if (existsSync(huskyMigrationSource)) {
    copyRootFile(options, "HUSKY_MIGRATION.md", "docs/quality-gate.md");
  }

  if (options.enabledApps.includes("api")) {
    const dockerfile = readFileSync(
      join(KIT_ROOT, "devops/docker/Dockerfile.api.template"),
      "utf8"
    );
    writeFile(options, "apps/api/Dockerfile", renderTemplate(dockerfile, variables));
  }

  if (options.databaseProvider === "postgres") {
    const postgresInitTemplates: Array<{ source: string; target: string }> = [
      { source: "devops/docker/init.sql.template", target: "init.sql" },
      { source: "devops/docker/init-test-db.sh.template", target: "init-test-db.sh" },
    ];

    for (const { source, target } of postgresInitTemplates) {
      const raw = readFileSync(join(KIT_ROOT, source), "utf8");
      writeFile(options, target, renderTemplate(raw, variables));
    }
  }

  if (shouldInstallDokployStack(options)) {
    installDokployStack(options, variables);
  }
}

function installDokployStack(
  options: InstallOptions,
  variables: Record<string, string>
): void {
  const composeTemplates: Array<{ source: string; target: string }> = [
    {
      source: "devops/compose/docker-compose.template.yml",
      target: "compose/docker-compose.yml",
    },
    {
      source: "devops/compose/docker-compose.dev.template.yml",
      target: "compose/docker-compose.dev.yml",
    },
    {
      source: "devops/compose/docker-compose.staging.template.yml",
      target: "compose/docker-compose.staging.yml",
    },
    {
      source: "devops/compose/docker-compose.prod.template.yml",
      target: "compose/docker-compose.prod.yml",
    },
    {
      source: "devops/compose/.env.example.template",
      target: "compose/.env.example",
    },
  ];

  for (const { source, target } of composeTemplates) {
    const raw = readFileSync(join(KIT_ROOT, source), "utf8");
    writeFile(options, target, renderTemplate(raw, variables));
  }

  const dockerTemplates: Array<{ source: string; target: string }> = [
    {
      source: "devops/docker/Dockerfile.app.template",
      target: "docker/Dockerfile.app",
    },
    {
      source: "devops/docker/docker-entrypoint.sh.template",
      target: "docker/docker-entrypoint.sh",
    },
    {
      source: "devops/docker/.dockerignore.template",
      target: ".dockerignore",
    },
  ];

  for (const { source, target } of dockerTemplates) {
    const raw = readFileSync(join(KIT_ROOT, source), "utf8");
    writeFile(options, target, renderTemplate(raw, variables));
  }

  const workflowTemplates: Array<{ source: string; target: string }> = [
    { source: "devops/github-workflows/ci.template.yml", target: ".github/workflows/ci.yml" },
    {
      source: "devops/github-workflows/deploy-staging.template.yml",
      target: ".github/workflows/deploy-staging.yml",
    },
    {
      source: "devops/github-workflows/deploy-production.template.yml",
      target: ".github/workflows/deploy-production.yml",
    },
  ];

  for (const { source, target } of workflowTemplates) {
    const raw = readFileSync(join(KIT_ROOT, source), "utf8");
    writeFile(options, target, renderTemplate(raw, variables));
  }

  copyRootFile(options, "docs/scaffold/README.md", "docs/scaffold/README.md");
  copyRootFile(
    options,
    "docs/scaffold/template-repository-and-new-monorepo.md",
    "docs/scaffold/template-repository-and-new-monorepo.md"
  );
  copyRootFile(
    options,
    "docs/scaffold/branches-ci-and-environments.md",
    "docs/scaffold/branches-ci-and-environments.md"
  );
  copyRootFile(
    options,
    "compose/README.md",
    "compose/README.md"
  );
}

function installE2e(options: InstallOptions, variables: Record<string, string>): void {
  if (options.databaseProvider !== "postgres") {
    return;
  }

  const e2eTemplates: Array<{ source: string; target: string }> = [
    { source: "e2e/.env.example.template", target: "e2e/.env.example" },
    { source: "e2e/playwright.config.ts.template", target: "e2e/playwright.config.ts" },
    { source: "e2e/package.json.template", target: "e2e/package.json" },
    { source: "e2e/README.md.template", target: "e2e/README.md" },
    { source: "e2e/lib/load-test-env.ts.template", target: "e2e/lib/load-test-env.ts" },
    { source: "e2e/lib/ensure-test-database.ts.template", target: "e2e/lib/ensure-test-database.ts" },
    { source: "e2e/lib/global-setup.ts.template", target: "e2e/lib/global-setup.ts" },
    { source: "e2e/lib/global-teardown.ts.template", target: "e2e/lib/global-teardown.ts" },
    { source: "e2e/scripts/setup-test-db.ts.template", target: "e2e/scripts/setup-test-db.ts" },
    { source: "e2e/scripts/reset-test-db.ts.template", target: "e2e/scripts/reset-test-db.ts" },
  ];

  for (const { source, target } of e2eTemplates) {
    const raw = readFileSync(join(KIT_ROOT, source), "utf8");
    writeFile(options, target, renderTemplate(raw, variables));
  }

  mkdirSync(join(options.targetDir, "e2e/tests"), { recursive: true });
  const testsReadme = join(options.targetDir, "e2e/tests/.gitkeep");
  if (!options.dryRun && !existsSync(testsReadme)) {
    writeFileSync(testsReadme, "", "utf8");
    console.log("write: e2e/tests/.gitkeep");
  }
}

function ensurePackageJsonScript(options: InstallOptions): void {
  const packageJsonPath = join(options.targetDir, "package.json");
  if (!existsSync(packageJsonPath)) {
    console.log("skip package.json scripts (no package.json in target)");
    return;
  }

  if (options.dryRun) {
    console.log("[dry-run] ensure package.json has sync:ai-docs and template:install scripts");
    return;
  }

  const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf8")) as {
    scripts?: Record<string, string>;
  };

  packageJson.scripts = packageJson.scripts ?? {};
  let changed = false;

  if (!packageJson.scripts["sync:ai-docs"]) {
    packageJson.scripts["sync:ai-docs"] = "bun scripts/sync-ai-instructions.ts";
    changed = true;
  }

  if (!packageJson.scripts["template:install"]) {
    packageJson.scripts["template:install"] = "bun template-kit/scripts/install-kit.ts";
    changed = true;
  }

  if (!packageJson.scripts["prepare"]) {
    packageJson.scripts["prepare"] = "husky install";
    changed = true;
  }

  if (!packageJson.scripts["lint-staged"]) {
    packageJson.scripts["lint-staged"] = "lint-staged";
    changed = true;
  }

  if (options.databaseProvider === "postgres") {
    if (!packageJson.scripts["e2e:db:setup"]) {
      packageJson.scripts["e2e:db:setup"] = "bun run --cwd e2e db:setup";
      changed = true;
    }
    if (!packageJson.scripts["e2e:db:reset"]) {
      packageJson.scripts["e2e:db:reset"] = "bun run --cwd e2e db:reset";
      changed = true;
    }
  }

  if (changed || options.force) {
    writeFileSync(packageJsonPath, `${JSON.stringify(packageJson, null, 2)}\n`, "utf8");
    console.log("updated: package.json scripts");
  }
}

function main(): void {
  const options = parseArgs(process.argv.slice(2));

  if (!options.targetDir) {
    console.error(`Usage: bun template-kit/scripts/install-kit.ts --target <path> [options]

Required:
  --target <path>          Destination repo root

Common:
  --name "Trampit"         Display name
  --slug trampit           Slug for docker/DB
  --preset trampit.sa      Preset id
  --topology split         split | budget-monolith
  --database convex        convex | postgres
  --apps dashboard,marketing,mobile
  --copy-blueprint         Copy DDA blueprint to docs/architecture/
  --force                  Overwrite existing files
  --dry-run                Print actions only
  --skip-ai | --skip-devops

See template-kit/README.md`);
    process.exit(1);
  }

  options.targetDir = resolve(options.targetDir);

  if (options.enabledApps.length === 0) {
    options.enabledApps = defaultAppsForTopology(options.topology);
  }

  const variables = buildVariables(options);

  console.log(`\nTemplate kit install → ${options.targetDir}`);
  console.log(
    `  ${options.projectName} (${options.presetName}, ${options.topology}, ${options.databaseProvider})`
  );
  console.log(`  apps: ${options.enabledApps.join(", ")}\n`);

  if (!options.skipAi) {
    installAiContext(options, variables);
  }

  if (!options.skipDevops) {
    installDevops(options, variables);
  }

  if (!options.skipDevops && options.databaseProvider === "postgres") {
    installE2e(options, variables);
  }

  ensurePackageJsonScript(options);

  console.log("\nDone. Next steps:");
  console.log("  1. Review CONTEXT.md, AGENTS.md, and docs/product/*.md");
  console.log("  2. Copy .cursor/skills, .cursor/agents from RozeBud if needed");
  console.log("  3. Copy skills-lock.json + vendor skills");
  console.log("  4. bun run sync:ai-docs");
  if (shouldInstallDokployStack(options)) {
    console.log("  5. Edit compose/.env.example → compose/.env; set Traefik hosts in staging/prod overlays");
    console.log("  6. Configure GitHub Environments staging/production with DOKPLOY_WEBHOOK_URL");
    console.log("  7. See docs/scaffold/branches-ci-and-environments.md");
  }
  if (options.databaseProvider === "postgres") {
    const stepSeed = shouldInstallDokployStack(options) ? "8" : "5";
    console.log(
      `  ${stepSeed}. Wire seed script at ${variables.SEED_USERS_SCRIPT} — see docs/testing/e2e-test-database.md`
    );
    console.log(`  ${Number(stepSeed) + 1}. bun run e2e:db:setup && bun run --cwd e2e test`);
  }
}

main();
