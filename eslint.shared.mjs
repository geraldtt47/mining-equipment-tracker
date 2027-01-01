import noUnsanitized from "eslint-plugin-no-unsanitized"
import importPlugin from "eslint-plugin-import"
import security from "eslint-plugin-security"

/** Portable readability / naming rules — enforced by Oxlint (.oxlintrc.json) on commit and lint:fast. */
export const portabilityRules = {}

/** Portable security rules (HUSKY_MIGRATION.md §4.2B) + Prisma unsafe raw (§4.2C). */
export const globalSecurityRules = {
  "no-eval": "error",
  "no-new-func": "error",
  "no-unsanitized/method": "error",
  "no-unsanitized/property": "error",
  "no-restricted-imports": [
    "error",
    {
      paths: [
        {
          name: "child_process",
          message:
            "Avoid child_process APIs in application code; prefer safer alternatives.",
        },
      ],
    },
  ],
  "no-restricted-syntax": [
    "error",
    {
      selector: "MemberExpression[property.name='queryRawUnsafe']",
      message:
        "Avoid $queryRawUnsafe — use parameterized queries or Prisma query tag.",
    },
    {
      selector: "MemberExpression[property.name='executeRawUnsafe']",
      message:
        "Avoid $executeRawUnsafe — use parameterized queries or Prisma query tag.",
    },
    {
      selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
      message:
        "Avoid dangerouslySetInnerHTML; sanitize or use safe rendering patterns.",
    },
  ],
}

/** App-layer import restrictions — platform packages may use Prisma/Convex adapters. */
export const appsOnlyImportRules = {
  "no-restricted-imports": [
    "error",
    {
      paths: [
        {
          name: "@repo/database",
          message:
            "Architectural boundary: apps must not import @repo/database directly — use headless hooks or API routes.",
        },
        {
          name: "@repo/database/script",
          message:
            "Architectural boundary: apps must not import @repo/database directly — use headless hooks or API routes.",
        },
        {
          name: "@repo/ui",
          message:
            "Architectural boundary: mobile must use @repo/ui-mobile, not DOM @repo/ui.",
        },
        {
          name: "@prisma/client",
          message:
            "Apps must not import @prisma/client directly — use @repo/database or product repositories.",
        },
        {
          name: "convex/react",
          message:
            "Apps must not import convex/react — use @repo/database/headless or product headless hooks.",
        },
        {
          name: "sonner",
          message:
            "Import toast from @/lib/toast.ts instead of sonner — only apps/web/src/lib/toast.ts may import sonner for imperative toasts.",
        },
      ],
      patterns: [
        {
          group: ["convex/_generated/*"],
          message:
            "Apps must not import convex/_generated — use @repo/database/headless or product headless hooks.",
        },
      ],
    },
  ],
  "import/no-restricted-paths": [
    "error",
    {
      zones: [
        {
          target: "./apps",
          from: "./packages/database",
          message:
            "Architectural boundary: apps must not import @repo/database directly — use headless hooks or API routes.",
        },
        {
          target: "./apps/web",
          from: "./packages/rag-engine",
          message:
            "Presentation apps must not import @repo/rag-engine — use API routes and domain hooks.",
        },
        {
          target: "./apps/mobile",
          from: "./packages/rag-engine",
          message:
            "Presentation apps must not import @repo/rag-engine — use API routes and domain hooks.",
        },
        {
          target: "./packages/features",
          from: "./packages/rag-engine",
          message:
            "Feature packages must not import @repo/rag-engine — use API routes and domain hooks.",
        },
      ],
    },
  ],
}

/** Shared ESLint flat-config blocks for RozeBud and template forks. */
export const sharedEslintConfig = [
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    plugins: {
      security,
      "no-unsanitized": noUnsanitized,
    },
    rules: {
      ...globalSecurityRules,
    },
  },
  {
    files: ["apps/**/*.{ts,tsx,js,jsx}"],
    plugins: {
      import: importPlugin,
    },
    rules: appsOnlyImportRules,
  },
  {
    files: ["apps/web/src/lib/toast.ts"],
    rules: {
      "no-restricted-imports": "off",
    },
  },
  {
    files: ["apps/api/scripts/**"],
    rules: {
      "no-restricted-imports": "off",
    },
  },
  {
    files: ["apps/api/**/*.{ts,tsx,js,jsx}"],
    rules: {
      "no-restricted-imports": "off",
    },
  },
]
