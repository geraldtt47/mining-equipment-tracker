import fs from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..", "apps/web/src")

const VALUE_PATTERNS = [
  /^use[A-Z]/,
  /Schema$/,
  /^parse[A-Z]/,
  /^can[A-Z]/,
  /^should[A-Z]/,
  /^build[A-Z]/,
  /^create[A-Z]/,
  /^update[A-Z]/,
  /^DEFAULT_/,
  /^EXPORT_/,
  /^SUPPORTED_/,
  /^SCORE_/,
  /^is[A-Z]/,
  /^get[A-Z]/,
  /^apiRequest$/,
  /^HeadlessApiError$/,
  /^hierarchyQueryKeys$/,
]

const TYPE_SUFFIX = /(Dto|Values|Row|Kpis|Role|Status|Phase|Type|Metadata|Context|Payload|Filters|Settings|Action|Issue)$/

function isValueSymbol(name) {
  if (TYPE_SUFFIX.test(name)) return false
  return VALUE_PATTERNS.some((pattern) => pattern.test(name))
}

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name)
    if (ent.isDirectory()) walk(full, out)
    else if (/\.tsx?$/.test(ent.name)) out.push(full)
  }
  return out
}

const importRe =
  /^import\s+(type\s+)?\{([^}]+)\}\s+from\s+["'](@repo\/(?:domain-|shared)[^"']+)["'];?\s*$/gm

for (const file of walk(root)) {
  let text = fs.readFileSync(file, "utf8")
  let changed = false

  text = text.replace(importRe, (full, typeKeyword, inner, modulePath) => {
    if (typeKeyword) return full

    const specs = inner.split(",").map((part) => {
      const trimmed = part.trim()
      const isInlineType = trimmed.startsWith("type ")
      const body = isInlineType ? trimmed.slice(5).trim() : trimmed
      const symbol = body.includes(" as ")
        ? body.split(/\s+as\s+/)[0].trim()
        : body
      return { symbol, raw: trimmed, isInlineType }
    })

    const valueSpecs = specs.filter((spec) => !spec.isInlineType && isValueSymbol(spec.symbol))
    const typeSpecs = specs.filter((spec) => spec.isInlineType || !isValueSymbol(spec.symbol))

    if (typeSpecs.length === 0 || valueSpecs.length === 0) return full

    changed = true
    const valueImport = `import { ${valueSpecs.map((spec) => spec.raw).join(", ")} } from "${modulePath}";`
    const typeImport = `import type { ${typeSpecs
      .map((spec) => (spec.isInlineType ? spec.raw.slice(5).trim() : spec.raw))
      .join(", ")} } from "${modulePath}";`
    return `${valueImport}\n${typeImport}`
  })

  if (changed) {
    try {
      fs.writeFileSync(file, text)
    } catch (error) {
      console.warn(`skip ${file}: ${error.message}`)
    }
  }
}

console.log("Fixed verbatim type imports in apps/web/src")
