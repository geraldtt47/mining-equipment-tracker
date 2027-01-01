const path = require("path")

const excludedPrefixes = [
  "graphify-out/",
  ".agents/",
  ".cursor/",
  "template-kit/",
  "scripts/archive/",
]

function stagedSourceFiles(filenames) {
  const repoRoot = process.cwd()
  return filenames.filter((filePath) => {
    const relativePath = path.relative(repoRoot, filePath).replace(/\\/g, "/")
    if (!relativePath || relativePath.startsWith(".")) {
      return false
    }
    if (relativePath.endsWith(".d.ts")) {
      return false
    }
    return !excludedPrefixes.some((prefix) => relativePath.startsWith(prefix))
  })
}

module.exports = {
  "*.{js,jsx,ts,tsx,mjs,cjs}": (filenames) => {
    const files = stagedSourceFiles(filenames)
    if (files.length === 0) {
      return []
    }
    const quoted = files.map((filePath) => JSON.stringify(filePath)).join(" ")
    return [
      `bun oxlint --deny-warnings ${quoted}`,
      `bun oxfmt --no-error-on-unmatched-pattern ${quoted}`,
    ]
  },
  "*.{json,md,yml,yaml,css,html}": (filenames) => {
    const files = stagedSourceFiles(filenames)
    if (files.length === 0) {
      return []
    }
    const quoted = files.map((filePath) => JSON.stringify(filePath)).join(" ")
    return [`bun oxfmt --no-error-on-unmatched-pattern ${quoted}`]
  },
}
