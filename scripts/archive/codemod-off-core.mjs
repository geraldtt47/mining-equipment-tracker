/**
 * Rewrites @assetconmontracker/core imports to @repo/domain-* / @repo/shared.
 * Run: node scripts/codemod-off-core.mjs [--dry-run]
 */
import fs from "node:fs"
import path from "node:path"

const dryRun = process.argv.includes("--dry-run")
const repoRoot = path.resolve(import.meta.dirname, "..")

/** @type {Record<string, string>} */
const MANUAL = {
  AppRole: "@repo/shared/schemas/roles",
  appRoleSchema: "@repo/shared/schemas/roles",
  ApiErrorResponse: "@repo/shared/schemas/common",
  HeadlessApiError: "@repo/shared/http",
  apiRequest: "@repo/shared/http",
  createHeadlessConfig: "@repo/shared/config",
  setHeadlessConfig: "@repo/shared/config",
  getHeadlessConfig: "@repo/shared/config",
  HeadlessConfig: "@repo/shared/config",
  QueryProvider: "@repo/shared/query",
  LocalDbPort: "@repo/shared/local-db",
  DEFAULT_INSPECTION_EVIDENCE_REQUIREMENTS:
    "@repo/shared/schemas/inspection-evidence",
  inspectionEvidenceRequirementsSchema:
    "@repo/shared/schemas/inspection-evidence",
  InspectionEvidenceRequirements: "@repo/shared/schemas/inspection-evidence",
}

const DOMAIN_ROOTS = [
  { dir: "packages/shared/src", pkg: "@repo/shared", kind: "shared" },
  { dir: "packages/domains/hierarchy/src", pkg: "@repo/domain-hierarchy", kind: "domain" },
  { dir: "packages/domains/users/src", pkg: "@repo/domain-users", kind: "domain" },
  { dir: "packages/domains/assignments/src", pkg: "@repo/domain-assignments", kind: "domain" },
  { dir: "packages/domains/inspections/src", pkg: "@repo/domain-inspections", kind: "domain" },
  { dir: "packages/domains/ai-analysis/src", pkg: "@repo/domain-ai-analysis", kind: "domain" },
]

/** @type {Map<string, string>} */
const symbolToModule = new Map(Object.entries(MANUAL))

function moduleForFile(pkg, relativePath) {
  const normalized = relativePath.replace(/\\/g, "/")
  if (pkg === "@repo/shared") {
    if (normalized.startsWith("schemas/")) {
      const name = normalized.slice("schemas/".length).replace(/\.tsx?$/, "")
      return `@repo/shared/schemas/${name}`
    }
    if (normalized === "http.ts") return "@repo/shared/http"
    if (normalized === "headless-config.ts") return "@repo/shared/config"
    if (normalized === "query.tsx") return "@repo/shared/query"
    if (normalized === "local-db-port.ts") return "@repo/shared/local-db"
    return "@repo/shared"
  }
  if (normalized.includes("/api/") || normalized.startsWith("api/")) {
    return `${pkg}/api`
  }
  if (normalized.includes("/schemas/") || normalized.startsWith("schemas/")) {
    return `${pkg}/schemas`
  }
  if (normalized.includes("/services/") || normalized.startsWith("services/")) {
    return `${pkg}/services`
  }
  return pkg
}

function collectExports(filePath, pkg, relativePath) {
  const text = fs.readFileSync(filePath, "utf8")
  const target = moduleForFile(pkg, relativePath)

  const add = (name) => {
    if (!name || name === "default") return
    if (!symbolToModule.has(name)) {
      symbolToModule.set(name, target)
    }
  }

  for (const match of text.matchAll(
    /^export (?:async )?(?:function|const|enum|class) ([A-Za-z0-9_]+)/gm
  )) {
    add(match[1])
  }
  for (const match of text.matchAll(/^export type ([A-Za-z0-9_]+)/gm)) {
    add(match[1])
  }
  for (const match of text.matchAll(/^export interface ([A-Za-z0-9_]+)/gm)) {
    add(match[1])
  }
  for (const match of text.matchAll(/^export \{([^}]+)\}/gm)) {
    for (const part of match[1].split(",")) {
      const trimmed = part.trim()
      if (!trimmed) continue
      const exportName = trimmed.includes(" as ")
        ? trimmed.split(/\s+as\s+/)[1].trim()
        : trimmed.replace(/^type\s+/, "").trim()
      add(exportName)
    }
  }
}

function walkDomain(srcRoot, pkg) {
  const abs = path.join(repoRoot, srcRoot)
  const stack = [abs]
  while (stack.length) {
    const dir = stack.pop()
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name)
      if (ent.isDirectory()) stack.push(full)
      else if (/\.tsx?$/.test(ent.name)) {
        collectExports(full, pkg, path.relative(abs, full))
      }
    }
  }
}

for (const { dir, pkg } of DOMAIN_ROOTS) {
  walkDomain(dir, pkg)
}

const SOURCE_GLOBS = ["apps/api/src", "apps/api/scripts", "apps/web/src"]

