import fs from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const domains = ["hierarchy", "assignments", "users", "inspections", "ai-analysis"]

for (const domain of domains) {
  const schemaDir = path.join(root, "packages/domains", domain, "src/schemas")
  const serviceDir = path.join(root, "packages/domains", domain, "src/services")
  const srcDir = path.join(root, "packages/domains", domain, "src")
  if (fs.existsSync(schemaDir)) {
    const files = fs
      .readdirSync(schemaDir)
      .filter((file) => file.endsWith(".ts"))
      .map((file) => file.replace(/\.ts$/, ""))
    const body = files.map((file) => `export * from "./${file}"`).join("\n") + "\n"
    fs.writeFileSync(path.join(schemaDir, "index.ts"), body)
  }
  if (fs.existsSync(serviceDir)) {
    const entries = fs.readdirSync(serviceDir, { withFileTypes: true })
    const exports = []
    for (const entry of entries) {
      if (entry.isFile() && entry.name.endsWith(".ts")) {
        exports.push(`export * from "./${entry.name.replace(/\.ts$/, "")}"`)
      }
      if (entry.isDirectory()) {
        exports.push(`export * from "./${entry.name}"`)
      }
    }
    fs.writeFileSync(path.join(serviceDir, "index.ts"), exports.join("\n") + "\n")
  }
  fs.writeFileSync(
    path.join(srcDir, "index.ts"),
    `export * from "./schemas"
export * from "./services"
`
  )
  fs.writeFileSync(
    path.join(srcDir, "offline", "index.ts"),
    domain === "hierarchy"
      ? `export * from "./declarative-schema"
export * from "./hierarchy-sql"
`
      : domain === "assignments"
        ? `export * from "./assignment-work-items"
`
        : domain === "inspections"
          ? `export * from "./inspection-sql"
`
          : "// offline surface not yet extracted for this domain\n"
  )
}

console.log("schema/service barrels written")
