import js from "@eslint/js"
import tseslint from "typescript-eslint"
import { sharedEslintConfig } from "../../eslint.shared.mjs"
import { oxlintEslintDedupe } from "../../eslint.oxlint-dedupe.mjs"

export default [
  { ignores: ["dist/**", "node_modules/**"] },
  ...sharedEslintConfig,
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...oxlintEslintDedupe,
]