function listTsFiles(rootRel) {
  const abs = path.join(repoRoot, rootRel)
  const out = []
  const stack = [abs]
  while (stack.length) {
    const dir = stack.pop()
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name)
      if (ent.isDirectory()) stack.push(full)
      else if (/\.tsx?$/.test(ent.name)) out.push(full)
    }
  }
  return out
}

const CORE_IMPORT_RE =
  /import\s+(type\s+)?\{([^}]+)\}\s+from\s+["']@assetconmontracker\/core(?:\/headless)?["'];?/g

const CORE_NS_RE =
  /^(\s*)import\s+\*\s+as\s+([A-Za-z0-9_]+)\s+from\s+["']@assetconmontracker\/core(?:\/headless)?["'];?\s*$/gm

const CORE_DEFAULT_RE =
  /^(\s*)import\s+([A-Za-z0-9_]+)\s+from\s+["']@assetconmontracker\/core(?:\/headless)?["'];?\s*$/gm

function findImportBlockEnd(lines) {
  let insertAt = 0
  let inImport = false
  let braceDepth = 0

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex]
    if (!inImport && /^\s*import\s/.test(line)) {
      inImport = true
      braceDepth = 0
    }
    if (!inImport) continue

    for (const character of line) {
      if (character === "{") braceDepth++
      if (character === "}") braceDepth--
    }

    if (/from\s+["'][^"']+["']\s*;?\s*$/.test(line.trim()) && braceDepth <= 0) {
      insertAt = lineIndex + 1
      inImport = false
    }
  }

  return insertAt
}

function splitSpecifiers(inner) {
  return inner
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const isType = part.startsWith("type ")
      const body = isType ? part.slice(5).trim() : part
      const [local, imported] = body.includes(" as ")
        ? body.split(/\s+as\s+/).map((s) => s.trim())
        : [body, body]
      return { isType, local, symbol: imported }
    })
}

function rewriteFile(filePath) {
  let text = fs.readFileSync(filePath, "utf8")
  if (!text.includes("@assetconmontracker/core")) return false

  /** @type {Map<string, { type: boolean, specs: { isType: boolean, local: string, symbol: string }[] }>} */
  const byModule = new Map()

  const addSpecs = (specs, forceApi = false) => {
    for (const spec of specs) {
      let mod = symbolToModule.get(spec.symbol)
      if (!mod) {
        console.warn(`  [skip] unknown symbol: ${spec.symbol} in ${path.relative(repoRoot, filePath)}`)
        continue
      }
      const wantsApi = forceApi || /^use[A-Z]/.test(spec.symbol)
      if (wantsApi) {
        const domainPkg = mod.match(/^@repo\/domain-[^/]+/)?.[0]
        if (domainPkg) mod = `${domainPkg}/api`
      }
      const isTypeOnly = spec.isType
      const entry = byModule.get(mod) ?? { type: true, specs: [] }
      if (!isTypeOnly) entry.type = false
      entry.specs.push(spec)
      byModule.set(mod, entry)
    }
  }

  text = text.replace(CORE_IMPORT_RE, (full, _typeKeyword, inner) => {
    const specs = splitSpecifiers(inner.replace(/\s+/g, " "))
    addSpecs(specs, full.includes("/headless"))
    return ""
  })

  if (CORE_NS_RE.test(text) || CORE_DEFAULT_RE.test(text)) {
    console.warn(`  [manual] namespace/default import in ${path.relative(repoRoot, filePath)}`)
  }

  const newImports = []
  for (const [mod, { type, specs }] of [...byModule.entries()].sort()) {
    const unique = new Map()
    for (const spec of specs) {
      const key = `${spec.isType ? "t" : "v"}:${spec.local}:${spec.symbol}`
      unique.set(key, spec)
    }
    const parts = [...unique.values()].map((spec) => {
      if (spec.local === spec.symbol) {
        return spec.isType ? `type ${spec.symbol}` : spec.symbol
      }
      return spec.isType
        ? `type ${spec.symbol} as ${spec.local}`
        : `${spec.symbol} as ${spec.local}`
    })
    const typePrefix = type && parts.every((p) => p.startsWith("type ")) ? "type " : ""
    const cleaned = typePrefix ? parts : parts
    newImports.push(`import ${typePrefix}{ ${cleaned.join(", ")} } from "${mod}";`)
  }

  if (newImports.length === 0) return false

  const lines = text.split(/\r?\n/)
  const insertAt = findImportBlockEnd(lines)
  const merged = [...lines.slice(0, insertAt), ...newImports, ...lines.slice(insertAt)]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")

  if (!dryRun) fs.writeFileSync(filePath, merged)
  return true
}

let changed = 0
for (const root of SOURCE_GLOBS) {
  for (const file of listTsFiles(root)) {
    if (rewriteFile(file)) {
      changed++
      console.log(path.relative(repoRoot, file))
    }
  }
}

console.log(`\n${dryRun ? "Would update" : "Updated"} ${changed} files. Symbols mapped: ${symbolToModule.size}`)
