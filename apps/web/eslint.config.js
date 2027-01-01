import globals from "globals"
import reactHooks from "eslint-plugin-react-hooks"
import reactRefresh from "eslint-plugin-react-refresh"
import tseslint from "typescript-eslint"
import { defineConfig, globalIgnores } from "eslint/config"
import { sharedEslintConfig } from "../../eslint.shared.mjs"
import { oxlintEslintDedupe } from "../../eslint.oxlint-dedupe.mjs"

export default defineConfig([
  globalIgnores(["dist"]),
  ...sharedEslintConfig,
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  // shadcn/ui vendored components export variants + use effect patterns ESLint flags
  {
    files: ["src/components/**/*.{ts,tsx}", "src/hooks/**/*.{ts,tsx}"],
    rules: {
      "react-refresh/only-export-components": "off",
      "react-hooks/set-state-in-effect": "off",
    },
  },
  ...oxlintEslintDedupe,
])
