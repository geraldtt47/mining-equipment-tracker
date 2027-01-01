import globals from "globals"
import reactHooks from "eslint-plugin-react-hooks"
import tseslint from "typescript-eslint"
import { defineConfig, globalIgnores } from "eslint/config"
import { sharedEslintConfig } from "../../eslint.shared.mjs"
import { oxlintEslintDedupe } from "../../eslint.oxlint-dedupe.mjs"

export default defineConfig([
  globalIgnores([".next", "next-env.d.ts"]),
  ...sharedEslintConfig,
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  ...oxlintEslintDedupe,
])
