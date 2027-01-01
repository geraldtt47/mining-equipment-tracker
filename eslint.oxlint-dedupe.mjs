import { fileURLToPath } from "node:url"
import oxlint from "eslint-plugin-oxlint"

/** Disables ESLint core rules that Oxlint already enforces via .oxlintrc.json */
export const oxlintEslintDedupe = oxlint.buildFromOxlintConfigFile(
  fileURLToPath(new URL("./.oxlintrc.json", import.meta.url))
)
