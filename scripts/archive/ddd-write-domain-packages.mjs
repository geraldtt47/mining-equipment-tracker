import fs from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")

const domainDeps = {
  hierarchy: { "@repo/shared": "workspace:*", "@repo/domain-assignments": "workspace:*", "@repo/domain-users": "workspace:*", "@tanstack/react-query": "^5.101.4" },
  assignments: { "@repo/shared": "workspace:*", "@repo/domain-hierarchy": "workspace:*", "@tanstack/react-query": "^5.101.4" },
  users: { "@repo/shared": "workspace:*", "@repo/domain-hierarchy": "workspace:*", "@tanstack/react-query": "^5.101.4" },
  inspections: { "@repo/shared": "workspace:*", "@tanstack/react-query": "^5.101.4" },
  "ai-analysis": { "@repo/shared": "workspace:*", "@repo/domain-hierarchy": "workspace:*", "@tanstack/react-query": "^5.101.4" },
}

for (const [domain, deps] of Object.entries(domainDeps)) {
  const name = `@repo/domain-${domain}`
  const dir = path.join(root, "packages/domains", domain)
  const pkg = {
    name,
    version: "0.0.1",
    private: true,
    type: "module",
    exports: {
      ".": `./src/index.ts`,
      "./schemas": `./src/schemas/index.ts`,
      "./services": `./src/services/index.ts`,
      "./api": `./src/api/index.ts`,
      "./offline": `./src/offline/index.ts`,
    },
    scripts: { typecheck: "tsc --noEmit", test: "bun test" },
    dependencies: { ...deps, zod: "^4.4.3" },
    peerDependencies: { react: "^19.0.0" },
    devDependencies: { "@types/react": "^19", "bun-types": "latest", typescript: "~6" },
  }
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify(pkg, null, 2) + "\n")
}

console.log("wrote domain package.json files")
