import boundaries from "eslint-plugin-boundaries"

import { sharedEslintConfig } from "./eslint.shared.mjs"
import { oxlintEslintDedupe } from "./eslint.oxlint-dedupe.mjs"

const eslintConfig = [
  {
    ignores: [
      "node_modules/**",
      "**/.next/**",
      "**/out/**",
      "**/build/**",
      "**/dist/**",
      "graphify-out/**",
      "**/*.d.ts",
    ],
  },
  {
    plugins: { boundaries },
    settings: {
      "boundaries/elements": [
        { type: "app", pattern: "apps/*", mode: "folder" },
        { type: "feature", pattern: "packages/features/*/*", mode: "folder" },
        { type: "domain", pattern: "packages/domains/*", mode: "folder" },
        {
          type: "platform",
          pattern: "packages/{ui,ui-mobile,theme,auth,database,email}",
          mode: "folder",
        },
        { type: "shared", pattern: "packages/shared", mode: "folder" },
      ],
      "boundaries/include": ["packages/**", "apps/**"],
    },
    rules: {
      "boundaries/element-types": [
        "error",
        {
          default: "disallow",
          rules: [
            {
              from: ["app"],
              allow: ["app", "feature", "domain", "shared", "platform"],
            },
            { from: ["feature"], allow: ["domain", "shared", "platform"] },
            { from: ["domain"], allow: ["shared", "domain"] },
            { from: ["platform"], allow: ["platform", "shared"] },
            { from: ["shared"], allow: ["shared"] },
          ],
        },
      ],
    },
  },
  ...sharedEslintConfig,
  ...oxlintEslintDedupe,
]

export default eslintConfig
